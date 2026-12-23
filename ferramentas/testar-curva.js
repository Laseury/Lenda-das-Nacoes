const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const carregar=(curva,arquetipos=false)=>new Function('avisarErro','console',arquivos.filter(f=>(curva||!f.endsWith('/curva.js'))&&(arquetipos||!f.endsWith('/arquetipos.js'))).map(ler).join('\n')+'\nreturn {AR,C:AR_CARTAS,D:AR_DECKS,IA:AR_IA,N:AR_NEGRO,budget:typeof AR_CURVA_INICIAL==="undefined"?null:AR_CURVA_INICIAL,habilidade:typeof AR_CURVA_HABILIDADE==="undefined"?null:AR_CURVA_HABILIDADE};')(m=>{throw Error(m)},{...console,warn(){}});
const velho=carregar(false),{C:baseCurva}=carregar(true),{AR,C,D,IA,N,budget,habilidade}=carregar(true,true);
let revistas=0,reduzidas=0,preservadas=0;
for(const d of Object.values(baseCurva)){
 if(d.tipo!=='unidade')continue;const a=velho.C[d.id];
 if(d.custo>4||d.custo<0||d.peste||d.climax||d.desperto||d.heroi?.nivel>1){assert.equal(d.atk,a.atk,d.id);assert.equal(d.vida,a.vida,d.id);preservadas++;continue;}
 const teto=budget[d.custo]-Number(habilidade(d)&&d.custo>=2);assert.ok(d.atk<=d.custo+1&&d.vida<=d.custo+2&&d.atk+d.vida<=teto&&d.vida>=1&&d.atk>=0,d.id);assert.ok(d.atk<=a.atk&&d.vida<=a.vida,d.id);revistas++;if(d.atk<a.atk||d.vida<a.vida)reduzidas++;
}
for(const d of Object.values(C)){if(d.tipo!=="unidade"||d.custo>4||d.custo<0||d.peste||d.climax||d.desperto||d.heroi?.nivel>1)continue;const teto=budget[d.custo]-Number(habilidade(d)&&d.custo>=2);assert.ok(d.atk<=d.custo+1&&d.vida<=d.custo+2&&d.atk+d.vida<=teto&&d.vida>=1&&d.atk>=0,"Arquétipos: "+d.id+" "+d.atk+"/"+d.vida+" custo "+d.custo);}
assert.equal(Object.keys(D).length,28);for(const d of Object.values(D)){assert.equal(d.cartas.reduce((s,[,n])=>s+n,0),40);assert.ok(d.cartas.every(([,n])=>n>=1&&n<=3));assert.ok(["aggro","midrange","combo-controle"].includes(d.arquetipo));}assert.ok(reduzidas>100);for(let c=1;c<=4;c++)assert.ok(new Set(Object.values(C).filter(d=>d.tipo==='unidade'&&d.custo===c&&!d.desperto&&!d.climax).map(d=>d.atk+'/'+d.vida)).size>=3,'variedade custo '+c);
function inicio(){const g=AR.iniciar('br','nl',{ia:[false,false],semente:155});g.jog.forEach(p=>AR.manterMao(p));Object.assign(g,{rodada:8,vez:0,estandarte:0,fase:'acao',mundo:null,pilha:[],passes:0,negro:['a_gl_contrato']});for(const p of g.jog){p.inf=p.maxInf=10;p.reserva=0;p.mao=[];p.campo=[];p.continuas=[];p.segredos=[];}return g;}
{
 const g=inicio(),p=g.jog[0];g.rodada=7;assert.equal(AR.podeNegro(p,0),false);g.rodada=8;g.negro=['a_gl_ruina'];assert.equal(AR.podeNegro(p,0),false);g.negro=['a_gl_contrato'];p.capital=7;assert.equal(AR.podeNegro(p,0),false);p.capital=8;
 for(let i=0;i<3;i++)AR.paraMao(p,'a_br_acai');assert.equal(AR.podeNegro(p,0),false);p.mao=[];assert.ok(AR.comprarNegro(p,0));assert.equal(p.capital,5);assert.equal(p.mao[0].d.custo,3);assert.equal(g.negro.length,0);assert.equal(p.comprasRodada,1);
 p.inf=2;assert.equal(AR.jogar(p,p.mao[0]),false);p.inf=3;assert.ok(AR.jogar(p,p.mao[0]));assert.equal(p.inf,0);
 g.pilha=[];g.vez=0;p.mao=[];p.capital=20;p.comprasRodada=0;g.negro=['a_gl_contrato'];g.rodada=10;assert.equal(AR.podeNegro(p,0),false);g.rodada=11;assert.equal(AR.podeNegro(p,0),true);
}
{
 const g=inicio(),p=g.jog[0],r=g.jog[1];g.rodada=11;g.negro=['a_gl_ruina'];const u=AR.invocar(r,'a_nl_1');AR.buff(u,0,10,false);AR.darKw(u,'barreira');assert.ok(AR.comprarNegro(p,0));assert.equal(p.capital,14);const c=p.mao[0];assert.ok(AR.jogar(p,c,u));assert.equal(p.inf,6);const vida=AR.vida(u);assert.ok(AR.passar(r));assert.equal(AR.vida(u),vida);assert.equal(AR.temKw(u,'barreira'),false);assert.ok(AR.noCampo(u));
}
{
 const g=inicio(),p=g.jog[0],r=g.jog[1];g.negro=['a_gl_conhecimento'];assert.ok(AR.comprarNegro(p,0));assert.ok(AR.jogar(p,p.mao[0]));assert.ok(AR.passar(r));assert.equal(g.pendente.tipo,'descobrir');assert.ok(g.pendente.opcoes.every(id=>C[id].tipo==='tatica'&&C[id].custo<=4));
}
// Verifica ofertas geradas nas viradas de rodada, inclusive a única oferta e a data da Ruína.
{
 const g=AR.iniciar('br','nl',{ia:[true,true],semente:981});let rodada=0;for(let i=0;i<2200&&g.rodada<=13&&g.vencedor===null;i++){
  if(g.rodada!==rodada){rodada=g.rodada;assert.equal(g.negro.length,rodada<8?0:1);assert.ok(g.negro.every(id=>N.includes(id)&&C[id].rodadaNegro<=rodada));}
  const p=g.jog[g.pendente?.p??g.vez],x=g.pendente;
  if(x){if(x.tipo==='troca')AR.manterMao(p);else if(x.tipo==='cartaMundo')AR.escolherCartaMundo(p,x.opcoes[0]);else if(x.tipo==='descobrir')AR.escolherDescoberta(p,x.opcoes[0]);else if(x.tipo==='evento')AR.escolherEvento(p,x.opcoes[0]);else if(x.tipo==='ano')AR.responderAno(p,x.opcoes[0]);else if(x.tipo==='heroi')AR.escolherHeroi(p,x.opcoes[0]);else if(x.tipo==='mao')AR.responderMao(p,p.mao.slice(0,x.n).map(c=>c.uid));else throw Error(x.tipo);}
  else if(g.fase==='bloqueio')AR.bloquear(p,{});else AR.passar(p);
 }assert.ok(rodada>=11,rodada);
}
console.log(`Curva: ${revistas} unidades de abertura revisadas, ${reduzidas} reduzidas; ${preservadas} unidades de custo alto ou transformação preservadas. Mercado Negro: preços, limites, raridade temporal, resfriamento, custo de jogar, barreira e descobertas OK.`);

