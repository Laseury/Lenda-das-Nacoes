// node ferramentas/testar-conquista.js
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function criar(){
  const ctx=vm.createContext({console,setTimeout,avisarErro:m=>{throw Error(m)}});
  for(const [,f] of ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|conquista))\.js)(?:\?[^"]*)?"/g))
    vm.runInContext(ler(f),ctx,{filename:f});
  return vm.runInContext('({AR,AR_DECKS,AR_CARTAS,arConquista})',ctx);
}
const {AR,AR_DECKS,AR_CARTAS,arConquista}=criar();
const ids=Object.keys(AR_DECKS), caixa=new Map();
const campanha=id=>arConquista(id,ids,()=>({getItem:k=>caixa.get(k),setItem:(k,v)=>caixa.set(k,v)}));
for(const id of ids){
  let c=campanha(id);
  assert.equal(c.vencer('pg'),false);
  while(c.alvos().length){
    const x=c.alvos()[0], e=c.etapa();
    assert.ok(AR_CARTAS[c.apoio(x).id]);
    if(x==='pg')assert.equal(e.nivel,'imperador');
    assert.ok(c.vencer(x));
    c=campanha(id);
    assert.ok(!c.vencer(x));
    if(x!=='pg') assert.ok(c.escolher(e.reserva<3?'reserva':'alianca'));
  }
  assert.equal(c.terras.length,c.total);
  assert.equal(c.etapa().reserva,3);
  c.reiniciar();
  assert.equal(campanha(id).terras.length,0);
}
const c=campanha('br');
c.vencer('jp');c.escolher('reserva');c.vencer('ie');c.escolher('alianca');
const e=campanha('br').etapa();
assert.ok(e.comercio && e.aliado==='ie');
let g=AR.iniciar('br','jp',{expedicao:e,semente:15}),p=g.jog[0];
assert.equal(p.reserva,1);
const n=p.mao.length;
AR.manterMao(p);
assert.ok(p.mao.some(x=>x.id===e.apoio));
assert.equal(p.mao.length,n+2);
assert.equal(AR.iniciar('br','jp').jog[0].reserva,0);
function duelo(a){
  const g=a.iniciar('ie','jp',{ia:[false,false],semente:52});
  for(const p of g.jog){a.manterMao(p);p.inf=8;p.reserva=2;p.mao=[];}
  g.vez=g.estandarte=0;g.rodada=10;
  const [p,r]=g.jog;
  p.gaeAsc=true;
  a.paraMao(p,'a_ie_gaebulg');
  p.campo[0].equip=p.mao.pop();
  a.invocar(r,'a_jp_lavrador');
  r.deck.unshift(r.deck.splice(r.deck.findIndex(c=>c.d.tipo==='unidade'),1)[0]);
  assert.ok(a.atacar(p,[p.campo[0]]));
  assert.equal(g.fase,'reacao');
  return g;
}
{
  const g=duelo(AR),[p,r]=g.jog;
  r.reserva=0;
  assert.ok(!AR.anular(r));
  r.reserva=1;assert.ok(!AR.anular(r),'uma Reserva não basta');
  r.reserva=2;r.inf=2;assert.ok(!AR.anular(r),'quatro de mana não bastam');
  r.inf=8;
  assert.ok(AR.anular(r));
  assert.equal(r.reserva,0);
  assert.equal(r.inf,5);
  assert.equal(g.pilha.at(-1).P.custo,5);
  assert.ok(AR.passar(p));
  assert.equal(g.fase,'bloqueio');
  assert.equal(g.vez,1);
  assert.equal(r.mao.length,0);
  assert.equal(r.campo.length,1);
}
{
  const motores=[criar().AR,criar().AR];
  const jogos=motores.map((a,i)=>{
    const g=duelo(a);
    g.online={eu:i};
    a.rede={enviar:msg=>assert.equal(motores[1-i].receber(JSON.parse(JSON.stringify(msg))),'ok')};
    return g;
  });
  function agir(i,k){assert.ok(motores[i][k](jogos[i].jog[i]));}
  agir(1,'anular');agir(0,'anular');
  assert.ok(!motores[1].anular(jogos[1].jog[1]));
  agir(1,'passar');
  for(const g of jogos){
    assert.equal(g.jog[1].campo.length,0);
    assert.equal(g.jog[1].mao.length,1);
    assert.equal(g.fase,'janela');
    assert.equal(g.pilha.length,0);
  }
}
{
  const g=AR.iniciar('br','jp',{ia:[false,false],semente:16});
  const [p,r]=g.jog;
  for(const q of g.jog){AR.manterMao(q);q.inf=5;q.mao=[];}
  g.vez=0;
  AR.invocar(r,'a_jp_lavrador');
  const u=r.campo[0];
  AR.paraMao(p,'a_gl_polvora');
  AR.paraMao(r,'a_jp_kamae');
  assert.ok(AR.jogar(p,p.mao[0],u));
  assert.ok(AR.jogar(r,r.mao[0],u));
  assert.equal(g.vez,1);
  assert.equal(g.pilha.length,1);
  assert.ok(AR.temKw(u,'barreira'));
  AR.passar(r);
  assert.equal(u.dano,0);
}
console.log('Campanhas, recompensas, Gáe Bulg, anulação em cadeia, sincronização e Instantâneas OK.');
