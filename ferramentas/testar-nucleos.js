/* Regressão dos núcleos: todos os decks, estado público, ações do painel e espelhos. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const dialog=()=>({innerHTML:'',open:false,onclick:null,showModal(){this.open=true;},close(){this.open=false;}});
const nac=dialog(),doc={querySelector:s=>s==='#ar-nacao'?nac:null};
const tela=ler('js/arena/mesa.js')
  .replace("if (typeof document !== 'undefined') { recordar(); montarMenu(); ligar(); }",'')
  .replace('return { abrir, render, _proximo: () => proximo() };','render=()=>{};proximo=()=>{};fecharLeitura=()=>{};return {painelNacao,abrirNacao,atualizarNacao};');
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
console.log(Object.keys(D).length+' núcleos: métricas, artes, privacidade, espelhos, atualização e ações OK.');