// Comparação opcional com as estatísticas anteriores, usando o mesmo mercado e sementes.
if(process.argv.includes('--duelos')){
 const ids=Object.keys(D),partidas=[];for(let i=0;i<ids.length;i++)for(let j=0;j<3;j++)partidas.push([ids[i],ids[(i+1+j*7)%ids.length],1000+i*9+j]);
 function medir({AR,IA}){let rodadas=0,capital4=0,cedo=0,negros=0;for(const [a,b,semente] of partidas){const g=AR.iniciar(a,b,{ia:[true,true],semente});let passos=0,mediu=false;while(g.vencedor===null&&passos++<2500){if(!mediu&&g.rodada>=5){capital4+=g.jog.reduce((s,p)=>s+p.capital,0);mediu=true;}const P=g.pendente,p=g.jog[P?.p??g.vez];if(P){const x=P.opcoes?.[0];if(P.tipo==='cartaMundo')AR.escolherCartaMundo(p,x);else if(P.tipo==='troca')AR.manterMao(p);else if(P.tipo==='descobrir')AR.escolherDescoberta(p,x);else if(P.tipo==='evento')AR.escolherEvento(p,x);else if(P.tipo==='ano')AR.responderAno(p,x);else if(P.tipo==='heroi')AR.escolherHeroi(p,x);else AR.responderMao(p,p.mao.slice(0,P.n).map(c=>c.uid));}else if(!IA.instinto(p)&&g.vencedor===null)AR.passar(p);}assert.notEqual(g.vencedor,null,a+' '+b);if(!mediu)capital4+=g.jog.reduce((s,p)=>s+p.capital,0);rodadas+=g.rodada;cedo+=Number(g.rodada<=4);negros+=g.log.filter(l=>l.tipo==='mercado'&&l.txt?.includes('Mercado Negro')).length;}return {duelos:partidas.length,rodadasMedia:(rodadas/partidas.length).toFixed(2),capitalTotalMediaAoEntrarNa5a:(capital4/partidas.length).toFixed(2),finsAte4:cedo};}
 console.log('Sem a nova curva:',medir(velho));console.log('Com a nova curva:',medir({AR,IA}));
}
