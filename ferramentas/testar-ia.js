// node ferramentas/testar-ia.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const assert = require('node:assert/strict');
const ler = nome => fs.readFileSync(path.resolve(__dirname, '..', nome), 'utf8');
const contexto = vm.createContext({ console, setTimeout, avisarErro: msg => { throw Error(msg); } });
for (const [, nome] of ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"]*)?"/g))
  vm.runInContext(ler(nome), contexto, {filename:nome});
const { AR, AR_IA, AR_DECKS } = vm.runInContext('({AR, AR_IA, AR_DECKS})', contexto);
const cfg = { ...AR_IA.NIVEIS.mestre, ms: Infinity, min: 3, max: 3, semente: 173 };
{
  const g = inicio('jp'), [p,r] = g.jog;
  for (const lado of [p,p,r]) AR.invocar(lado,'a_jp_lavrador');
  const [a,livre] = p.campo, [b] = r.campo;
  assert.ok(AR.atacar(p,[a,livre]));
  const antes = [AR.vida(a),AR.vida(b),r.capital,g.fase,g.vez];
  const pv = AR.preverCombate(0,g.combate.pares.map(x=>({...x,b:x.a===a?b:null})));
  assert.deepEqual([AR.vida(a),AR.vida(b),r.capital,g.fase,g.vez],antes);
  assert.ok(!g.combate.pares[0].b);
  assert.ok(AR.bloquear(r,{[a.uid]:b}));
  AR.passar(p);
  AR.passar(r);
  assert.ok(!g.combate);
  assert.equal(pv.restante,r.capital);
  for (const u of [a,b,livre]) assert.equal(pv.vidas.get(u.uid),Math.max(0,AR.vida(u)),'previsão limita a Vida visual a zero');
}
function inicio(id, rodada = 5) {
  const g = AR.iniciar(id,'br',{nomes:['A','B'],ia:[true,true],semente:71});
  g.vez = g.estandarte = 0;
  g.rodada = rodada;
  for (const p of g.jog) {
    p.mao = [];
    p.campo = [];
    p.inf = p.maxInf = Math.min(10,rodada);
  }
  return g;
}
function decidir(p) {
  const it = AR_IA.raciocinar(p,cfg);
  let passo = it.next();
  while (!passo.done) passo = it.next();
  return passo.value;
}
for (const id of Object.keys(AR_DECKS)) {
  const g = AR.iniciar(id,'mn',{nomes:['A','B'],ia:[true,true],semente:98});
  g.vez = 0;
  g.jog[0].inf = 8;
  const antes = JSON.stringify(g);
  const j = decidir(g.jog[0]);
  assert.ok(j.k,id);
  assert.equal(JSON.stringify(g),antes,'O raciocínio alterou o duelo de '+id);
}
{
  const g = inicio('au'), p = g.jog[0];
  p.auVeios = ['a_au_vombate'];
  const rand = AR.rand;
  AR.rand = () => { throw Error('Consumiu a sorte da partida real'); };
  AR.simular(0, copia => { copia.jog[0].auVeios.shift(); AR.rand(); }, 7);
  assert.equal(p.auVeios.length,1);
  assert.throws(() => AR.rand(), /sorte da partida/);
  AR.rand = rand;
}
for (const [deck,id,letal] of [['eg','a_eg_10',7],['mn','a_mn_10',8]]) {
  const g = inicio(deck,10), [p,r] = g.jog;
  r.capital = letal;
  AR.paraMao(p,'a_eg_5');
  AR.paraMao(p,id);
  AR.paraMao(p,id);
  assert.equal(decidir(p).c?.id,id,'Deve iniciar a sequência de dano com '+id);
  for(let n=0; n<18 && g.vencedor===null && g.rodada===10; n++) {
    if(g.vez === p.i) AR_IA.agir(p,cfg);
    else AR.passar(r);
  }
  assert.equal(g.vencedor,p.i);
  assert.equal(g.rodada,10);
}
{
  const g=inicio('eg',9), [p]=g.jog;
  AR.invocar(p,'a_eg_0');
  const u=p.campo[0], antes=AR.atk(u);
  assert.ok(!AR.podeSerAtacante(u));
  g.rodada=10;
  assert.ok(AR.podeSerAtacante(u));
  assert.equal(AR.atk(u),antes+1);
  g.rodada=11;
  assert.equal(AR.atk(u),antes+1);
}
for (const anular of [false,true]) {
  const g=inicio('eg',10), [p,r]=g.jog;
  const vida=r.capital;
  AR.paraMao(p,'a_eg_10');
  AR.paraMao(p,'a_eg_10');
  assert.ok(AR.jogar(p,p.mao[0]));
  if(anular) { r.reserva=2; assert.ok(AR.anular(r)); }
  assert.ok(AR.passar(g.jog[g.vez]));
  assert.equal(r.capital,vida-(anular?0:7));
  assert.ok(AR.passar(r));
  assert.equal(p.inf,4,'A Barca custa 6, mesmo quando é anulada.');
  assert.equal(AR.jogar(p,p.mao[0]),false);
  assert.equal(p.mao.length,1);
  assert.ok(AR.passar(p));
  assert.equal(g.rodada,11);
  if(g.vez!==0) AR.passar(r);
  assert.ok(AR.podeJogar(p,p.mao[0]));
}
{
  const g=inicio('ma'), p=g.jog[0];
  AR.invocar(p,'a_ma_caravana');
  const u=p.campo[0];
  assert.equal(AR.vida(u),u.d.vida);
  assert.equal(AR.atk(u),u.d.atk);
  AR.paraMao(p,'a_ma_sal');
  assert.ok(AR.jogar(p,p.mao[0]));
  assert.equal(AR.vida(u),u.d.vida+1);
}
{
  const g = inicio('mn'), [p,r] = g.jog;
  AR.invocar(p,'a_mn_0');
  r.capital = AR.atk(p.campo[0]);
  assert.equal(decidir(p).k,'atacar');
}
{
  // Um único Vigia não consegue parar os dois Elusivos, mesmo com outro defensor.
  const g = inicio('mn'), [p,r] = g.jog;
  r.capital = 2;
  AR.invocar(p,'a_mn_2');
  AR.invocar(p,'a_mn_2');
  r.capital=AR.atk(p.campo[0]);
  AR.invocar(r,'a_eg_0');
  AR.invocar(r,'a_mn_4');
  const j = decidir(p);
  assert.equal(j.k,'atacar');
  assert.equal(j.sel.length,2);
}
{
  const g = inicio('eg'), [p,r] = g.jog;
  p.capital = 2;
  AR.invocar(p,'a_eg_0');
  AR.invocar(r,'a_mn_0');
  p.capital=AR.atk(r.campo[0]);
  g.estandarte = g.vez = 1;
  assert.ok(AR.atacar(r,r.campo.slice(),{}));
  assert.equal(g.fase,'bloqueio');
  const j = decidir(p);
  assert.equal(j.mapa[r.campo[0].uid],p.campo[0].uid,'Deve evitar dano letal');
}
{
  const g = inicio('eg',9), [p] = g.jog;
  AR.paraMao(p,'a_eg_10');
  AR.paraMao(p,'a_eg_0');
  assert.equal(AR.podeJogar(p,p.mao[0]),false);
  const simular = AR.simular;
  let ate = 0;
  AR.simular = (i,fn,s) => simular(i, copia => {
    const valor = fn(copia);
    ate = Math.max(ate,copia.rodada);
    return valor;
  },s);
  const dificil = AR_IA.raciocinar(p,{...AR_IA.NIVEIS.dificil,ms:Infinity,max:2,semente:173});
  for (const passo of dificil) void passo;
  assert.equal(ate,11,'O Difícil deve concluir a rodada atual e a seguinte');
  ate = 0;
  decidir(p);
  AR.simular = simular;
  assert.ok(ate >= 12,'O Mestre deve concluir a rodada atual e as duas seguintes');
}
console.log(Object.keys(AR_DECKS).length+' decks verificados. Simulação isolada, finalizações, bloqueio e previsão passaram.');
