/* Regressão das lições e das reanimações manuais: node ferramentas/testar-academia.js */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|tutorial))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
function carregar(){
  const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  return new Function('avisarErro','console','localStorage',arquivos.map(ler).join('\n')+'\nreturn {AR,D:AR_DECKS,C:AR_CARTAS,IA:AR_IA,T:AR_TUTORIAL,auPodeReanimar};')(m=>{throw Error(m)},{...console,warn:()=>{}},localStorage);
}
const {AR,D,C,IA,T}=carregar(),ids=Object.keys(D);
assert.deepEqual(Object.keys(T.nacional).sort(),ids.slice().sort());
for(const id of ids){
  const abertura=T.maoInicial(id);assert.equal(abertura.length,4,id+' mão de estudo');
  const t=T.iniciar(id),g=AR.iniciar(id,id==='br'?'mn':'br',{ia:[false,true],semente:818,tutorial:true,maoTreino:abertura});
  assert.deepEqual(g.jog[0].mao.slice(D[id].inicial?.length||0,(D[id].inicial?.length||0)+4).map(c=>c.id),abertura,id+' recebe as cartas de estudo sem criar cartas extras');
  const p=g.jog[0];assert.equal(T.atualizar(t,p,g).feitas,0,id+' não ganha progresso antes de escolher a mão');
  assert.ok(AR.manterMao(p));assert.equal(T.atualizar(t,p,g).feitas,1,id);
  T.observar(t,'ataque',{p:g.jog[1],quantidade:3},0);assert.ok(!t.eventos.has('combate'),id+' não conta a ação do rival');
  assert.ok(t.metas.every(m=>m.titulo&&m.dica&&typeof m.ok==='function'));
}
// Abrir treino não muda a ordem de compra do online, ainda que alguém envie a opção.
{
  const x=carregar(),y=carregar(),op={ia:[false,false],semente:881,online:{eu:0}};
  x.AR.iniciar('jp','br',op);y.AR.iniciar('jp','br',{...op,tutorial:true,maoTreino:T.maoInicial('jp')});
  assert.equal(x.AR.resumo(),y.AR.resumo());assert.deepEqual(x.AR.estado().jog[0].mao.map(c=>c.id),y.AR.estado().jog[0].mao.map(c=>c.id));
}
// Uma lição completa em um duelo de verdade, sem precisar vencer.
{
  const t=T.iniciar('br');AR.ouvinte=(k,d)=>T.observar(t,k,d,0);
  const g=AR.iniciar('br','mn',{ia:[false,true],semente:818}),p=g.jog[0];
  AR.manterMao(p);g.vez=g.estandarte=0;g.rodada=3;p.inf=10;p.mao=[];p.campo=[];
  AR.paraMao(p,'a_br_sambista');assert.ok(AR.jogar(p,p.mao[0]));g.vez=0;
  AR.paraMao(p,'a_br_sambista');assert.ok(AR.jogar(p,p.mao[0]));g.vez=0;
  assert.ok(AR.atacar(p,p.campo.slice(0,2)));const r=T.atualizar(t,p,g);
  assert.equal(r.feitas,r.total);assert.ok(r.completo&&T.concluido('br'));assert.equal(g.vencedor,null);
}
// A formação vietnamita exige a ordem real dos atacantes.
{
  const t=T.iniciar('vn');AR.ouvinte=(k,d)=>T.observar(t,k,d,0);
  const g=AR.iniciar('vn','br',{ia:[true,true],semente:15}),p=g.jog[0];
  g.vez=g.estandarte=0;g.rodada=3;p.campo=[];g.atacou=false;
  const us=['a_vn_0','a_vn_1','a_vn_2'].map(id=>AR.invocar(p,id));
  assert.ok(AR.atacar(p,us));assert.ok(T.atualizar(t,p,g).feitas>=3);assert.ok(t.feitas.has(2),'formação nacional concluída');
}
// Fixtures iguais em ambos os motores, incluindo as fontes preparadas.
function opala(ctx,online){
  const a=ctx.AR,g=a.iniciar('au','br',{ia:[false,false],semente:381,online});
  a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);const p=g.jog[0];
  g.vez=0;g.rodada=5;g.fase='acao';g.pilha=[];p.campo=[];p.saga.leis.add('au_leito');
  p.auVeios=['a_au_cucaburra','a_au_vombate','a_au_canguru'];
  const galeria={id:'a_au_galeria',d:ctx.C.a_au_galeria,dono:0,uid:900};p.continuas.push(galeria);
  p.saga.d.ouvir(p,'rodada',{});galeria.d.ouvir(galeria,p,'rodada',{});
  return {g,p};
}
{
  const x=carregar(),y=carregar(),{g,p}=opala(x,{eu:0}),b=opala(y,{eu:1});
  assert.equal(p.campo.length,0,'início não revive automaticamente');assert.equal(p.auVeios.length,3);
  assert.equal(x.AR.resumo(),y.AR.resumo());
  assert.ok(x.AR.podeReanimarOpala(p,'leito')&&x.AR.podeReanimarOpala(p,'galeria'));
  g.vez=1;assert.equal(x.AR.acaoNacao(p,'opala-leito'),false);g.vez=0;
  g.pilha.push({p:1});assert.equal(x.AR.acaoNacao(p,'opala-leito'),false);g.pilha=[];
  x.AR.rede={enviar:m=>assert.equal(y.AR.receber(m),'ok')};
  assert.ok(x.AR.acaoNacao(p,'opala-galeria'));assert.equal(g.vez,0,'não perde a prioridade');
  assert.equal(p.campo[0].id,'a_au_cucaburra');assert.equal(p.auVeios.length,2);
  assert.equal(x.AR.acaoNacao(p,'opala-galeria'),false,'uma por rodada');
  assert.ok(x.AR.acaoNacao(p,'opala-leito'));assert.equal(p.campo[1].id,'a_au_vombate');assert.equal(p.auVeios.length,1);
  assert.equal(x.AR.resumo(),y.AR.resumo());assert.equal(b.p.auVeios.length,1);
  g.rodada++;assert.equal(x.AR.podeReanimarOpala(p,'leito'),false,'expira sem nova preparação');
}
{
  const x=carregar(),{g,p}=opala(x,null),a=x.AR;
  while(p.campo.length<a.CAMPO_MAX)a.invocar(p,'a_au_cucaburra');
  assert.equal(a.acaoNacao(p,'opala-leito'),false);assert.equal(p.auVeios.length,3,'não gasta com banco cheio');
  a.retirar(p.campo[0],true);p.auVeios=['a_au_vombate'];
  assert.equal(a.acaoNacao(p,'opala-galeria'),false);assert.equal(p.auVeios.length,1,'Galeria exige dois Veios');
  // A IA conhece o novo comando e o usa no instinto quando permitido.
  assert.ok(x.IA.instinto(p));assert.equal(p.auVeios.length,0);assert.equal(g.vez,0);
}
// Todos os decks passam por 3 duelos contra o parceiro de prática; não exigimos
// que a IA vença a lição, porque as metas intencionalmente ensinam escolhas do aprendiz.
let duelos=0,concluidos=0;
for(const id of ids)for(let seed=818;seed<821;seed++){
  const t=T.iniciar(id);AR.ouvinte=(k,d)=>T.observar(t,k,d,0);
  const g=AR.iniciar(id,id==='br'?'mn':'br',{ia:[true,true],semente:seed});const p=g.jog[0];
  let passos=0;T.atualizar(t,p,g);
  while(g.vencedor===null&&++passos<2500){assert.ok(!g.pendente,id+' escolha pendente');const q=g.jog[g.vez];if(!(q.i?T.treinar(t,q,g):IA.instinto(q)))assert.ok(AR.passar(q));T.atualizar(t,p,g);}
  assert.notEqual(g.vencedor,null,id+' travou');duelos++;if(t.completo)concluidos++;
}
console.log('Academia: '+ids.length+' lições, metas reais, progresso local e '+duelos+' duelos sem travar ('+concluidos+' conclusões da IA). Opalas: ativação manual, custos, limites, IA e lockstep OK.');
