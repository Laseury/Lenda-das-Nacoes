/* Regressão do poder de Barba Negra e sincronização da moeda. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',arquivos.map(ler).join('\n')+'\nreturn AR;')(m=>{throw Error(m)},{...console,warn:()=>{}});
const AR=load();
function inicio(a=AR,online=null){
  const g=a.iniciar('bs','br',{ia:online?[false,false]:[true,true],semente:19,online});
  if(g.pendente){a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);}
  g.rodada=3;g.vez=g.estandarte=0;g.fase='acao';g.mundo=null;g.atacou=false;g.passes=0;
  for(const p of g.jog){p.campo=[];p.inf=p.maxInf=3;}
  return g;
}
function resolve(a,g){assert.ok(g.pilha.length);assert.ok(a.passar(g.jog[g.vez]));assert.equal(g.pilha.length,0);}
// Reproduz a situação relatada: o Recruta já tem Saquear, mas agora permanece um alvo válido.
{
  const g=inicio(),[p,r]=g.jog,u=AR.invocar(p,'a_bs_recruta'),b=AR.invocar(r,'a_br_sambista');
  assert.ok(AR.temKw(u,'saquear'));assert.equal(AR.poderAtual(p).nome,'Moedas de Ouro');
  assert.ok(AR.podePoder(p));assert.ok(AR.alvos(p,AR.poderAtual(p).alvo).includes(u));
  assert.equal(AR.usarPoder(p,b),false,'Não pode escolher um inimigo.');
  assert.ok(AR.usarPoder(p,u));assert.equal(p.inf,3,"O poder inicial de Barba Negra custa 0.");assert.equal(p.moedas,0,'Só recebe ao resolver.');
  resolve(AR,g);assert.equal(p.moedas,1);assert.equal(p.saques,0);assert.equal(p.lider.prog,0);
  g.vez=0;assert.equal(AR.podePoder(p),false,'Limite de uma vez por rodada.');
}
// Sem unidade no campo e também com um alvo que não tinha Saquear.
{
  const g=inicio(),p=g.jog[0];assert.ok(AR.podePoder(p));assert.ok(AR.usarPoder(p,null));resolve(AR,g);
  assert.equal(p.moedas,1);g.rodada++;g.vez=0;
  const u=AR.invocar(p,'a_bs_bucaneiro');assert.ok(!AR.temKw(u,'saquear'));
  assert.ok(AR.usarPoder(p,u));resolve(AR,g);assert.equal(p.moedas,2);assert.ok(AR.temKw(u,'saquear'));
  assert.equal(p.saques,0);
}
// Se a unidade escolhida sair antes da resolução, só o efeito adicional é perdido.
{
  const g=inicio(),p=g.jog[0],u=AR.invocar(p,'a_bs_recruta');
  assert.ok(AR.usarPoder(p,u));AR.retirar(u);resolve(AR,g);assert.equal(p.moedas,1);assert.ok(!AR.noCampo(u));
}
// Poder ascendido mantém o bônus de ataque e não custa Influência.
{
  const g=inicio(),p=g.jog[0],u=AR.invocar(p,'a_bs_recruta');p.lider.nivel=2;p.inf=0;
  const atk=AR.atk(u);assert.ok(AR.podePoder(p));assert.ok(AR.usarPoder(p,u));resolve(AR,g);
  assert.equal(p.moedas,1);assert.equal(AR.atk(u),atk+1);assert.equal(p.inf,0);assert.equal(p.saques,0);
  g.rodada++;g.vez=0;assert.ok(AR.usarPoder(p,null));resolve(AR,g);assert.equal(p.moedas,2);
}
// Outros líderes com alvo obrigatório continuam exigindo unidade válida.
{
  const g=inicio(),p=g.jog[1];g.vez=1;
  assert.equal(AR.podePoder(p),false);assert.equal(AR.usarPoder(p,null),false);
  const u=AR.invocar(p,'a_br_sambista');assert.ok(AR.podePoder(p));assert.equal(AR.usarPoder(p,null),false);assert.ok(AR.usarPoder(p,u));
}
// Ação transmitida por UID e ação sem alvo, em motores independentes.
{
  const x=load(),y=load(),a=inicio(x,{eu:0}),b=inicio(y,{eu:1});
  const u=x.invocar(a.jog[0],'a_bs_bucaneiro'),v=y.invocar(b.jog[0],'a_bs_bucaneiro');
  assert.equal(u.uid,v.uid);assert.equal(x.resumo(),y.resumo());
  x.rede={enviar:m=>assert.equal(y.receber(JSON.parse(JSON.stringify(m))),'ok')};
  y.rede={enviar:m=>assert.equal(x.receber(JSON.parse(JSON.stringify(m))),'ok')};
  assert.ok(x.usarPoder(a.jog[0],u));assert.ok(y.passar(b.jog[1]));
  assert.equal(x.resumo(),y.resumo());assert.ok(x.temKw(u,'saquear'));assert.ok(y.temKw(v,'saquear'));assert.equal(a.jog[0].moedas,1);
  for(const g of [a,b]){g.rodada++;g.vez=0;}
  assert.ok(x.usarPoder(a.jog[0],null));assert.ok(y.passar(b.jog[1]));assert.equal(x.resumo(),y.resumo());assert.equal(a.jog[0].moedas,2);
}
console.log('Barba Negra: Recruta já com Saquear, alvo opcional, campo vazio, alvo removido, ascensão e sincronização — OK.');
