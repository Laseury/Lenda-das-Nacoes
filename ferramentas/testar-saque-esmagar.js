/* Regressão: Saquear com dano excedente de Esmagar, listas e rede. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',arquivos.map(ler).join('\n')+'\nreturn {AR,D:AR_DECKS,C:AR_CARTAS,E:AR_EDITOR};')(m=>{throw Error(m)},{...console,warn:()=>{}});
const {AR,D,C,E}=load();
function inicio(a=AR,online=null){
  const g=a.iniciar('bs','br',{ia:online?[false,false]:[true,true],semente:75,online});
  if(g.pendente){a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);}
  g.rodada=5;g.vez=g.estandarte=0;g.fase='acao';g.mundo=null;g.atacou=false;
  for(const p of g.jog){p.campo=[];p.inf=p.maxInf=10;}
  return g;
}
function ataque(a,g,u,b=null,nevoa=false){
  assert.ok(a.atacar(g.jog[0],[u]));
  if(g.fase==='bloqueio')assert.ok(a.bloquear(g.jog[1],b?{[u.uid]:b}:{}));
  if(nevoa)g.combate.nevoa=g.jog[1].i;
  for(let k=0;k<10&&g.combate;k++)assert.ok(a.passar(g.jog[g.vez]));
  assert.ok(!g.combate);
}
// As duas criaturas agora estão no deck padrão, com ilustrações e as duas palavras-chave.
assert.equal(D.bs.cartas.reduce((n,[,q])=>n+q,0),40);
assert.ok(E.validar('bs',D.bs.cartas).ok);
for(const id of ['a_bs_sup_7','a_bs_sup_8']){
  assert.equal(new Map(D.bs.cartas).get(id),2);
  assert.ok(C[id].kw.includes('esmagar')&&C[id].kw.includes('saquear'));
  assert.ok(fs.existsSync(path.join(__dirname,'..','arte',C[id].arte+'.jpg')));
}
// Esmagar causa dano positivo à Capital apesar do bloqueador; gera moeda e ascensão.
for(const id of ['a_bs_sup_7','a_bs_sup_8']){
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(p,id),b=AR.invocar(q,'a_br_sambista');
  const antes=q.capital,excedente=AR.atk(u)-AR.vida(b);
  assert.ok(excedente>0);ataque(AR,g,u,b);
  assert.equal(antes-q.capital,excedente);assert.equal(p.moedas,1);
  assert.equal(p.saques,1);assert.equal(p.lider.prog,1);
}
// Se o bloqueador absorve exatamente o ataque, não há dano excedente nem saque.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(p,'a_bs_sup_7'),b=AR.invocar(q,'a_br_sambista');
  AR.buff(b,0,AR.atk(u)-AR.vida(b));const antes=q.capital;
  ataque(AR,g,u,b);assert.equal(q.capital,antes);assert.equal(p.moedas,0);assert.equal(p.saques,0);
}
// Proteção da Capital impede o Saquear, mesmo que exista excedente teórico.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(p,'a_bs_sup_8'),b=AR.invocar(q,'a_br_sambista');
  const antes=q.capital;ataque(AR,g,u,b,true);
  assert.equal(q.capital,antes);assert.equal(p.moedas,0);assert.equal(p.saques,0);
}
// Saquear sem Esmagar não gera moeda ao matar um bloqueador.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(p,'a_bs_recruta'),b=AR.invocar(q,'a_br_sambista');
  AR.buff(u,5,0);const antes=q.capital;ataque(AR,g,u,b);
  assert.equal(q.capital,antes);assert.equal(p.moedas,0);
}
// Esmagar sem Saquear/Abordagem não gera moedas; conceder Saquear ativa a interação.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(p,'a_bs_canhoneiro'),b=AR.invocar(q,'a_br_sambista');
  AR.darKw(u,'esmagar');ataque(AR,g,u,b);assert.equal(p.moedas,0);
  g.vez=g.estandarte=0;g.atacou=false;
  const b2=AR.invocar(q,'a_br_sambista');
  AR.darKw(u,'saquear');ataque(AR,g,u,b2);assert.equal(p.moedas,1);
}
// Moedas de Ouro pode conceder Saquear a Charles Vane, que já tem Esmagar.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(p,'a_bs_vane'),b=AR.invocar(q,'a_br_sambista');
  assert.ok(AR.usarPoder(p,u));assert.ok(AR.passar(g.jog[g.vez]));
  assert.equal(p.moedas,1);assert.equal(p.saques,0);assert.ok(AR.temKw(u,'saquear'));
  g.vez=0;ataque(AR,g,u,b);assert.equal(p.moedas,2);assert.equal(p.saques,1);
}
// Se a unidade tiver também Abordagem, o limite compartilhado impede duas moedas.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(p,'a_bs_sup_8'),b=AR.invocar(q,'a_br_sambista');
  AR.darKw(u,'abordagem');ataque(AR,g,u,b);
  assert.equal(p.moedas,1);assert.equal(p.saques,1);
  g.vez=g.estandarte=0;g.atacou=false;ataque(AR,g,u);assert.equal(p.moedas,1);
  g.rodada++;g.vez=g.estandarte=0;g.atacou=false;ataque(AR,g,u);assert.equal(p.moedas,2);
}
// Dois motores independentes executam o mesmo dano excedente pela rede.
{
  const x=load().AR,y=load().AR,a=inicio(x,{eu:0}),b=inicio(y,{eu:1});
  const u=x.invocar(a.jog[0],'a_bs_sup_7'),v=y.invocar(b.jog[0],'a_bs_sup_7');
  const r=x.invocar(a.jog[1],'a_br_sambista'),s=y.invocar(b.jog[1],'a_br_sambista');
  assert.equal(u.uid,v.uid);assert.equal(r.uid,s.uid);assert.equal(x.resumo(),y.resumo());
  x.rede={enviar:m=>assert.equal(y.receber(JSON.parse(JSON.stringify(m))),'ok')};
  y.rede={enviar:m=>assert.equal(x.receber(JSON.parse(JSON.stringify(m))),'ok')};
  assert.ok(x.atacar(a.jog[0],[u]));assert.ok(y.bloquear(b.jog[1],{[v.uid]:s}));
  for(let k=0;k<10&&a.combate;k++)assert.ok(a.vez===0?x.passar(a.jog[0]):y.passar(b.jog[1]));
  assert.ok(!a.combate&&!b.combate);assert.equal(x.resumo(),y.resumo());assert.equal(a.jog[0].moedas,1);assert.equal(b.jog[0].moedas,1);
}
console.log('Saquear + Esmagar: dano excedente, bloqueios, proteção, ascensão, limite compartilhado, cartas e rede OK.');
