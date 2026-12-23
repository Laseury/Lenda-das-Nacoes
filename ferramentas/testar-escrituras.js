/* Regressão da Coreia: composição manual, receitas, retorno seletivo e rede. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',arquivos.map(ler).join('\n')+'\nreturn {AR,H:Horizontes,C:AR_CARTAS,IA:AR_IA};')(m=>{throw Error(m)},{...console,warn:()=>{}});
const {AR,H,C,IA}=load();
function inicio(a=AR,online=null){
  const g=a.iniciar('kr','br',{ia:[false,false],semente:13,online});
  a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);
  g.rodada=5;g.vez=g.estandarte=0;g.fase='acao';g.mundo=null;g.atacou=false;
  for(const p of g.jog){p.campo=[];p.mao=[];p.inf=p.maxInf=10;p.reserva=0;}
  return g;
}
function resolve(a,g){assert.ok(g.pilha.length);assert.ok(a.passar(g.jog[g.vez]));assert.equal(g.pilha.length,0);}
const preparar=(h,p,seq)=>{for(const s of seq)h.escrita(p,s);return p.escrituras.at(-1);};
const mao=(a,p,id)=>{a.paraMao(p,id);return p.mao.at(-1);};
const vez=(g,p)=>{g.vez=p.i;g.fase='acao';};

// FFF por cartas jogadas: não causa dano automaticamente; ativação explícita gasta o custo e usa a Pilha.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(q,'a_br_sambista');AR.buff(u,0,5,false);
  const vida=AR.vida(u);
  for(let i=0;i<3;i++){vez(g,p);assert.ok(AR.jogar(p,mao(AR,p,'a_kr_0')));}
  const c=p.escrituras[0];assert.equal(c.id,'a_kr_14');assert.equal(c.seq,'FFF');
  assert.equal(p.tracos,'');assert.equal(p.escrituras.length,1);assert.ok(!p.mao.includes(c));assert.equal(AR.vida(u),vida);
  vez(g,p);const inf=p.inf;assert.ok(AR.jogar(p,c));assert.equal(p.inf,inf-2);
  assert.equal(AR.vida(u),vida);assert.equal(p.escrituras.length,0);resolve(AR,g);assert.equal(AR.vida(u),vida-5);
  vez(g,p);assert.equal(AR.jogar(p,c),false,'Não pode gastar a mesma escritura duas vezes.');
}
// Mão cheia: a composição fica armazenada fora dela; uma sequência inexata não prepara magia.
{
  const g=inicio(),p=g.jog[0];
  for(let i=0;i<16;i++)AR.paraMao(p,'a_kr_0');const n=p.mao.length;
  const c=preparar(H,p,'FFF');assert.equal(c.id,'a_kr_14');assert.equal(p.mao.length,n);assert.equal(p.escrituras.length,1);
  preparar(H,p,'FFA');assert.equal(p.escrituras.length,1);assert.equal(p.tracos,'FFA');
  assert.equal(p.obras.size,1);assert.equal(p.mao.length,n);
}
// Pincel permite escolher cada casa vazia, mas nunca sobrescrever uma letra.
{
  const g=inicio(),p=g.jog[0];
  assert.ok(AR.acaoNacao(p,'casa-2'));assert.ok(AR.acaoNacao(p,'A'));assert.ok(AR.usarPoder(p));resolve(AR,g);
  assert.equal(p.tracos,'--A');assert.deepEqual(H.livres(p),[0,1]);vez(g,p);
  assert.equal(AR.acaoNacao(p,'casa-2'),false);
  H.escrita(p,'F');H.escrita(p,'F');assert.equal(p.tracos,'FFA');assert.equal(p.escrituras.length,0);
  assert.equal(p.obras?.size||0,0);g.rodada++;vez(g,p);assert.equal(AR.podePoder(p),false);
  const c=mao(AR,p,'a_kr_28'),inf=p.inf;
  assert.equal(AR.jogar(p,c),false);assert.equal(p.inf,inf);
  assert.ok(AR.opcoesRecurso(p,c.d).includes(13)); // terceira casa -> F
  assert.ok(AR.jogar(p,c,null,null,{recurso:13}));assert.equal(p.tracos,'FFA');assert.equal(p.inf,inf-1);
  resolve(AR,g);assert.equal(p.tracos,'');assert.equal(p.escrituras[0].id,'a_kr_14');
  assert.equal(p.escrituras[0].seq,'FFF');assert.equal(p.obras.size,1);
}
// Todas as 216 sequências: somente as doze receitas legítimas preparam magias.
{
  const g=inicio(),p=g.jog[0],alf=Object.keys(H.elementos);
  for(const a of alf)for(const b of alf)for(const c of alf){
    p.tracos='';p.escrituras=[];const seq=a+b+c;
    for(const l of seq)H.escrita(p,l);
    assert.equal(p.escrituras.length,Number(H.receitas.includes(seq)),seq);
    if(!H.receitas.includes(seq))assert.equal(p.tracos,seq);
  }
}
// O Pincel e a Retificação transmitem a casa, tinta e escolha pela rede.
{
  const x=load(),y=load(),a=inicio(x.AR,{eu:0}),b=inicio(y.AR,{eu:1}),p=a.jog[0],q=b.jog[0];
  x.AR.rede={enviar:m=>assert.equal(y.AR.receber(JSON.parse(JSON.stringify(m))),'ok')};
  y.AR.rede={enviar:m=>assert.equal(x.AR.receber(JSON.parse(JSON.stringify(m))),'ok')};
  assert.ok(x.AR.acaoNacao(p,'casa-2'));assert.ok(x.AR.acaoNacao(p,'A'));assert.ok(x.AR.usarPoder(p));
  assert.ok(y.AR.passar(b.jog[1]));assert.equal(p.tracos,'--A');assert.equal(q.tracos,'--A');
  vez(a,p);vez(b,q);
  for(const [h,v] of [[x.H,p],[y.H,q]]){h.escrita(v,'F');h.escrita(v,'F');}
  const c=mao(x.AR,p,'a_kr_28');mao(y.AR,q,'a_kr_28');
  assert.ok(x.AR.jogar(p,c,null,null,{recurso:13}));assert.ok(y.AR.passar(b.jog[1]));
  assert.equal(p.escrituras[0].seq,'FFF');assert.equal(q.escrituras[0].seq,'FFF');assert.equal(x.AR.resumo(),y.AR.resumo());
}
// Todas as receitas têm ids diferentes, custo e arte válidos; efeitos não são executados ao preparar.
{
  const g=inicio(),[p,q]=g.jog;assert.equal(H.receitas.length,12);assert.equal(new Set(H.cartasReceita).size,12);
  p.capital=10;const u=AR.invocar(p,'a_kr_0'),b=AR.invocar(q,'a_br_sambista');const antes=[p.capital,AR.atk(u),AR.vida(b)];
  for(let i=0;i<H.receitas.length;i++){const c=preparar(H,p,H.receitas[i]);assert.equal(c.id,H.cartasReceita[i]);assert.ok(C[c.id].escritura&&C[c.id].custo>=0);assert.ok(fs.existsSync(path.join(__dirname,'..','arte',C[c.id].arte+'.jpg')));}
  assert.deepEqual([p.capital,AR.atk(u),AR.vida(b)],antes);assert.equal(p.escrituras.length,12);assert.equal(p.obras.size,12);
  assert.equal(p.lider.nivel,2);const imugi=AR.invocar(p,'a_kr_5');imugi.d.grito(imugi);assert.equal(imugi.id,'a_kr_21');assert.equal(AR.atk(imugi),10);
  const aurora=p.escrituras.find(c=>c.id===H.cartasReceita[11]);vez(g,p);assert.ok(AR.jogar(p,aurora));resolve(AR,g);assert.equal(AR.atk(u),antes[1]+1);assert.equal(p.capital,12);
}
// Espelho: escolha uma unidade que não seja a última; valide antes de pagar e reative o Grito de Guerra.
{
  const g=inicio(),[p,q]=g.jog;p.mortos.push('a_kr_2','a_kr_7');const c=mao(AR,p,'a_kr_13'),inf=p.inf,deck=p.deck.length;
  assert.equal(AR.quantidadeReviver(p,c),1);assert.equal(AR.jogar(p,c),false);
  assert.equal(AR.jogar(p,c,null,null,{reviver:['a_kr_1']}),false);assert.equal(p.inf,inf);assert.ok(p.mao.includes(c));
  assert.ok(AR.jogar(p,c,null,null,{reviver:['a_kr_2']}));assert.equal(p.campo.length,0);resolve(AR,g);
  const u=p.campo[0];assert.equal(u.id,'a_kr_2');assert.equal(AR.vida(u),2);assert.equal(p.deck.length,deck-1);assert.deepEqual(p.mortos,['a_kr_7']);
}
// Lótus: a Fênix revive escolhida e seu Grito de Guerra causa dano de área novamente.
{
  const g=inicio(),[p,q]=g.jog,u=AR.invocar(q,'a_br_sambista');AR.buff(u,0,3,false);const vida=AR.vida(u);
  p.mortos.push('a_kr_7','a_kr_1');const c=preparar(H,p,'LFA');assert.equal(c.id,'a_kr_19');assert.equal(p.campo.length,0);assert.equal(AR.vida(u),vida);
  vez(g,p);assert.ok(AR.jogar(p,c,null,null,{reviver:['a_kr_7']}));resolve(AR,g);
  assert.equal(p.campo[0].id,'a_kr_7');assert.equal(AR.vida(p.campo[0]),2);assert.equal(AR.vida(u),vida-2);assert.deepEqual(p.mortos,['a_kr_1']);
}
// Campo cheio ou cemitério vazio não deixa pagar Espelho/Lótus à toa.
{
  const g=inicio(),p=g.jog[0],c=mao(AR,p,'a_kr_13');assert.ok(!AR.podeJogar(p,c));
  p.mortos.push('a_kr_2');for(let i=0;i<AR.CAMPO_MAX;i++)AR.invocar(p,'a_kr_0');assert.ok(!AR.podeJogar(p,c));
  const saldo=p.inf;assert.ok(!AR.jogar(p,c,null,null,{reviver:['a_kr_2']}));assert.equal(p.inf,saldo);
}
// Decreto pode repetir dois Lótus e respeita a multiplicidade dos alvos escolhidos.
{
  const g=inicio(),p=g.jog[0];preparar(H,p,'LFA');preparar(H,p,'LFA');const c=mao(AR,p,'a_kr_20');
  p.mortos.push('a_kr_2','a_kr_1');assert.equal(AR.quantidadeReviver(p,c),2);
  assert.ok(!AR.jogar(p,c,null,null,{reviver:['a_kr_2','a_kr_2']}));
  assert.ok(AR.jogar(p,c,null,null,{reviver:['a_kr_2','a_kr_1']}));resolve(AR,g);
  assert.deepEqual(p.campo.map(u=>u.id),['a_kr_2','a_kr_1']);assert.equal(p.mortos.length,0);
}
// Dois motores online: escolha de escritura e alvo do cemitério chegam por UID/ID, sem dessincronização.
{
  const x=load(),y=load(),a=inicio(x.AR,{eu:0}),b=inicio(y.AR,{eu:1}),p=a.jog[0],q=b.jog[0];
  for(const v of [p,q])v.mortos.push('a_kr_2','a_kr_1');
  const c=preparar(x.H,p,'LFA');preparar(y.H,q,'LFA');assert.equal(x.AR.resumo(),y.AR.resumo());
  x.AR.rede={enviar:m=>assert.equal(y.AR.receber(JSON.parse(JSON.stringify(m))),'ok')};y.AR.rede={enviar:m=>assert.equal(x.AR.receber(JSON.parse(JSON.stringify(m))),'ok')};
  assert.ok(x.AR.jogar(p,c,null,null,{reviver:['a_kr_2']}));assert.ok(y.AR.passar(b.jog[1]));
  assert.equal(x.AR.resumo(),y.AR.resumo());assert.equal(p.campo[0].id,'a_kr_2');assert.equal(q.campo[0].id,'a_kr_2');
}
// IA não trava à espera de uma escolha humana quando usa ressurreição preparada.
{
  const g=inicio(),[p,q]=g.jog;p.ia=true;q.ia=true;p.mortos.push('a_kr_2');const c=preparar(H,p,'LFA');
  assert.ok(AR.jogar(p,c));resolve(AR,g);assert.equal(p.campo[0].id,'a_kr_2');assert.equal(g.pendente,null);
}
// Teste leve dos controladores da interface (sem depender de navegador ou do tabuleiro inteiro).
{
  const dialog=()=>({innerHTML:'',open:false,onclick:null,showModal(){this.open=true;},close(){this.open=false;}});
  const nac=dialog(),cem=dialog(),doc={querySelector:s=>s==='#ar-nacao'?nac:s==='#ar-cemiterio'?cem:null};
  const tela=ler('js/arena/mesa.js')
    .replace("if (typeof document !== 'undefined') { recordar(); montarMenu(); ligar(); }",'')
    .replace('return { abrir, render, _proximo: () => proximo() };','render=()=>{};proximo=()=>{};fecharLeitura=()=>{};return {painelNacao,abrirNacao,clicarMao};');
  const gerar=new Function('avisarErro','document','matchMedia','arInstalarArraste','arEfeitos','arAmbiente',arquivos.map(ler).join('\n')+'\n'+tela+'\nreturn {AR,H:Horizontes,M:AR_MESA};');
  const v=gerar(m=>{throw Error(m)},doc,()=>({matches:false,addEventListener(){}}),()=>()=>{},()=>({}),()=>({}));
  const g=inicio(v.AR),[p,q]=g.jog;p.mortos.push('a_kr_2','a_kr_7');
  const c=preparar(v.H,p,'LFA');assert.match(v.M.painelNacao(),/1 pronta/);
  v.M.abrirNacao();assert.ok(nac.open);assert.match(nac.innerHTML,/Lótus do Retorno/);assert.match(nac.innerHTML,/Ativar/);
  nac.onclick({target:{closest:()=>({value:'escritura-'+c.uid})}});
  assert.ok(!nac.open&&cem.open);assert.match(cem.innerHTML,/Erudito de Jade/);assert.match(cem.innerHTML,/Fênix Escarlate/);
  cem.onclick({target:{closest:()=>({dataset:{reviver:'cancelar'}})},stopPropagation(){}});assert.ok(!cem.open);assert.equal(p.escrituras.length,1);assert.equal(p.inf,10);
  v.M.abrirNacao();nac.onclick({target:{closest:()=>({value:'escritura-'+c.uid})}});
  cem.onclick({target:{closest:()=>({dataset:{reviver:'a_kr_2'}})},stopPropagation(){}});
  assert.ok(!cem.open);assert.equal(p.escrituras.length,0);assert.equal(p.inf,8);resolve(v.AR,g);assert.equal(p.campo[0].id,'a_kr_2');
}
console.log('Coreia: FFF manual, mão cheia, 12 receitas, Espelho, Lótus, Gritos de Guerra, Decreto, IA, rede e controladores da interface OK.');
