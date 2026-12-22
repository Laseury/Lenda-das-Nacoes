// node ferramentas/testar-eventos.js
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
function motor(){
  const ctx=vm.createContext({console,setTimeout,avisarErro:m=>{throw Error(m)}});
  for(const [,f] of ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"]*)?"/g))
    vm.runInContext(ler(f),ctx,{filename:f});
  // A tropa de referência de 1/2 torna as expectativas dos eventos independentes do balanceamento.
  vm.runInContext('Object.assign(AR_CARTAS.a_jp_lavrador,{atk:1,vida:2})',ctx);
  return vm.runInContext('({AR,AR_MUNDO,AR_CARTAS})',ctx);
}
const {AR,AR_MUNDO,AR_CARTAS}=motor();
function inicio(deck='jp',rival='jp',a=AR){
  const g=a.iniciar(deck,rival,{ia:[false,false],semente:41});
  for(const p of g.jog){a.manterMao(p);p.mao=[];p.campo=[];p.inf=p.maxInf=8;}
  g.vez=g.estandarte=0;
  return g;
}
function revelar(g,id){
  const n=AR_MUNDO[id].rodada;
  g.rodada=n-1;g.mundoFila=[id];g.ultimaLiberacao=n;
  assert.ok(AR.passar(g.jog[g.vez]));assert.ok(AR.passar(g.jog[g.vez]));
  assert.equal(g.mundo.id,id);
}
function resolver(g){
  for(let n=0;g.pendente && n<10;n++){
    const P=g.pendente,p=g.jog[P.p];
    if(P.tipo==='cartaMundo')assert.ok(AR.escolherCartaMundo(p,P.opcoes[0]));
    else if(P.tipo==='mao')assert.ok(AR.responderMao(p,p.mao.slice(0,P.n).map(c=>c.uid)));
    else throw Error(P.tipo);
  }
  assert.ok(!g.pendente && !g.inicioMundo);
}
const unidade=p=>AR.invocar(p,'a_jp_lavrador');
for(const [n,q] of [[1,0],[2,0],[3,5],[5,5],[6,10],[9,14],[12,17]])
  assert.equal(AR.eventosLiberados(n).length,q);
