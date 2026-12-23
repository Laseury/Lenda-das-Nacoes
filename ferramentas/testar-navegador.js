/* Teste E2E do jogo em uma instância real e isolada do Edge (sem dependências npm).
 * node ferramentas/testar-navegador.js [br,jp,...]
 * Os cliques das lições passam pelos controles HTML e pelo código da mesa. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const raiz=path.resolve(__dirname,'..'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const exe=process.env.BROWSER_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lendas-e2e-'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const srv=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');const f=path.resolve(raiz,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
 if(!f.startsWith(raiz+path.sep)){res.writeHead(403).end();return;}fs.readFile(f,(e,data)=>{if(e)res.writeHead(404).end();else res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(data);});});
let child,ws;
async function abrir(){
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/';
  child=spawn(exe,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+dir,'--mute-audio','about:blank'],{windowsHide:true,stdio:'ignore'});
  const portFile=path.join(dir,'DevToolsActivePort');for(let j=0;j<100&&!fs.existsSync(portFile);j++)await sleep(100);
  assert.ok(fs.existsSync(portFile),'Edge não iniciou');
  const port=fs.readFileSync(portFile,'utf8').split(/\r?\n/)[0];console.log('Edge iniciado, depuração '+port);const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(10000)})).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  console.log('CDP conectado');let seq=0,pend=new Map(),erros=[];ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.id&&process.env.DEBUG_E2E)console.log('recebido',x.id);if(x.id){const f=pend.get(x.id);pend.delete(x.id);x.error?f.reject(Error(JSON.stringify(x.error))):f.resolve(x.result);}else if(x.method==='Runtime.exceptionThrown'){erros.push(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text);}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;if(process.env.DEBUG_E2E)console.log('enviando',id,method);const t=setTimeout(()=>{if(pend.delete(id))reject(Error('CDP sem resposta: '+method));},60000);pend.set(id,{resolve:x=>{clearTimeout(t);resolve(x);},reject:x=>{clearTimeout(t);reject(x);}});ws.send(JSON.stringify({id,method,params}));});
  await call('Runtime.enable');await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:"window.__erros=[];addEventListener('error',e=>__erros.push(String(e.error||e.message)));const timeoutOriginal=window.setTimeout.bind(window);window.setTimeout=(f,t,...a)=>timeoutOriginal(f,Math.min(t||0,18),...a);"});
  call('Page.navigate',{url}).catch(e=>console.warn(e.message));console.log('Abrindo jogo no Edge: '+url);
  const evalua=async(expression)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  for(let n=0;n<150;n++){if(await evalua("typeof AR_MESA!=='undefined'&&!!document.querySelector('[data-academia]')"))break;await sleep(100);}
  assert.ok(await evalua("typeof AR_MESA!=='undefined'"),'jogo não carregou');console.log('Página pronta',await evalua('document.readyState'));return {call,evalua,erros};
}
function navegador(){
  const q=s=>[...document.querySelectorAll(s)].find(x=>x.getClientRects().length&&!x.disabled);
  const click=(s,obrig=true)=>{const x=typeof s==='string'?q(s):s;if(!x){if(obrig)throw Error('Controle ausente: '+s);return false;}x.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));return true;};
  const G=()=>AR.estado(),P=()=>G().jog[0],R=()=>G().jog[1],wait=()=>new Promise(r=>setTimeout(r,6));
  const pronto=()=>document.querySelector('#ar-tutorial')?.dataset.tutPronto==='true';
  const carta=u=>q('#ar-tab [data-uid="'+u.uid+'"]'),mao=c=>q('#ar-mao-eu [data-uid="'+c.uid+'"]');
  const al=x=>x==null?null:x.startsWith('a')?P().campo[+x.slice(1)]:R().campo[+x.slice(1)];
  const nuc=()=>{if(!document.querySelector('#ar-nacao').open)click('[data-ar="nacao"][data-nucleo="0"]');};
  const fecharNuc=()=>{if(document.querySelector('#ar-nacao').open)click('#ar-nacao button[value="fechar"]');};
  const limparOver=()=>{if(click('#ar-leitura:not([hidden]) [data-ar="leu"]',false))return true;if(click('#ar-cine:not([hidden]) [data-ar="pular-cine"]',false))return true;return false;};
  function escolha(){
    const p=G()?.pendente;if(!p)return false;
    if(p.tipo==='troca')return click('[data-ar="manter-mao"]');
    if(p.tipo==='descobrir')return click('[data-descobrir]');
    if(p.tipo==='evento')return click('[data-evento]');
    if(p.tipo==='ano')return click('[data-ano-op]');
    if(p.tipo==='heroi')return click('[data-chama]');
    if(p.tipo==='mao'){for(const c of P().mao.slice(0,p.n))click('[data-escmao="'+c.uid+'"]');return click('[data-ar="confirmar-mao"]');}
    throw Error('Pendência sem controle '+p.tipo);
  }
  async function ate(pred,{andar=true,rot='espera'}={}){
    for(let n=0;n<150;n++){
      if(pred())return;
      if(limparOver()){await wait();continue;}
      if(andar&&G()?.pendente){escolha();await wait();continue;}
      if(andar&&G()?.vez===0&&!pronto()){
        const b=q('#ar-ok [data-ar="passar"],#ar-ok [data-ar="bloquear"]');if(b)click(b);
      }
      await wait();
    }
    throw Error(rot+' excedeu tempo: '+JSON.stringify({rodada:G()?.rodada,vez:G()?.vez,fase:G()?.fase,pend:G()?.pendente?.tipo,pilha:G()?.pilha.length,ok:q('#ar-ok button')?.outerHTML,dica:q('#ar-tutorial')?.innerText,diario:G()?.log.slice(-4).map(x=>x.txt)}));
  }
  async function vez(){await ate(()=>G()&&G().vez===0&&!G().pilha.length&&G().fase==='acao'&&!G().pendente&&!q('#ar-leitura:not([hidden]) [data-ar="leu"]')&&!q('#ar-cine:not([hidden]) [data-ar="pular-cine"]'),{rot:'vez de jogar'});}
  function alvo(u){if(!u)throw Error('Alvo inválido');click(carta(u));}
  function recurso(n){if(document.querySelector('#ar-cemiterio').open){if(q('#ar-cemiterio [data-ret-pos]')){const p=Horizontes.desCorrecao(n).pos;click('#ar-cemiterio [data-ret-pos="'+p+'"]');click('#ar-cemiterio [data-retificar="'+n+'"]');return;}const b=q('#ar-cemiterio [data-gasto="'+(n??0)+'"]');if(b)click(b);else {const rev=q('#ar-cemiterio [data-reviver]:not([data-reviver="cancelar"])');if(rev)click(rev);else throw Error('Escolha de recurso sem botão');}}}
  function play(id,a,op={}){
    const c=P().mao.find(x=>x.id===id);if(!c)throw Error('Carta ausente '+id);
    click(mao(c));if(q('#ar-foco [data-foco="jogar"]'))click('#ar-foco [data-foco="jogar"]');
    const d=c.d;
    if(a)alvo(a);
    else if(d.alvo&&AR.alvos(P(),d.alvo).length){if(d.alvo.opcional&&q('[data-ar="semalvo"]'))click('[data-ar="semalvo"]');else alvo(AR.alvos(P(),d.alvo)[0]);}
    recurso(op.recurso);
  }
  function poder(a,op={}){
    const d=AR.poderAtual(P());click('#ar-lider-eu [data-ar="poder"]');
    if(a)alvo(a);else if(d.alvo&&AR.alvos(P(),d.alvo).length){if(d.alvo.opcional&&q('[data-ar="semalvo"]'))click('[data-ar="semalvo"]');else alvo(AR.alvos(P(),d.alvo)[0]);}recurso(op.recurso);
  }
  async function abrirNacao(id){
    if(document.body.dataset.tela!=='arena')click('[data-academia]');
    else if(q('#ar-jogo:not([hidden]) [data-ar="menu-arena"]'))click('#ar-jogo [data-ar="menu-arena"]');
    else if(G())AR_MESA.abrir(id);
    if(!q('[data-ar="modo"][data-v="academia"].sel'))click('[data-ar="modo"][data-v="academia"]');
    const pais=q('[data-mapa="'+id+'"]');if(pais)click(pais);else AR_MESA.abrir(id);
    click('#ar-jogo-btn');
    if(q('#ar-vs:not([hidden])'))click('#ar-vs');
    await ate(()=>G()?.jog[0]?.deckId===id&&q('#ar-tutorial:not([hidden])'),{andar:false,rot:'entrada Academia'});
  }
  async function run(id){
    await abrirNacao(id);const ms=AR_TUTORIAL.metas(id);let total=0;
    for(let idx=0;idx<ms.length;idx++){
      const m=ms[idx],msg=id+' '+(idx+1)+' '+m.titulo;
      try{
        if(!q('#ar-tutorial')?.innerText.includes(m.titulo))throw Error('Título da etapa não exibido');
        if(idx===0){click('[data-ar="tutorial-list"]');if(!q('#ar-fim:not([hidden]) .ar-tut-lista'))throw Error('Roteiro não abriu');click('[data-ar="tutorial-close"]');}
        const passos=idx===0?[['manter']]:idx===1?[['primeira']]:m.roteiro;
        for(const [k,a,b,c] of passos){
          if(k==='manter'){click('[data-ar="manter-mao"]');continue;}
          if(k==='evento'||k==='descobrir'){await ate(()=>G().pendente?.tipo===(k==='evento'?'evento':'descobrir'),{andar:true,rot:k});escolha();continue;}
          if(k==='rodada'){const n=G().rodada;await ate(()=>G().rodada>n,{rot:'nova rodada'});continue;}
          if(k==='bloquear'){await ate(()=>G().vez===0&&G().fase==='bloqueio'&&q('#ar-ok [data-ar="bloquear"]'),{rot:'bloqueio'});alvo(P().campo[0]);click('#ar-ok [data-ar="bloquear"]');continue;}
          await vez();
          if(k==='primeira')play(P().mao[0].id,null);
          if(k==='jogar')play(a,al(b),c);
          if(k==='poder')poder(al(a),b);
          if(k==='atacar'){for(const i of a)alvo(P().campo[i]);click('#ar-ok [data-ar="confirmar-ataque"]');}
          if(k==='bencao'){const u=P().campo[a];click('[data-bencao="'+u.uid+'"]');const dest=AR.alvosBencao(P(),u)[0];if(dest)alvo(dest);}
          if(k==='nacao'){nuc();const u=b==null?null:P().campo[b];click('#ar-nacao button[value="'+a+'"]'+(u?'[data-alvo="'+u.uid+'"]':''));fecharNuc();}
          if(k==='manual'){const x=AR.ativacoes(P()).find(x=>x.fonte.id===a&&(!b||x.k.endsWith('-'+b)));if(!x)throw Error('Fonte não preparada');nuc();click('#ar-nacao button[value="'+x.k+'"][data-alvo="'+(x.alvo?.uid??'')+'"]');fecharNuc();}
          if(k==='escritura'){const c=P().escrituras[0];nuc();click('#ar-nacao button[value="escritura-'+c.uid+'"]');fecharNuc();}
          if(k==='oferta'){nuc();click('#ar-nacao button[value="abrir-oferenda"]');click(mao(P().mao.find(c=>c.id===a)));click('[data-ar="oferta-'+b+'"]');}
          await wait();
        }
        await ate(pronto,{rot:'conclusão'});total++;
        if(idx<ms.length-1){click('[data-ar="tutorial-next"]');await ate(()=>!pronto()&&q('#ar-tutorial')?.innerText.includes(ms[idx+1].titulo),{andar:false,rot:'próxima etapa'});}
      }catch(e){throw Error(msg+' — '+e.message);}
    }
    if(!AR_TUTORIAL.concluido(id))throw Error(id+' progresso não salvo');
    click('#ar-tutorial [data-ar="menu-arena"]');return total;
  }
  async function prepararVisao(){
    if(document.body.dataset.tela!=='arena')click('[data-academia]');
    if(G())AR_MESA.abrir('id');
    if(q('[data-ar="modo"][data-v="eu"]'))click('[data-ar="modo"][data-v="eu"]');
    if(q('[data-mapa="id"]'))click('[data-mapa="id"]');
    click('#ar-jogo-btn');if(q('#ar-vs:not([hidden])'))click('#ar-vs');
    await ate(()=>G()&&q('#ar-jogo:not([hidden])'),{andar:false,rot:'entrada duelo'});
    AR.ouvinte=null;
    const g=AR.iniciar('id','es',{ia:[false,false],semente:314});g.jog.forEach(p=>AR.manterMao(p));
    Object.assign(g,{rodada:4,vez:1,estandarte:1,fase:'acao',mundo:null,pilha:[],passes:0});
    for(const p of g.jog){p.inf=p.maxInf=10;p.reserva=0;p.mao=[];p.campo=[];p.continuas=[];p.segredos=[];}
    const [p,r]=g.jog;AR.invocar(p,'a_id_0');AR.invocar(p,'a_id_1');const u=AR.invocar(p,'a_id_4');AR.invocar(r,'a_es_palmero');AR.invocar(r,'a_es_cantaor');
    const card=(p,id)=>{AR.paraMao(p,id);return p.mao.at(-1);};
    if(!AR.jogar(r,card(r,'a_es_seguiriya'),u)||!AR.jogar(p,card(p,'a_id_10'),u)||!AR.jogar(r,card(r,'a_es_taconeo'),u))throw Error('falha ao preparar pilha');
    AR_MESA.render();const b=q('[data-visao="abrir"]');if(!b)throw Error('Sigilo não renderizado');const rect=b.getBoundingClientRect();return {x:rect.x+rect.width/2,y:rect.y+rect.height/2,resumo:AR.resumo()};
  }
  window.__academiaE2E={run,q,click,abrirNacao,ate,prepararVisao};
  return true;
}
async function main(){
 const b=await abrir();await b.evalua('('+navegador.toString()+')()');
 if(process.argv.includes('--mobile')){await b.call('Emulation.setDeviceMetricsOverride',{width:process.argv.includes('--paisagem')?844:390,height:process.argv.includes('--paisagem')?390:844,deviceScaleFactor:1,mobile:true});await b.call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});console.log('EDGE mobile: '+(process.argv.includes('--paisagem')?'844 × 390':'390 × 844')+', toque habilitado');}
 const ids=process.argv.includes('--somente-correcoes')?[]:process.argv[2]==='--mobile'?await b.evalua('Object.keys(AR_DECKS)'):process.argv[2]==='--correcoes'?[]:process.argv[2]==='--visao'||process.argv[2]==='--curva'||process.argv[2]==='--assist'||process.argv[2]==='--contra'?[]:process.argv[2]?.split(',')||await b.evalua('Object.keys(AR_DECKS)');
 let total=0;
 if(process.env.CAPTURA_ACADEMIA){await b.evalua("window.__academiaE2E.click('[data-academia]');window.__academiaE2E.click('[data-mapa=kr]');true");await sleep(180);let img=await b.call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.CAPTURA_ACADEMIA,Buffer.from(img.data,'base64'));console.log('Captura Academia: '+process.env.CAPTURA_ACADEMIA);}
 for(const id of ids){const n=await b.evalua('window.__academiaE2E.run('+JSON.stringify(id)+')');total+=n;console.log('EDGE '+id+': '+n+' etapas OK');}
 console.log('Edge real: '+ids.length+' nações, '+total+' etapas terminadas pela interface.');
 if(process.argv.includes('--visao')||!process.argv[2]){
   const p=await b.evalua('window.__academiaE2E.prepararVisao()');
   await b.call('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y});await sleep(150);
   const v=await b.evalua("({aberto:!document.querySelector('#ar-visao-futuro')?.hidden,txt:document.querySelector('#ar-visao-futuro')?.innerText,marcas:document.querySelectorAll('[data-visao-resultado]').length,resumo:AR.resumo()})");
   assert.ok(v.aberto,'Hover abriu painel');assert.match(v.txt,/Taconeo/);assert.match(v.txt,/Muralha Insular/);assert.match(v.txt,/Seguiriya/);assert.ok(v.marcas>0);assert.equal(v.resumo,p.resumo);
   const nomes=['Taconeo','Muralha Insular','Seguiriya'];const i=nomes.map(n=>v.txt.indexOf(n));assert.ok(i[0]<i[1]&&i[1]<i[2]);
   if(process.env.CAPTURA){const img=await b.call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.CAPTURA,Buffer.from(img.data,'base64'));console.log('Captura: '+process.env.CAPTURA);}
   await b.call('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await b.call('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
   await b.call('Input.dispatchMouseEvent',{type:'mouseMoved',x:10,y:10});await sleep(200);
   assert.equal(await b.evalua("document.querySelector('#ar-visao-futuro').hidden"),false,'clique fixa painel');
   await b.call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await b.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
   assert.equal(await b.evalua("document.querySelector('#ar-visao-futuro').hidden"),true,'Escape fecha');
   assert.equal(await b.evalua('AR.resumo()'),p.resumo,'visão não alterou o jogo');
   console.log('EDGE: hover, marca projetada, ordem dos três efeitos, fixação por clique e Escape OK.');
 }
 if(process.argv.includes('--curva')){
   await b.evalua('window.__academiaE2E.prepararVisao()');
   const estado=await b.evalua("(()=>{const g=AR.estado(),p=g.jog[0];Object.assign(g,{rodada:8,vez:0,fase:'acao',pilha:[],pendente:null,passes:0,negro:['a_gl_contrato']});p.mao=[];p.capital=20;p.comprasRodada=0;p.ultimaCompraNegro=-99;AR_MESA.render();const t=document.querySelector('#ar-tab'),b=document.querySelector('.ar-gramado'),r=b.getBoundingClientRect();t.classList.add('ar-tremor-forte');return {top:r.top,bottom:r.bottom,anim:getComputedStyle(t).animationName};})()");
   assert.equal(estado.anim,'none');
   for(const vez of ['ambos','eu','cpu','eu']){
     const pos=await b.evalua("(async()=>{const t=document.querySelector('#ar-tab'),g=document.querySelector('.ar-gramado'),l=document.querySelector('.ar-turno-luz');t.dataset.vez="+JSON.stringify(vez)+";const r=g.getBoundingClientRect();return {top:r.top,bottom:r.bottom,alto:getComputedStyle(l,'::before').top,baixo:getComputedStyle(l,'::after').bottom,transform:getComputedStyle(l).transform};})()");
     assert.equal(pos.top,estado.top);assert.equal(pos.bottom,estado.bottom);assert.equal(pos.alto,'0px');assert.equal(pos.baixo,'0px');assert.equal(pos.transform,'none');await sleep(70);
   }
   const antes=await b.evalua("(()=>{const e=window.__academiaE2E;e.click('[data-ar=mercado]');e.click('[data-loja=negro]');return {texto:document.querySelector('#ar-mercado').innerText,botao:!document.querySelector('[data-negro]').disabled};})()");
   assert.match(antes.texto,/Influência ao jogar/);assert.match(antes.texto,/Contrato Proibido/);assert.ok(antes.botao);
   const depois=await b.evalua("(()=>{window.__academiaE2E.click('[data-negro]');const p=AR.estado().jog[0];return {vida:p.capital,custo:p.mao[0]?.d.custo,ofertas:AR.estado().negro.length};})()");
   assert.deepEqual(depois,{vida:17,custo:3,ofertas:0});console.log('EDGE: bordas imóveis em quatro trocas de turno e compra real do Mercado Negro OK.');
 }
 if(process.argv.includes('--contra')){
   await b.evalua('window.__academiaE2E.prepararVisao()');
   const contra=await b.evalua("(()=>{const e=window.__academiaE2E,g=AR.estado(),p=g.jog[0];p.inf=10;p.reserva=1;AR_MESA.render();const um={botao:!!e.q('[data-ar=anular]'),texto:document.querySelector('.ar-dica-box').innerText};p.inf=2;p.reserva=2;AR_MESA.render();const quatro={botao:!!e.q('[data-ar=anular]'),texto:document.querySelector('.ar-dica-box').innerText};p.inf=3;AR_MESA.render();const label=e.q('[data-ar=anular]').innerText;e.click('[data-ar=anular]');return {um,quatro,label,inf:p.inf,reserva:p.reserva,topo:g.pilha.at(-1).P.nome,custo:g.pilha.at(-1).P.custo};})()");
   assert.equal(contra.um.botao,false);assert.match(contra.um.texto,/2 de Reserva/);
   assert.equal(contra.quatro.botao,false);assert.match(contra.quatro.texto,/faltam 1/);
   assert.match(contra.label,/5/);assert.equal(contra.inf,0);assert.equal(contra.reserva,0);assert.equal(contra.topo,'Contramedida');assert.equal(contra.custo,5);
   console.log('EDGE: Contramedida exige 5 de mana, 2 de Reserva, mostra motivos e cobra o valor correto.');
 }
 if(process.argv.includes('--assist')){
   const x=await b.evalua("(()=>{const e=window.__academiaE2E;e.click('[data-academia]');e.click('[data-mapa=pg]');e.click('[data-ar=modo][data-v=laboratorio]');e.click('#ar-jogo-btn');return {aberto:document.querySelector('#ar-assist-modal').open,texto:document.querySelector('#ar-assist-modal').innerText,nacoes:AR.estado().jog.map(p=>p.deckId),ia:AR.estado().jog.map(p=>p.ia)};})()");
   assert.ok(x.aberto);assert.match(x.texto,/Laboratório de Combinações/);assert.equal(x.nacoes[0],'pg');assert.deepEqual(x.ia,[false,false]);
   const lab=await b.evalua("(()=>{const e=window.__academiaE2E,d=document.querySelector('#ar-assist-modal');d.querySelector('#lab-rodada').value=4;d.querySelector('#lab-inf').value=10;e.click('[data-lab=recursos]');e.click('[data-lab=limpar-mao]');const p=AR.estado().jog[0],card=Object.values(AR_CARTAS).find(c=>c.nacao==='PG'&&c.tipo==='unidade'&&!c.ficha&&c.atk>0);e.click('[data-lab=mao][data-carta='+card.id+']');e.click('[data-lab=campo][data-carta='+card.id+']');return {rodada:AR.estado().rodada,inf:p.inf,mao:p.mao.length,campo:p.campo.length};})()");
   assert.deepEqual(lab,{rodada:4,inf:10,mao:1,campo:1});
   const xx=await b.evalua("(()=>{const e=window.__academiaE2E;e.click('[data-assist-close]');e.click('[data-ar=nacao][data-nucleo=\"0\"]');return {titulo:document.querySelector('#ar-nuc-titulo').innerText,eras:document.querySelectorAll('.ar-era-sigilo').length,marcos:document.querySelectorAll('.ar-nuc-marcos article').length};})()");assert.match(xx.titulo,/Atlas das Eras/);assert.equal(xx.eras,5);assert.equal(xx.marcos,5);
   if(process.env.CAPTURA_NUCLEO){await sleep(200);const img=await b.call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.env.CAPTURA_NUCLEO,Buffer.from(img.data,'base64'));}
   const gl=await b.evalua("(()=>{const e=window.__academiaE2E;e.click('#ar-nacao button[value=fechar]');e.click('[data-ar=glossario]');const i=document.querySelector('#ar-gloss-busca');i.value='Barreira';i.dispatchEvent(new Event('input'));return document.querySelector('#ar-gloss-lista').innerText;})()");assert.match(gl,/Barreira/);assert.match(gl,/Anula o próximo dano/);
   const coach=await b.evalua("(()=>{const e=window.__academiaE2E;e.click('[data-assist-close]');e.click('[data-ar=conselheiro]');const i=document.querySelector('#ar-coach-on');i.checked=false;i.dispatchEvent(new Event('change'));return {ativo:AR_ASSIST.ativo(),local:localStorage.getItem('lendas-conselheiro-v1'),txt:document.querySelector('#ar-coach-texto').innerText};})()");assert.equal(coach.ativo,false);assert.equal(coach.local,'0');assert.match(coach.txt,/desativado/);
   const prev=await b.evalua("(()=>{const e=window.__academiaE2E;e.click('[data-assist-close]');const g=AR.estado(),p=g.jog[0];g.vez=0;g.estandarte=0;g.atacou=false;p.inf=0;AR_MESA.render();const c=p.mao[0];const motivo=AR.motivoCarta(p,c);const m=[...document.querySelectorAll('#ar-mao-eu [data-uid]')].find(x=>+x.dataset.uid===c.uid);e.click(m);const explicacao=document.querySelector('.ar-motivo-carta')?.innerText||document.querySelector('.ar-toast')?.innerText||m.getAttribute('aria-label');e.click('[data-foco=fechar]',false);const u=p.campo[0];e.click([...document.querySelectorAll('#ar-fila-eu [data-uid]')].find(x=>+x.dataset.uid===u.uid));e.click('[data-ar=prever-combate]');return {motivo,explicacao,txt:document.querySelector('#ar-assist-modal').innerText};})()");assert.match(prev.motivo,/Influência/);assert.match(prev.explicacao,/Influência/);assert.match(prev.txt,/Previsão de Combate/);assert.match(prev.txt,/Capital rival/);
   const pos=await b.evalua("(async()=>{const e=window.__academiaE2E;e.click('[data-assist-close]');const g=AR.estado();AR.desistir(g.jog[1]);AR_MESA.render();await e.ate(()=>!document.querySelector('#ar-fim').hidden,{andar:false,rot:'relatório'});return {fim:!document.querySelector('#ar-fim').hidden,analise:document.querySelector('.ar-analise')?.innerText};})()");assert.ok(pos.fim);assert.match(pos.analise,/Relatório tático/);const replay=await b.evalua("(()=>{const e=window.__academiaE2E;const b=document.querySelector('.ar-analise [data-ar=replay-momento]');if(!b)return false;e.click(b);return document.querySelector('#ar-jogo').classList.contains('replay');})()");assert.ok(replay);
   console.log('EDGE: laboratório, Atlas das Eras, glossário, conselho persistente, explicação, combate e análise pós-partida OK.');
 }

 if((process.argv.includes('--mobile')||process.argv.includes('--correcoes'))&&!process.argv.includes('--somente-academia')){
   const touch=async sel=>{
     const hit=await b.evalua("(()=>{const x=[...document.querySelectorAll("+JSON.stringify(sel)+")].find(x=>x.getClientRects().length&&!x.disabled&&x.getBoundingClientRect().width>0);if(!x||x.disabled)throw Error('controle ausente: '+ "+JSON.stringify(sel)+");x.scrollIntoView({block:'center',inline:'nearest'});const r=x.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;return {x:cx,y:cy,vis:!!document.elementFromPoint(cx,cy)&&x.contains(document.elementFromPoint(cx,cy)),w:innerWidth,h:innerHeight,top:document.elementFromPoint(cx,cy)?.outerHTML.slice(0,350),target:x.outerHTML.slice(0,200)};})()");
     if(!hit.vis){const img=await b.call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(os.tmpdir(),'lendas-mobile-falha.png'),Buffer.from(img.data,'base64'));}assert.ok(hit.vis,sel+' controle encoberto '+JSON.stringify(hit));
     if(process.argv.includes('--mobile')){await b.call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:hit.x,y:hit.y}]});await b.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
     else {await b.call('Input.dispatchMouseEvent',{type:'mousePressed',x:hit.x,y:hit.y,button:'left',clickCount:1});await b.call('Input.dispatchMouseEvent',{type:'mouseReleased',x:hit.x,y:hit.y,button:'left',clickCount:1});}
     await sleep(70);
   };
   await b.evalua(`(()=>{const e=window.__academiaE2E;if(AR.estado())AR_MESA.abrir('kr');else if(document.body.dataset.tela!=='arena')e.click('[data-academia]');e.click('[data-mapa=kr]');e.click('[data-ar=modo][data-v=laboratorio]');e.click('#ar-jogo-btn');e.click('[data-assist-close]');return true;})()`);
   const ctx=await b.evalua("(()=>{const g=AR.estado(),[p,r]=g.jog;Object.assign(g,{rodada:5,vez:0,estandarte:0,fase:'acao',mundo:null,pilha:[],pendente:null,passes:0,atacou:false});for(const q of [p,r]){q.inf=q.maxInf=10;q.reserva=0;q.campo=[];q.mao=[];q.continuas=[];q.segredos=[];}p.tracos='';p.posicao=null;p.lider.usado=-1;p.lider.usos=0;AR_MESA.render();return {id:p.deckId};})()");assert.equal(ctx.id,'kr');
   await touch('[data-ar="nacao"][data-nucleo="0"]');
   await touch('#ar-nacao button[value="casa-2"]');
   await touch('#ar-nacao button[value="A"]');
   await touch('#ar-nacao button[value="abrir-poder"]');
   assert.equal(await b.evalua('AR.estado().pilha.length'),1);
   await b.evalua("(()=>{const g=AR.estado();AR.passar(g.jog[g.vez]);g.vez=0;const p=g.jog[0];Horizontes.escrita(p,'F');Horizontes.escrita(p,'F');AR.paraMao(p,'a_kr_28');AR_MESA.render();return p.tracos;})()").then(x=>assert.equal(x,'FFA'));
   const ret=await b.evalua("(()=>{const p=AR.estado().jog[0];return {uid:p.mao.find(c=>c.id==='a_kr_28').uid,magias:p.escrituras.length};})()");assert.equal(ret.magias,0);
   await touch('#ar-mao-eu [data-uid="'+ret.uid+'"]');
   if(await b.evalua("!!window.__academiaE2E.q('#ar-foco [data-foco=jogar]')"))await touch('#ar-foco [data-foco=jogar]');
   await touch('#ar-cemiterio [data-ret-pos="2"]');
   await touch('#ar-cemiterio [data-retificar="13"]');
   const ff=await b.evalua("(()=>{const g=AR.estado(),p=g.jog[0];AR.passar(g.jog[g.vez]);g.vez=0;AR_MESA.render();return {tracos:p.tracos,magias:p.escrituras.length};})()");assert.deepEqual(ff,{tracos:'FFF',magias:0});
   await touch('[data-ar="nacao"][data-nucleo="0"]');
   await touch('#ar-nacao button[value="compor-escritura"]');
   assert.deepEqual(await b.evalua("(()=>{const p=AR.estado().jog[0];return {tracos:p.tracos,seq:p.escrituras[0]?.seq};})()"),{tracos:'',seq:'FFF'});
   await touch('#ar-nacao button[value="fechar"]');
   console.log('EDGE: Pincel na terceira casa, FFA inválido, Retificação por toque/clique e FFF correto.');
   const defesa=await b.evalua("(()=>{const g=AR.estado(),[p,q]=g.jog;for(const s of 'VSL')Horizontes.escrita(p,s);AR.acaoNacao(p,'compor-escritura');const c=p.escrituras.at(-1),u=AR.invocar(p,'a_kr_0');g.vez=q.i;AR.paraMao(q,'a_kr_29');AR.jogar(q,q.mao.at(-1),u);AR_MESA.render();return {c:c.uid,u:u.uid};})()");
   await touch('[data-ar="nacao"][data-nucleo="0"]');
   await touch('#ar-nacao button[value="escritura-'+defesa.c+'"]');
   await touch('#ar-tab [data-uid="'+defesa.u+'"]');
   assert.equal(await b.evalua("AR.estado().pilha.at(-1).c.id"),'a_kr_31');
   await b.evalua("(()=>{const g=AR.estado();AR.passar(g.jog[g.vez]);AR_MESA.render();return true;})()");
   assert.ok(await b.evalua("AR.estado().jog[0].campo.some(u=>u.uid==="+defesa.u+")"));
   console.log('EDGE: Escritura Rápida escolhida pelo Alfabeto em resposta e alvo confirmado.');
   const us=await b.evalua("(()=>{const g=AR.estado(),[p,r]=g.jog;g.vez=g.estandarte=0;g.fase='acao';g.atacou=false;g.pilha=[];p.campo=[];r.campo=[];const a=AR.invocar(p,'a_kr_3'),b=AR.invocar(p,'a_kr_3'),x=AR.invocar(r,'a_br_sambista'),y=AR.invocar(r,'a_br_capoeirista');AR_MESA.render();return [a.uid,b.uid,x.uid,y.uid];})()");
   for(const id of us)await touch('#ar-tab [data-uid="'+id+'"]');
   assert.equal(await b.evalua("document.querySelectorAll('#ar-luta .ar-col .desafiado').length"),2);
   await touch('#ar-ok [data-ar="confirmar-ataque"]');
   const pares=await b.evalua("AR.estado().combate.pares.map(x=>[x.a.uid,x.b?.uid,x.desafio])");assert.deepEqual(pares,[[us[0],us[2],true],[us[1],us[3],true]]);
   console.log('EDGE: dois Desafios no mesmo ataque por toque/clique, sem recomeçar.');
   // Registra várias mudanças de Capital para tornar o relatório comprido.
   await b.evalua("(()=>{const g=AR.estado(),[p,r]=g.jog;for(let i=0;i<8;i++){g.rodada=i+5;AR.danoCapital(r,2);AR_MESA.render();AR.curarCapital(r,2);AR_MESA.render();}AR.desistir(r);AR_MESA.render();return true;})()");
   await b.evalua("window.__academiaE2E.ate(()=>!document.querySelector('#ar-fim').hidden,{andar:false,rot:'relatório'})");
   const validar=async(label)=>{
     const dims=await b.evalua("(()=>{const body=document.querySelector('#ar-fim .ar-resultado-scroll'),fechar=document.querySelector('#ar-fim .ar-resultado-fechar'),footer=document.querySelector('#ar-fim .janela-botoes');if(!body)throw Error('relatório ausente');const r=footer.getBoundingClientRect(),f=fechar.getBoundingClientRect(),b=body.getBoundingClientRect();return {ch:body.clientHeight,sh:body.scrollHeight,footer:r.bottom,fx:f.x,fy:f.y,fh:f.height,vh:innerHeight,vw:innerWidth,bodyTop:b.top,bodyBottom:b.bottom};})()");
     assert.ok(dims.ch>0&&dims.sh>dims.ch,label+' corpo rolável '+JSON.stringify(dims));assert.ok(dims.footer<=dims.vh+1&&dims.fy>=0&&dims.fx>=0,label+' botões visíveis '+JSON.stringify(dims));
     if(process.argv.includes('--mobile')){const x=dims.vw/2,y=Math.min(dims.bodyBottom-20,dims.bodyTop+dims.ch*.8);await b.call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=5;i++){await b.call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*Math.min(30,dims.ch*.1)}]});await sleep(30);}await b.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(160);}
     else await b.evalua("document.querySelector('#ar-fim .ar-resultado-scroll').scrollTop=180");
     if(process.argv.includes('--mobile')&&!(await b.evalua("document.querySelector('#ar-fim .ar-resultado-scroll').scrollTop>0"))){const x=Math.round(dims.vw/2),y=Math.round(dims.bodyTop+dims.ch*.65);const hit=await b.evalua("document.elementFromPoint("+x+","+y+")?.outerHTML.slice(0,300)");console.log('Scroll hit',label,JSON.stringify(dims),hit);await b.call('Input.synthesizeScrollGesture',{x,y,yDistance:-Math.min(250,Math.round(dims.ch*.65)),speed:450,gestureSourceType:'touch'});await sleep(250);}
     assert.ok(await b.evalua("document.querySelector('#ar-fim .ar-resultado-scroll').scrollTop>0"),label+' rolagem');console.log('EDGE: relatório rolável e ações visíveis '+label);
   };
   await validar(process.argv.includes('--mobile')?'retrato 390×844':'desktop');
   if(process.argv.includes('--mobile')){await b.call('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});await b.evalua("document.querySelector('#ar-fim .ar-resultado-scroll').scrollTop=0");await sleep(150);await validar('paisagem 844×390');}
   await touch('#ar-fim .ar-resultado-fechar');assert.ok(await b.evalua("document.querySelector('#ar-fim').hidden"));
 }
 assert.deepEqual(b.erros,[]);
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{try{ws?.close();}catch{};srv.close();child?.kill();});
