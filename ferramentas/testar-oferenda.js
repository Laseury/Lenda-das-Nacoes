/* node ferramentas/testar-oferenda.js — regras, 28 efeitos e lockstep. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),ler=f=>fs.readFileSync(path.join(root,f),'utf8');
const files=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',files.map(ler).join('\n')+'\nreturn {AR,D:AR_DECKS,C:AR_CARTAS,IA:AR_IA};')(m=>{throw Error(m)},{...console,warn:()=>{}});
const {AR,D,C,IA}=load();
function inicio(id='br',a=AR,online=null){
  const g=a.iniciar(id,'br',{ia:online?[false,false]:[true,true],semente:123,online});
  if(g.pendente){a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);}
  g.rodada=3;g.vez=0;g.estandarte=0;g.fase='acao';g.passes=0;g.mundo=null;g.atacou=false;
  for(const p of g.jog){p.mao=[];p.inf=p.maxInf=3;p.reserva=0;p.capital=15;}
  return g;
}
const mao=(a,p,id='a_jp_lavrador')=>{a.paraMao(p,id);return p.mao.at(-1);};
{
  const g=inicio(),[p,r]=g.jog,c=mao(AR,p),u=AR.invocar(p,'a_jp_lavrador'),b=AR.invocar(r,'a_jp_lavrador');
  for(const n of [1,2]){g.rodada=n;assert.equal(AR.podeOfertar(p),false);assert.equal(AR.ofertar(p,c,'renovacao'),false);}
  g.rodada=3;g.passes=1;
  assert.ok(AR.podeOfertar(p));assert.equal(AR.ofertas(p).length,4);
  assert.equal(AR.ofertar(p,c,'inexistente'),false);
  assert.equal(AR.ofertar(p,c,'ofensiva'),false);
  assert.equal(AR.ofertar(p,c,'ofensiva',b),false);
  assert.equal(AR.ofertar(p,c,'renovacao',u),false);
  const mortes=[...p.mortos],inf=p.inf,vida=AR.vida(u),atk=AR.atk(u);
  assert.ok(AR.ofertar(p,c,'ofensiva',u));assert.equal(AR.atk(u),atk+2);assert.equal(AR.vida(u),vida);
  assert.ok(!p.mao.includes(c));assert.deepEqual(p.mortos,mortes);assert.equal(p.inf,inf);
  assert.equal(g.vez,1);assert.equal(g.passes,0);assert.equal(p.oferta,3);assert.equal(AR.reviver(p),null);
  const c2=mao(AR,p);g.vez=0;assert.equal(AR.ofertar(p,c2,'protecao',u),false);
  g.rodada=4;assert.ok(AR.ofertar(p,c2,'protecao',u));assert.equal(u.tempVida,2);
  // Duas passagens encerram a rodada e removem os bônus temporários.
  assert.ok(AR.passar(r));assert.ok(AR.passar(p));assert.equal(u.tempAtk,0);assert.equal(u.tempVida,0);
}
{
  const g=inicio(),p=g.jog[0];
  for(const id of ['a_bs_navio','a_br_sup_19','a_br_sup_20','a_ru_lasca']){
    assert.ok(C[id],id);const c=mao(AR,p,id);assert.equal(AR.valeOferta(p,c),false,id);
    assert.equal(AR.ofertar(p,c,'renovacao'),false,id);
  }
  const c=mao(AR,p),topo=p.deck[0],n=p.deck.length,antes=p.mao.length;
  assert.ok(AR.ofertar(p,c,'renovacao'));assert.ok(p.mao.includes(topo));assert.equal(p.mao.length,antes);assert.equal(p.deck.length,n-1);
}
// Exercita cada efeito nacional com um estado em que ele pode produzir resultado.
for(const id of Object.keys(D)){
  const g=inicio(id),[p,r]=g.jog,c=mao(AR,p),u=AR.invocar(p,'a_jp_lavrador'),v=AR.invocar(p,'a_jp_lavrador'),b=AR.invocar(r,'a_jp_lavrador');
  p.saudade=2;p.erasN=2;g.ano='rato';p.divida=3;p.tinta='F';p.tracos='';g.mare=1;g.noite=true;u.romanizada=true;
  if(id==='cn'){const x=mao(AR,p,'a_cn_rato');p.mao.pop();p.deck.unshift(x);}
  if(id==='jp')mao(AR,p,'a_jp_aspespada');
  if(id==='au'){const d=Object.values(C).find(d=>d.guardiaoOpala);const x=mao(AR,p,d.id);p.mao.pop();p.deck.unshift(x);p.auEspecies=[];}
  if(id==='ma')AR.invocar(p,'a_ma_caravana');
  if(id==='th'){const arun=AR.invocar(p,'a_th_arun');arun.dano=2;}
  if(id==='ie')AR.campeao(p).dano=2;
  if(id==='pe'){p.sol=10;p.deuses=false;}
  if(id==='ca'){p.expedicoes=[{u:v,rota:'montanha',volta:g.rodada+2}];p.campo.splice(p.campo.indexOf(v),1);}
  if(id==='ng'||id==='id')p.vinculos={[id==='ng'?'solar':'comercio']:{uid:u.uid,rodada:2}};
  const o=AR.ofertas(p)[0];assert.equal(o.id,'nacional');assert.ok(o.texto,id);assert.ok(o.ok,id+' indisponível');
  const antes={capital:p.capital,ouro:p.moedas,agitado:p.agitado,sol:p.sol,atk:u.tempAtk,vida:u.tempVida,sangue:p.sangue||0,caravana:p.campo.find(x=>x.id==='a_ma_caravana')?.etapas||0,deck:p.deck.length,custo:id==='jp'?AR.custo(p,p.mao.at(-1)):0};
  assert.ok(AR.ofertar(p,c,'nacional'),id);assert.equal(g.vez,1,id);assert.ok(!p.mao.includes(c));
  switch(id){
    case 'br':assert.equal(u.tempAtk,antes.atk+1);assert.equal(v.tempAtk,1);break;
    case 'jp':assert.equal(p.ofertaEvolucao,3);assert.equal(AR.custo(p,p.mao.at(-1)),antes.custo-1);g.vez=0;p.inf=10;u.entrou=1;assert.ok(AR.jogar(p,p.mao.at(-1),u));assert.equal(p.ofertaEvolucao,0);break;
    case 'es':assert.ok(AR.temKw(u,'rapido'));break;
    case 'gr':assert.ok(AR.temKw(u,'desafio'));break;
    case 'no':assert.equal(p.agitado,antes.agitado+1);break;
    case 'pt':assert.equal(p.capital,antes.capital+3);break;
    case 'pg':case 'eg':assert.equal(p.capital,antes.capital+2);break;
    case 'ie':assert.equal(AR.campeao(p).dano,0);break;
    case 'cn':assert.ok(p.mao.some(x=>x.d.signo==='rato'));assert.equal(p.deck.length,antes.deck-1);break;
    case 'ru':assert.equal(AR.estilhacosNaMao(r),1);break;
    case 'oe':assert.ok(AR.temKw(b,'procurado'));break;
    case 'pe':assert.equal(p.sol,antes.sol-1);break;
    case 'th':assert.equal(p.campo.find(x=>x.d.heroi?.base==='a_th_arun').dano,0);break;
    case 'dr':assert.equal(p.sangue,antes.sangue+1);break;
    case 'rm':assert.equal(u.tempAtk,antes.atk+1);assert.equal(u.tempVida,antes.vida+1);break;
    case 'au':assert.ok(p.mao.some(x=>x.d.guardiaoOpala));break;
    case 'ma':assert.equal(p.campo.find(x=>x.id==='a_ma_caravana').etapas,antes.caravana+1);break;
    case 'mn':assert.ok(AR.temKw(u,'esmagar'));break;
    case 'kr':assert.equal(p.tracos,'F');break;
    case 'nl':assert.equal(g.mare,2);break;
    case 'mx':assert.equal(p.divida,2);break;
    case 'in':assert.equal(p.votos,1);assert.ok(AR.temKw(u,'barreira'));break;
    case 'ca':assert.equal(p.expedicoes[0].volta,4);break;
    case 'vn':assert.equal(p.formacaoPreparada,3);break;
    case 'ng':assert.equal(p.capital,antes.capital+2);assert.ok(!p.vinculos.solar);break;
    case 'id':assert.equal(u.tempAtk,antes.atk+1);assert.equal(u.tempVida,antes.vida+1);break;
    case 'bs':assert.equal(p.moedas,antes.ouro+1);assert.equal(p.saques,0);break;
    default:assert.fail(id);
  }
}
// Descartes e alvos transmitidos como UIDs; dois motores independentes devem bater.
{
  const x=load().AR,y=load().AR,a=inicio('bs',x,{eu:0}),b=inicio('bs',y,{eu:1});
  const setup=(api,g)=>{const [p,r]=g.jog;mao(api,p);mao(api,r);api.invocar(p,'a_bs_recruta');api.invocar(r,'a_jp_lavrador');};
  setup(x,a);setup(y,b);assert.equal(x.resumo(),y.resumo());
  x.rede={enviar:m=>assert.equal(y.receber(JSON.parse(JSON.stringify(m))),'ok')};
  y.rede={enviar:m=>assert.equal(x.receber(JSON.parse(JSON.stringify(m))),'ok')};
  assert.ok(x.ofertar(a.jog[0],a.jog[0].mao[0],'nacional'));
  assert.ok(y.ofertar(b.jog[1],b.jog[1].mao[0],'protecao',b.jog[1].campo[0]));
  assert.equal(x.resumo(),y.resumo());assert.deepEqual(a.jog.map(p=>p.oferta),[3,3]);assert.deepEqual(b.jog.map(p=>p.oferta),[3,3]);
}
console.log('Oferenda Tática: quatro opções, 28 efeitos nacionais, limites, alvos, cartas protegidas, sem cemitério e rede sincronizada — OK.');
