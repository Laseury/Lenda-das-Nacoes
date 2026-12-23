/* Oráculo público: o exemplo de três respostas, alvos removidos,
 * isolamento do RNG, Segredos e informação oculta. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|visao))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const {AR,C,V}=new Function('avisarErro','console',arquivos.map(ler).join('\n')+'\nreturn {AR,C:AR_CARTAS,V:AR_VISAO};')(m=>{throw Error(m)},console);
function inicio(){
 const g=AR.iniciar('id','es',{ia:[false,false],semente:314});g.jog.forEach(p=>AR.manterMao(p));Object.assign(g,{rodada:4,vez:1,estandarte:1,fase:'acao',mundo:null,pilha:[],passes:0});
 for(const p of g.jog){p.inf=p.maxInf=10;p.reserva=0;p.mao=[];p.campo=[];p.continuas=[];p.segredos=[];}
 return g;
}
function carta(p,id){AR.paraMao(p,id);return p.mao.at(-1);}
function tres(g){
 const [p,r]=g.jog,u=AR.invocar(p,'a_id_4');
 assert.ok(AR.jogar(r,carta(r,'a_es_seguiriya'),u));assert.ok(AR.jogar(p,carta(p,'a_id_10'),u));assert.ok(AR.jogar(r,carta(r,'a_es_taconeo'),u));return u;
}
{
 const g=inicio(),u=tres(g),h=AR.resumo(),foto=JSON.stringify(AR.foto(),(k,v)=>v instanceof Set?[...v]:v),rand=AR.rand;let efeitos=0;AR.ouvinte=()=>efeitos++;
 const r=AR.preverPilha(0),r2=AR.preverPilha(0);
 assert.ok(r&&!r.parcial,JSON.stringify(r));assert.deepEqual(r,r2);assert.deepEqual(r.passos.map(x=>x.nome),['Taconeo','Muralha Insular','Seguiriya']);
 assert.equal(r.antes.unidades.find(x=>x.uid===u.uid).vida,C.a_id_4.vida);
 assert.equal(r.depois.unidades.find(x=>x.uid===u.uid).vida,C.a_id_4.vida);assert.equal(r.depois.unidades.find(x=>x.uid===u.uid).barreira,false);
 assert.ok(V.mudancas(r.passos[1].antes,r.passos[1].depois).some(x=>x.txt.includes('Barreira')));
 assert.equal(AR.resumo(),h);assert.equal(AR.rand,rand);assert.equal(efeitos,0);assert.equal(JSON.stringify(AR.foto(),(k,v)=>v instanceof Set?[...v]:v),foto);
 assert.ok(AR.passar(g.jog[g.vez]));assert.equal(AR.vida(u),r.depois.unidades.find(x=>x.uid===u.uid).vida);
 assert.equal(AR.temKw(u,'barreira'),false);assert.equal(AR.preverPilha(),null);AR.ouvinte=null;
}
{
 const g=inicio(),[p,r]=g.jog,u=AR.invocar(p,'a_id_4');u.dano=AR.vida(u)-1;
 assert.ok(AR.jogar(r,carta(r,'a_es_seguiriya'),u));assert.ok(AR.jogar(p,carta(p,'a_id_10'),u));assert.ok(AR.jogar(r,carta(r,'a_es_taconeo'),u));
 const prev=AR.preverPilha(0);assert.equal(prev.passos[1].estado,'sem alvo');assert.equal(prev.passos[2].estado,'sem alvo');assert.ok(!prev.depois.unidades.some(x=>x.uid===u.uid));
}
{
 const g=inicio(),u=tres(g),[p,r]=g.jog;
 const id=Object.values(C).find(d=>d.tipo==='segredo').id;r.segredos=[{uid:90001,id,d:C[id],dono:1}];
 const x=AR.preverPilha(0);assert.ok(x.avisos.some(a=>a.includes('Segredos')));assert.equal(r.segredos[0].id,id);
 const oculta=Object.values(C).find(d=>d.tipo==='unidade'&&d.nome!==u.d.nome);
 r.mao.push({uid:90002,id:oculta.id,d:oculta,dono:1});
 const y=AR.preverPilha(0);assert.ok(!JSON.stringify(y).includes(oculta.nome),'não vaza nome de carta oculta');
}
{
 const g=inicio(),[p,r]=g.jog,u=AR.invocar(p,'a_id_4');p.reserva=2;
 assert.ok(AR.jogar(r,carta(r,'a_es_taconeo'),u));assert.ok(AR.anular(p));
 const h=AR.resumo(),x=AR.preverPilha(0);assert.equal(x.passos[0].nome,'Contramedida');assert.equal(x.passos[1].estado,'anulado');assert.equal(x.depois.unidades.find(z=>z.uid===u.uid).vida,C.a_id_4.vida);assert.equal(AR.resumo(),h);
 assert.ok(AR.passar(g.jog[g.vez]));assert.equal(AR.vida(u),C.a_id_4.vida);
}
console.log('Oráculo: 3 efeitos em ordem, Barreira, alvos ausentes, informação oculta, RNG e estado preservados.');
