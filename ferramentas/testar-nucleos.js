/* Regressão dos núcleos: todos os decks, estado público, ações do painel e espelhos. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const dialog=()=>({innerHTML:'',open:false,onclick:null,showModal(){this.open=true;},close(){this.open=false;}});
const nac=dialog(),gasto=dialog(),doc={querySelector:s=>s==='#ar-nacao'?nac:s==='#ar-cemiterio'?gasto:null};
const tela=ler('js/arena/mesa.js')
  .replace("if (typeof document !== 'undefined') { recordar(); montarMenu(); ligar(); }",'')
  .replace('return { abrir, render, _proximo: () => proximo() };','render=()=>{};proximo=()=>{};fecharLeitura=()=>{};return {painelNacao,abrirNacao,atualizarNacao,confirmarRecurso};');
const {AR,N,D,C,M,H}=new Function('avisarErro','document','matchMedia','arInstalarArraste','arEfeitos','arAmbiente',arquivos.map(ler).join('\n')+'\n'+tela+'\nreturn {AR,N:AR_NUCLEOS,D:AR_DECKS,C:AR_CARTAS,M:AR_MESA,H:Horizontes};')(m=>{throw Error(m)},doc,()=>({matches:false,addEventListener(){}}),()=>()=>{},()=>({}),()=>({}));
function inicio(a,b){
  nac.close();
  const g=AR.iniciar(a,b,{ia:[false,false],semente:41});
  for(const p of g.jog){AR.manterMao(p);}
  g.rodada=5;g.vez=g.estandarte=0;g.fase='acao';g.mundo=null;g.atacou=false;
  for(const p of g.jog){p.mao=[];p.inf=p.maxInf=10;p.reserva=0;}
  return g;
}
assert.deepEqual(Object.keys(N.catalogo).sort(),Object.keys(D).sort());
for(const id of Object.keys(D)){
  const g=inicio(id,id);
  for(const p of g.jog){
    // Populate each field, so the unit-specific metrics also run.
    const u=Object.values(C).find(c=>c.nacao===p.nacao&&c.tipo==='unidade'&&!c.ficha&&!c.climax);
    if(u&&p.campo.length<AR.CAMPO_MAX)AR.invocar(p,u.id);
  }
  const antes=AR.resumo();
  for(const p of g.jog){
    const n=N.dados(p,g);
    assert.ok(n.titulo&&n.metricas.length>=2,id);
    assert.ok(fs.existsSync(path.join(__dirname,'..','arte',n.arte+'.jpg')),id);
    for(const m of n.metricas)assert.ok(m.valor!==undefined&&m.valor!==null&&!String(m.valor).includes('NaN'),id+': '+m.rotulo);
    assert.match(M.painelNacao(p),new RegExp('data-nucleo="'+p.i+'"'));
    M.abrirNacao(p.i);
    assert.ok(nac.open&&nac.innerHTML.includes(n.titulo),id);
    assert.ok(!nac.innerHTML.includes('undefined'),id+': texto indefinido');
    if(p.i===1){assert.ok(!nac.innerHTML.includes('value="abrir-poder"'),id);assert.ok(!nac.innerHTML.includes('value="quitar"')&&!nac.innerHTML.includes('value="abrir-oferenda"'),id);}
    nac.close();
  }
  assert.equal(AR.resumo(),antes,id+': consultar painel alterou estado');
}
{
  const g=inicio('mx','kr'),[p,q]=g.jog;
  H.divida(p,4);M.abrirNacao();assert.match(nac.innerHTML,/4\/9/);
  H.divida(p,1);M.atualizarNacao();assert.match(nac.innerHTML,/5\/9/);
  nac.onclick({target:{closest:()=>({value:'quitar',dataset:{}})}});
  assert.equal(p.divida,4);assert.equal(p.inf,9);assert.ok(!nac.open);
  M.abrirNacao(1);assert.ok(!nac.innerHTML.includes('value="F"'));
}
{
  const g=inicio('br','nl'),[p]=g.jog;g.mare=3;M.abrirNacao(1);
  assert.match(nac.innerHTML,/value="drenar"/);
  nac.onclick({target:{closest:()=>({value:'drenar',dataset:{}})}});
  assert.equal(g.mare,2);assert.equal(p.inf,8);
}
{
  const g=inicio('kr','kr'),[p,q]=g.jog;
  for(const s of 'FFF')H.escrita(p,s);
  for(const s of 'LFA')H.escrita(q,s);
  M.abrirNacao(0);assert.match(nac.innerHTML,/value="compor-escritura"/);assert.ok(!nac.innerHTML.includes('value="escritura-'));
  nac.onclick({target:{closest:()=>({value:'compor-escritura',dataset:{}})}});
  M.abrirNacao(0);assert.match(nac.innerHTML,/value="escritura-/);
  M.abrirNacao(1);assert.ok(!nac.innerHTML.includes('value="escritura-'));assert.match(nac.innerHTML,/Lótus do Retorno/);
}
for(const id of ['ng','id']){
  const g=inicio(id,'br'),[p]=g.jog,u=AR.invocar(p,'a_'+id+'_0');
  const k=id==='ng'?'solar':'comercio';
  M.abrirNacao(0);
  assert.ok(nac.innerHTML.includes('ar-dominio-grid'));
  assert.ok(nac.innerHTML.includes('value="dom-escolher-'+k+'"'));
  nac.onclick({target:{closest:()=>({value:'dom-escolher-'+k,dataset:{}})}});
  assert.equal(p.dominioEscolhido,k);
  assert.ok(nac.innerHTML.includes('value="dom-atribuir-'+k+'"'));
  nac.onclick({target:{closest:()=>({value:'dom-atribuir-'+k,dataset:{alvo:String(u.uid)}})}});
  assert.equal(p.vinculos[k].uid,u.uid);assert.equal(g.vez,1);
  M.abrirNacao(1);assert.ok(!nac.innerHTML.includes('value="dom-atribuir-'));
}
{
  const g=inicio('au','au'),[p,q]=g.jog;
  for(const x of [p,q]){x.auVeios=['a_au_cucaburra','a_au_vombate'];x.saga.leis.add('au_leito');x.auLeitoPronto=g.rodada;}
  assert.match(M.painelNacao(p),/reanimacao|reanimação/);
  M.abrirNacao(0);assert.match(nac.innerHTML,/value="opala-leito"[^>]*>Reanimar/);assert.ok(!/value="opala-leito"[^>]*disabled/.test(nac.innerHTML));
  M.abrirNacao(1);assert.ok(!nac.innerHTML.includes('value="opala-leito"'));
  M.abrirNacao(0);nac.onclick({target:{closest:()=>({value:'opala-leito',dataset:{}})}});
  assert.equal(p.auVeios.length,1);assert.equal(p.campo[0].id,'a_au_cucaburra');assert.equal(g.vez,0);
  M.abrirNacao(0);assert.match(nac.innerHTML,/value="opala-leito"[^>]*disabled/);
}
{
  const g=inicio('ru','ru'),[p,r]=g.jog;
  const u=AR.invocar(r,'a_ru_campones'),c=AR.invocar(p,'a_ru_baba2');c.manualRodada=g.rodada;
  assert.match(M.painelNacao(p),/poder\(es\) preparado/);
  M.abrirNacao(0);const k='manual-'+c.uid+'-usar';
  assert.ok(nac.innerHTML.includes('value="'+k+'"'));assert.ok(nac.innerHTML.includes(u.d.nome));
  M.abrirNacao(1);assert.ok(!nac.innerHTML.includes('value="manual-'));
  M.abrirNacao(0);nac.onclick({target:{closest:()=>({value:k,dataset:{alvo:String(u.uid)}})}});
  assert.equal(u.gelo,2);assert.equal(c.manualRodada,0);assert.equal(g.vez,0);
}
{
  const g=inicio('bs','br'),[p,r]=g.jog;p.moedas=4;
  const u=AR.invocar(r,'a_br_sambista');let escolhido=null;
  M.confirmarRecurso(C.a_bs_navio,u,n=>{escolhido=n;});
  assert.ok(gasto.open);assert.match(gasto.innerHTML,/data-gasto="0"/);assert.match(gasto.innerHTML,/data-gasto="4"/);
  assert.ok(!gasto.innerHTML.includes('data-gasto="5"'));assert.equal(p.moedas,4);
  gasto.onclick({target:{closest:()=>({dataset:{gasto:'2'}})}});
  assert.equal(escolhido,2);assert.equal(p.moedas,4);assert.ok(!gasto.open);
  M.confirmarRecurso(C.a_bs_navio,u,n=>{escolhido=n;});
  gasto.onclick({target:{closest:()=>({dataset:{gasto:'cancelar'}})}});
  assert.equal(escolhido,2);
}
console.log(Object.keys(D).length+' núcleos: métricas, artes, privacidade, espelhos, atualização, poderes preparados e escolha de gasto OK.');
