/* Regressões dos poderes preparados e gastos opcionais: regras, alvos,
 * prioridade, expiração, IA, cópia de simulação e protocolo online. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',arquivos.map(ler).join('\n')+'\nreturn {AR,IA:AR_IA,C:AR_CARTAS,D:AR_DECKS};')(m=>{throw Error(m)},{...console,warn:()=>{}});
const x=load(),{AR,IA,C}=x;
function partida(ctx,id,online=null){
  const a=ctx.AR,g=a.iniciar(id,'br',{ia:[false,false],semente:71,online});
  g.jog.forEach(p=>a.manterMao(p));g.rodada=4;g.vez=g.estandarte=0;g.fase='acao';g.mundo=null;g.pilha=[];g.passes=0;g.atacou=false;
  for(const p of g.jog){p.inf=p.maxInf=10;p.reserva=0;p.mao=[];p.campo=[];p.continuas=[];}
  return g;
}
const carta=(a,p,id)=>{a.paraMao(p,id);return p.mao.at(-1);};
const vez=(g,p)=>{g.vez=p.i;g.fase='acao';g.passes=0;};
function resolver(a,g){let i=0;while(g.pilha.length&&i++<8)assert.ok(a.passar(g.jog[g.vez]));assert.equal(g.pilha.length,0);}
function fonte(ctx,g,id){
  const p=g.jog[0],a=ctx.AR;
  if(ctx.C[id].tipo==='unidade')return a.invocar(p,id);
  assert.ok(a.jogar(p,carta(a,p,id)));vez(g,p);return p.continuas.at(-1);
}
function preparar(ctx,g,id){
  const c=fonte(ctx,g,id),a=ctx.AR;assert.equal(a.ativacoesPreparadas(g.jog[0]).length,0);
  assert.ok(a.passar(g.jog[g.vez]));assert.ok(a.passar(g.jog[g.vez]));
  assert.equal(g.rodada,5);assert.equal(c.manualRodada,5);vez(g,g.jog[0]);return c;
}
// Rússia: aguardar outro alvo, priorizar um abate, pagar zero e não repetir.
{
  const g=partida(x,'ru'),[p,r]=g.jog,b=AR.invocar(r,'a_br_sambista'),c=preparar(x,g,'a_ru_palacio');
  assert.equal(b.gelo||0,0,'o Palácio não age automaticamente');
  const u=AR.invocar(r,'a_br_sambista');const op=AR.ativacoes(p).find(y=>y.fonte===c&&y.alvo===u);assert.ok(op);
  assert.equal(AR.acaoNacao(p,op.k,b===u?null:p.campo[0]),false);
  g.vez=1;assert.equal(AR.acaoNacao(p,op.k,u),false);vez(g,p);
  g.pilha=[{p:1}];assert.equal(AR.acaoNacao(p,op.k,u),false);g.pilha=[];
  const inf=p.inf;assert.ok(AR.acaoNacao(p,op.k,u));assert.equal(u.gelo,1);assert.equal(b.gelo||0,0);assert.equal(p.inf,inf);assert.equal(g.vez,0);assert.equal(AR.acaoNacao(p,op.k,u),false);
  const v=fonte(x,g,'a_ru_baba2');v.manualRodada=g.rodada;AR.buff(b,0,2,false);u.dano=AR.vida(u)-1;
  assert.ok(IA.instinto(p));assert.equal(v.manualRodada,0,'IA usou a fonte');assert.ok(!r.campo.includes(u),'IA preferiu o abate');
}
{
  const g=partida(x,'ru'),[p,r]=g.jog,c=fonte(x,g,'a_ru_palacio'),u=AR.invocar(r,'a_br_sambista');
  c.manualRodada=g.rodada;u.dano=AR.vida(u)-1;p.mao=[];p.inf=p.reserva=0;g.estandarte=1;vez(g,p);
  const antes=AR.resumo(),it=IA.raciocinar(p,{...IA.NIVEIS.mestre,ms:Infinity,min:2,max:2,semente:99});
  let passo=it.next();while(!passo.done)passo=it.next();
  assert.equal(AR.resumo(),antes,'o Mestre só simula, não consome a fonte real');
  assert.equal(passo.value.k,'manual');assert.equal(passo.value.a,u.uid);
}
// Moinho: dois sentidos, escolha sincronizada e cópia isolada do Mestre.
{
  const a=load(),b=load(),g=partida(a,'nl',{eu:0}),h=partida(b,'nl',{eu:1});
  const c=preparar(a,g,'a_nl_8'),d=preparar(b,h,'a_nl_8');g.mare=h.mare=3;const p=g.jog[0];
  assert.equal(a.AR.resumo(),b.AR.resumo());const ops=a.AR.ativacoes(p);assert.equal(ops.length,2);
  const k=ops.find(o=>o.k.endsWith('baixar')).k,antes=a.AR.resumo();
  a.AR.simular(0,s=>{assert.ok(a.AR.acaoNacao(s.jog[0],k));assert.equal(s.mare,2);});
  assert.equal(a.AR.resumo(),antes);assert.equal(c.manualRodada,g.rodada);
  a.AR.rede={enviar:m=>assert.equal(b.AR.receber(m),'ok')};assert.ok(a.AR.acaoNacao(p,k));assert.equal(g.mare,2);assert.equal(h.mare,2);assert.equal(d.manualRodada,0);
  assert.equal(a.AR.resumo(),b.AR.resumo());
}
// Bahamas: zero ou gasto explícito, validação da quantidade, tática na Pilha.
{
  const g=partida(x,'bs'),[p,r]=g.jog;p.moedas=3;
  assert.ok(AR.jogar(p,carta(AR,p,'a_bs_anne'),null,null,{recurso:0}));assert.equal(p.moedas,3);vez(g,p);
  p.capital=10;let c=carta(AR,p,'a_bs_amaldicoado');assert.equal(AR.jogar(p,c,null,null,{recurso:3}),false);assert.ok(p.mao.includes(c));
  assert.ok(AR.jogar(p,c,null,null,{recurso:2}));assert.equal(p.moedas,1);assert.equal(p.capital,14);vez(g,p);
  const u=AR.invocar(r,'a_br_sambista');c=carta(AR,p,'a_bs_canhoes');assert.ok(AR.jogar(p,c,u,null,{recurso:0}));resolver(AR,g);assert.equal(p.moedas,1);
  vez(g,p);p.inf=10;const v=AR.invocar(r,'a_br_capoeirista');c=carta(AR,p,'a_bs_canhoes');assert.ok(AR.jogar(p,c,v,null,{recurso:1}));assert.equal(p.moedas,1);resolver(AR,g);assert.equal(p.moedas,0);
  vez(g,p);p.moedas=5;const n=AR.invocar(r,'a_br_sambista');c=carta(AR,p,'a_bs_navio');assert.deepEqual(AR.opcoesRecurso(p,c.d,n),[0,1,2,3,4,5]);
}
{
  const a=load(),b=load(),g=partida(a,'bs',{eu:0}),h=partida(b,'bs',{eu:1});
  const preparar=(ctx,s)=>{const [p,r]=s.jog;p.moedas=2;const u=ctx.AR.invocar(r,'a_br_sambista');return {p,u,c:carta(ctx.AR,p,'a_bs_canhoes')};};
  const f=preparar(a,g);preparar(b,h);
  a.AR.rede={enviar:m=>assert.equal(b.AR.receber(m),'ok')};b.AR.rede={enviar:m=>assert.equal(a.AR.receber(m),'ok')};
  assert.ok(a.AR.jogar(f.p,f.c,f.u,null,{recurso:1}));assert.equal(g.pilha[0].recurso,1);assert.equal(h.pilha[0].recurso,1);
  assert.equal(f.p.moedas,2);assert.ok(b.AR.passar(h.jog[1]));assert.equal(f.p.moedas,1);assert.equal(h.jog[0].moedas,1);
  assert.equal(a.AR.resumo(),b.AR.resumo());
}
{
  const g=partida(x,'bs'),[p,r]=g.jog;p.moedas=2;r.reserva=2;
  const u=AR.invocar(r,'a_br_sambista'),c=carta(AR,p,'a_bs_canhoes');
  assert.ok(AR.jogar(p,c,u,null,{recurso:1}));assert.ok(AR.anular(r));resolver(AR,g);
  assert.equal(p.moedas,2,'anular impede o gasto opcional');assert.ok(r.campo.includes(u));
}
// Austrália: lapidar é uma escolha que pode preservar uma reanimação futura.
{
  const g=partida(x,'au'),[p,r]=g.jog;p.auVeios=['a_au_canguru','a_au_aguia'];
  const u=AR.invocar(p,'a_au_vombate');assert.ok(AR.usarPoder(p,u,{recurso:0}));resolver(AR,g);assert.equal(p.auVeios.length,2);
  g.rodada++;vez(g,p);assert.ok(AR.usarPoder(p,u,{recurso:1}));resolver(AR,g);assert.deepEqual(p.auVeios,['a_au_aguia']);assert.equal(u.permAtk,2);
  vez(g,p);const inim=AR.invocar(r,'a_br_sambista');const c=carta(AR,p,'a_au_clarao');assert.ok(AR.jogar(p,c,inim,null,{recurso:0}));resolver(AR,g);assert.equal(p.auVeios.length,1);
}
// Todas as fontes reais: dados, preparação e opções públicas sem pagamento.
let fontes=0;
for(const d of Object.values(C).filter(d=>d.manual)){
  const id=Object.keys(x.D).find(id=>x.D[id].nacao===d.nacao),g=partida(x,id),p=g.jog[0];
  const c=fonte(x,g,d.id);c.manualRodada=g.rodada;
  assert.ok(AR.ativacoesPreparadas(p).includes(c));assert.ok(d.texto.includes('núcleo'));
  g.rodada++;assert.ok(!AR.ativacoesPreparadas(p).includes(c));fontes++;
}
console.log(fontes+' fontes manuais revisadas; preparação, prioridade, alvo, limite, gasto, IA, simulação e rede: OK.');
