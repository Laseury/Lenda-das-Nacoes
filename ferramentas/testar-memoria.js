// node ferramentas/testar-memoria.js — memória isolada, sem usar os duelos do usuário.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const store=new Map();
const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const ctx=vm.createContext({console,localStorage,setTimeout});
for (const [, f] of ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|memoria|ia))\.js)(?:\?[^"]*)?"/g))
  vm.runInContext(ler(f),ctx,{filename:f});
const {AR,AR_IA,AR_DECKS}=vm.runInContext('({AR,AR_IA,AR_DECKS})',ctx);
const op={ia:[false,true],semente:39};
let m=ctx.AR_MEMORIA;
function novo(deck='mn',cpu='eg'){
  m.iniciar(deck,op,0);
  AR.ouvinte=m.observar;
  const g=AR.iniciar(deck,cpu,op);
  if(g.pendente?.tipo==='troca')AR.manterMao(g.jog[0]);
  g.vez=g.estandarte=0;
  g.rodada=6;
  for(const p of g.jog){p.campo=[];p.inf=p.maxInf=6;p.mao=[];}
  return g;
}
for(const cfg of [{ia:[true,true]},{...op,online:{eu:0}},{...op,tutorial:true}]){
  m.iniciar('mn',cfg,0);
  m.observar('fim',{vencedor:1});
  assert.equal(m.resumo('mn').total,0);
}
AR.desistir(novo().jog[0]);
assert.equal(m.resumo('mn').total,0);
for(let i=0;i<3;i++){
  const g=novo(),[p,cpu]=g.jog;
  AR.paraMao(p,'a_mn_0');AR.paraMao(p,'a_mn_1');
  assert.ok(AR.jogar(p,p.mao[0]));
  if(i===2)assert.equal(m.ler(1).proxima,'a_mn_1');
  g.vez=0;
  assert.ok(AR.jogar(p,p.mao[0]));
  g.vez=0;
  assert.ok(AR.atacar(p,p.campo.slice(),{}));
  assert.ok(m.ler(1).agressao>0);
  assert.equal(m.ler(0),null);
  m.observar('segredoPosto',{p,get c(){throw Error('Leu um segredo oculto');}});
  AR.vencer(p,'Capital derrotada');
  m.observar('fim',{vencedor:0});
  assert.equal(m.resumo('mn').total,i+1);
}
vm.runInContext(ler('js/arena/memoria.js'),ctx);
m=ctx.AR_MEMORIA;
assert.equal(m.resumo('mn').mesmo,3);
assert.equal(m.resumo('eg').mesmo,0);
assert.match(m.resumo('mn').estilo,/Ataques/);
const decidir=(p,nivel)=>{
  const cfg=AR_IA.NIVEIS[nivel];
  const it=AR_IA.raciocinar(p,{...cfg,ms:Infinity,min:cfg.min,max:cfg.min,semente:7});
  let x=it.next();while(!x.done)x=it.next();
  return x.value;
};
for(const nivel of ['lendario','imperador']){
  const g=novo(),[p,cpu]=g.jog;
  g.vez=1;
  AR.paraMao(cpu,'a_eg_0');
  AR.paraMao(cpu,'a_eg_1');
  const simular=AR.simular;
  let ate=0;
  AR.simular=(i,fn,s)=>simular(i,copia=>{
    const v=fn(copia);
    ate=Math.max(ate,copia.rodada);
    return v;
  },s);
  const antes=JSON.stringify(m.ler(1));
  decidir(cpu,nivel);
  assert.equal(JSON.stringify(m.ler(1)),antes);
  assert.ok(ate>=g.rodada+AR_IA.NIVEIS[nivel].prof+1,nivel);
  AR.simular=simular;
}
{
  // Mesma posição e mesmos sorteios, variando somente o histórico observado.
  m.apagar();
  const g=novo(),[p,cpu]=g.jog;
  g.vez=1; cpu.capital=8;
  // Isole a reação ao estilo do jogador das mudanças na fila de eventos.
  g.mundo=vm.runInContext('AR_MUNDO.lua',ctx);
  g.mundoFixo=true;
  for(const c of ['a_eg_0','a_eg_9','a_eg_11','a_eg_3','a_eg_12'])AR.paraMao(cpu,c);
  for(const c of ['a_mn_1','a_mn_2'])AR.invocar(p,c);
  function comparar(agressivo) {
    m.iniciar('mn',op,0);
    for(let k=0;k<6;k++){
      if(agressivo)m.observar('ataque',{p,quantidade:3,disponiveis:3});
      else m.observar('tatica',{p,c:{id:'a_mn_7',d:{velocidade:'rapida'}}});
    }
    const it=AR_IA.raciocinar(cpu,{...AR_IA.NIVEIS.imperador,ms:Infinity,max:5,semente:22});
    let x=it.next();while(!x.done)x=it.next();
    return {acao:x.value.c?.id || x.value.k, perfil:m.ler(1)};
  }
  // Contra pressão, tanto a cura de Merit quanto a Sacerdotisa recuperam a Capital.
  const agressivo=comparar(true), controle=comparar(false);
  assert.ok(agressivo.perfil.agressao>controle.perfil.agressao);
  assert.ok(agressivo.acao && controle.acao);
  // A expansão muda os futuros possíveis: a melhor ação pode coincidir, embora o perfil observado seja diferente.
}
for(const deck of Object.keys(AR_DECKS)){
  const g=novo('mn',deck),[p,cpu]=g.jog;
  AR.invocar(p,'a_mn_0');
  AR.comprar(cpu,4);
  g.vez=g.estandarte=1;
  m.observar('ataque',{p,quantidade:3,disponiveis:3});
  for(const nivel of ['lendario','imperador'])assert.ok(decidir(cpu,nivel).k,deck);
}
for(let i=0;i<32;i++){
  m.iniciar('jp',op,0);
  m.observar('fim',{vencedor:1});
}
assert.equal(m.resumo('jp').total,30);
assert.equal(m.resumo('mn').mesmo,0);
m.apagar();
assert.equal(store.size,0);
assert.equal(m.ler(1),null);
console.log('Memória, privacidade, combinações, persistência e novos horizontes verificados.');