for(const d of Object.values(AR_MUNDO)){
  assert.ok(d.pangeia && d.clima && d.raridade);
  const g=inicio('pg');revelar(g,d.id);resolver(g);
}
{
  const g=inicio('pg'),[p]=g.jog;
  p.capital=12;AR.precipitar(p);assert.equal(g.mundo,null);assert.equal(p.capital,14);
  g.rodada=3;AR.precipitar(p);
  assert.ok(g.pendente.opcoes.every(id=>AR_MUNDO[id].rodada===3));
  assert.ok(AR.escolherEvento(p,g.pendente.opcoes[0]));
  AR.fixar(p);const id=g.mundo.id;
  g.rodada=5;AR.passar(p);AR.passar(g.jog[1]);resolver(g);
  assert.equal(g.mundo.id,id);assert.equal(p.erasN,2);
}
{
  const g=inicio('jp','ru'),[p,r]=g.jog,a=unidade(p),b=unidade(r);
  revelar(g,'inverno');
  assert.equal(AR.atk(a),0);assert.ok(p.campo.includes(a));assert.ok(!AR.podeSerAtacante(a));
  assert.equal(AR.atk(b),1);assert.ok(AR.podeBloquear(a,b));
}
{
  const g=inicio(),[p,r]=g.jog;
  const xs=[unidade(p),unidade(p),unidade(p)],b=unidade(r);
  g.mundo=AR_MUNDO.ventos;
  assert.ok(AR.atacar(p,xs));assert.deepEqual(xs.map(AR.atk),[2,2,1]);
  AR.atordoar(xs[0]);assert.equal(AR.atk(xs[2]),1);
}
for(const id of ['torneio','paz']){
  const g=inicio(),[p,r]=g.jog,a=unidade(p),b=unidade(r);
  g.mundo=AR_MUNDO[id];if(id==='paz'){assert.equal(AR.limiteAtaque(p),3);a.permAtk=1;}
  assert.ok(AR.atacar(p,[a]));assert.ok(AR.bloquear(r,{[a.uid]:b}));
  const pv=AR.preverCombate(0,g.combate.pares);
  assert.equal(AR.vida(b),id==='paz'?3:2);
  assert.equal(AR.atk(a),id==='paz'?2:3);
  AR.passar(p);AR.passar(r);
  assert.equal(p.mao.length,id==='torneio'?1:0);
  assert.equal(r.campo.includes(b),id==='paz');
  assert.equal(pv.vidas.get(b.uid),id==='paz'?1:0);
  assert.equal(AR.vida(a),id==='paz'?1:2);
}
{
  const g=inicio(),p=g.jog[0],n=p.deck.length;
  revelar(g,'eclipse');assert.equal(p.mao.length,3);
  assert.ok(!AR.responderMao(p,[p.mao[0].uid,p.mao[0].uid]));
  resolver(g);assert.equal(p.mao.length,2);assert.equal(p.deck.length,n-2);
}
for(const id of ['conhecimento','ouro','despertar','convergencia']){
  const g=inicio(),p=g.jog[0],antes=p.deck.slice();
  revelar(g,id);
  const P=g.pendente;
  assert.equal(P.tipo,'cartaMundo');
  assert.ok(!AR.escolherCartaMundo(p,'invalida'));
  if(id==='convergencia')assert.ok(P.opcoes.length===3 && P.opcoes.every(k=>AR_CARTAS[k].nacao!==p.nacao));
  const escolhido=id==='conhecimento'?antes[1].id:P.opcoes.at(-1);
  assert.ok(AR.escolherCartaMundo(p,escolhido));resolver(g);
  const c=p.mao[0];assert.equal(c.id,escolhido);
  if(id==='conhecimento')assert.equal(p.deck[0],antes[3]);
  if(id==='ouro')assert.equal(p.mao.length,1);
  if(id==='despertar'){
    assert.ok(c.d.kw.includes('lenda'));assert.equal(AR.custo(p,c),Math.max(0,c.d.custo-2));
    g.edicaoMundo++;assert.equal(AR.custo(p,c),c.d.custo);
  }
}
{
  const g=inicio(),[p,r]=g.jog;
  p.mortos.push('a_jp_lavrador');revelar(g,'revolta');
  const u=p.campo[0];assert.equal(AR.vida(u),1);AR.dano(u,1);
  AR.passar(g.jog[g.vez]);AR.passar(g.jog[g.vez]);
  assert.equal(p.mortos.length,0);assert.equal(p.campo.length,0);
}
{
  const g=inicio();revelar(g,'feira');
  const p=g.jog[g.vez],id=g.mercado[0].id,inf=p.inf;
  assert.equal(p.mao.length,2);assert.ok(AR.renovarMercado(p,0));
  assert.notEqual(g.mercado[0].id,id);assert.ok(!AR.renovarMercado(p,1));assert.equal(p.inf,inf);
}
{
  const g=inicio('pg'),[p,r]=g.jog;g.mundo=AR_MUNDO.reis;
  const custo=AR.custoPoder(p);
  for(let i=0;i<2;i++){g.vez=0;assert.ok(AR.usarPoder(p));AR.passar(r);}
  g.vez=0;assert.ok(!AR.usarPoder(p));assert.equal(p.inf,8-2*custo);
}
{
  const g=inicio('pg'),[p,r]=g.jog;
  p.continuas=[{id:'a_pg_calendario',d:AR_CARTAS.a_pg_calendario}];
  g.rodada=8;g.ultimaLiberacao=9;g.mundoFila=['ouro','feira','paz'];
  AR.passar(p);AR.passar(r);
  assert.equal(g.pendente.tipo,'evento');assert.equal(p.mao.length,0);
  assert.ok(AR.escolherEvento(p,'ouro'));resolver(g);
  assert.equal(p.mao.length,1);assert.equal(r.mao.length,1);
  assert.equal(p.inf,p.maxInf+1);assert.equal(r.inf,r.maxInf);
}
// Dois motores separados recebem apenas as ações serializadas do rival.
{
  const motores=[motor().AR,motor().AR];
  const jogos=motores.map((a,i)=>{
    const g=inicio('jp','br',a);
    g.online={eu:i};g.rodada=8;g.ultimaLiberacao=9;g.mundoFila=['conhecimento','feira'];
    a.rede={enviar:msg=>assert.equal(motores[1-i].receber(JSON.parse(JSON.stringify(msg))),'ok')};
    return g;
  });
  function acao(i,k,...args){assert.ok(motores[i][k](jogos[i].jog[i],...args));}
  acao(0,'passar');acao(1,'passar');
  for(const i of [0,1])acao(i,'escolherCartaMundo',jogos[i].pendente.opcoes[1],1);
  for(const g of jogos){g.rodada=11;g.ultimaLiberacao=12;}
  acao(1,'passar');acao(0,'passar');
  acao(0,'renovarMercado',0);
  const estado=g=>JSON.stringify([g.mercado,g.jog.map(p=>[p.mao,p.deck].map(xs=>xs.map(c=>c.uid)))]);
  assert.equal(estado(jogos[0]),estado(jogos[1]));
}
console.log('17 eventos, progressão, compras, combate, mercado, Pangeia e sincronização verificados.');
