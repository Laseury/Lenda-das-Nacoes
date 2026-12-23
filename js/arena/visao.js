/* Visão do Futuro — interface do oráculo público. Não executa ações na partida. */
const AR_VISAO=(()=>{
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icone='<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 2 46 24 24 46 2 24 24 2Z" fill="currentColor" fill-opacity=".08" stroke="currentColor" stroke-width="1.5"/><circle cx="24" cy="24" r="17" stroke="currentColor" stroke-opacity=".48" stroke-dasharray="2 4"/><path d="M9 24Q24 7 39 24Q24 41 9 24Z" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="24" r="6" fill="currentColor"/><path d="M24 15V9M24 33v6M8 12l5 5m22 18 5 5m0-28-5 5M13 35l-5 5" stroke="currentColor" stroke-width="1.2"/></svg>';
  let painel=null,fixo=false,aberto=false,tempo=null,lado=0,ultima=null;
  function botao(){return '<button type="button" class="ar-visao-sigilo" data-visao="abrir" aria-label="Visão do Futuro: prever a resolução da pilha" aria-controls="ar-visao-futuro" aria-expanded="false" title="Visão do Futuro — passe o mouse ou clique">'+icone+'<span>Visão do Futuro</span></button>';}
  const delta=(a,b)=>b-a, sinal=n=>n>0?'+'+n:String(n);
  const nomeKW=k=>AR_KW[k]?.nome||k;
  function mudancas(a,b){
    if(!a||!b)return [];
    const linhas=[],map=new Map(b.unidades.map(x=>[x.uid,x]));
    for(const x of a.unidades){
      const y=map.get(x.uid);
      if(!y){linhas.push({tipo:'queda',uid:x.uid,nome:x.nome,dono:x.dono,antes:x,depois:null,txt:'Sai do campo'});continue;}
      const detalhes=[];
      if(x.id!==y.id)detalhes.push('Transforma-se em '+y.nome);
      if(x.ataque!==y.ataque)detalhes.push('Ataque '+sinal(delta(x.ataque,y.ataque)));
      if(x.vida!==y.vida)detalhes.push('Vida '+sinal(delta(x.vida,y.vida)));
      if(x.max!==y.max&&x.vida===y.vida)detalhes.push('Vida máxima '+sinal(delta(x.max,y.max)));
      if(x.barreira!==y.barreira)detalhes.push(y.barreira?'Ganha Barreira':'Barreira removida');
      if(x.gelo!==y.gelo)detalhes.push('Gelo '+sinal(delta(x.gelo,y.gelo)));
      if(x.atordoado!==y.atordoado)detalhes.push(y.atordoado?'Atordoado':'Deixa de estar atordoado');
      const extra=y.efeitos.filter(k=>!x.efeitos.includes(k)&&k!=='barreira'&&k!=='atordoado');
      const remov=x.efeitos.filter(k=>!y.efeitos.includes(k)&&k!=='barreira'&&k!=='atordoado');
      if(extra.length)detalhes.push('Ganha '+extra.map(nomeKW).join(', '));
      if(remov.length)detalhes.push('Perde '+remov.map(nomeKW).join(', '));
      if(detalhes.length)linhas.push({tipo:y.vida<x.vida?'perda':y.vida>x.vida||y.ataque>x.ataque?'ganho':'alterado',uid:x.uid,nome:x.nome,dono:x.dono,antes:x,depois:y,txt:detalhes.join(' · ')});
    }
    for(const y of b.unidades)if(!a.unidades.some(x=>x.uid===y.uid))linhas.push({tipo:'ganho',uid:y.uid,nome:y.nome,dono:y.dono,antes:null,depois:y,txt:'Entra no campo'});
    const recursos={capital:'Capital',inf:'Influência',reserva:'Reserva',mao:'Cartas na mão',deck:'Cartas no deck',ouro:'Ouro',veios:'Veios',sangue:'Sangue',divida:'Dívida',saga:'Marcos da Saga'};
    for(const x of a.lados){
      const y=b.lados.find(z=>z.i===x.i);
      for(const [k,nome] of Object.entries(recursos))if(x[k]!==y[k])linhas.push({tipo:k==='capital'?(y[k]<x[k]?'perda':'ganho'):'alterado',dono:x.i,nome,txt:x[k]+' → '+y[k]+' ('+sinal(y[k]-x[k])+')'});
    }
    if(a.mare!==b.mare)linhas.push({tipo:'alterado',nome:'Maré',txt:a.mare+' → '+b.mare});
    if(a.ano!==b.ano)linhas.push({tipo:'alterado',nome:'Zodíaco',txt:(a.ano||'—')+' → '+(b.ano||'—')});
    if(a.noite!==b.noite)linhas.push({tipo:'alterado',nome:'Ciclo',txt:b.noite?'Anoitece':'Amanhece'});
    if(b.vencedor!==null&&a.vencedor!==b.vencedor)linhas.push({tipo:'ganho',nome:'Fim do duelo',dono:b.vencedor,txt:'Vitória prevista'});
    return linhas;
  }
  const dono=i=>i==null||i<0?'':i===lado?'Seu lado':'Rival';
  function linha(l){const estat=l.antes||l.depois?'<div class="ar-visao-stats">'+(l.antes?'<b>'+l.antes.ataque+'/'+l.antes.vida+'</b>':'<b>—</b>')+'<span>→</span><b>'+ (l.depois?l.depois.ataque+'/'+l.depois.vida:'✕')+'</b></div>':'';return '<div class="ar-visao-linha '+l.tipo+'"><div><strong>'+esc(l.nome)+'</strong>'+ (dono(l.dono)?'<small>'+dono(l.dono)+'</small>':'')+'<p>'+esc(l.txt)+'</p></div>'+estat+'</div>';}
  function limparMarcas(){for(const x of document.querySelectorAll('[data-visao-resultado]')){x.removeAttribute('data-visao-resultado');x.removeAttribute('data-visao-tipo');}}
  function marcar(linhas){limparMarcas();for(const l of linhas.filter(x=>x.uid&&x.antes)){for(const el of document.querySelectorAll('#ar-jogo .ar-carta[data-uid="'+l.uid+'"]')){el.dataset.visaoResultado=l.depois?l.depois.ataque+'/'+l.depois.vida:'✕ Sai';el.dataset.visaoTipo=l.tipo;}}}
  function obter(){if(!painel){painel=document.createElement('aside');painel.id='ar-visao-futuro';painel.className='ar-visao-painel';painel.setAttribute('aria-label','Resultado previsto da pilha');painel.hidden=true;document.body.append(painel);}return painel;}
  function desenhar(){
    const el=obter(),g=AR.estado(),bot=document.querySelector('[data-visao="abrir"]');
    if(!g?.pilha.length||!bot||document.body.dataset.tela!=='arena'){fechar();return;}
    const r=AR.preverPilha(lado);if(!r){fechar();return;}
    ultima=g;
    const linhas=mudancas(r.antes,r.depois);
    // Mostre também alvos que sofreram efeitos, mas acabaram com os mesmos valores.
    if(r.antes&&r.depois){const afetados=new Set(r.passos.flatMap(p=>mudancas(p.antes,p.depois).map(l=>l.uid).filter(Boolean)));for(const a of r.antes.unidades){const b=r.depois.unidades.find(u=>u.uid===a.uid);if(b&&afetados.has(a.uid)&&!linhas.some(l=>l.uid===a.uid))linhas.push({tipo:'alterado',uid:a.uid,nome:a.nome,dono:a.dono,antes:a,depois:b,txt:'Sem alteração líquida após os efeitos'});}}
    el.innerHTML='<header><div class="ar-visao-olho">'+icone+'</div><div><h3>Visão do Futuro</h3><p>Se ninguém responder à pilha agora</p></div><button type="button" data-visao="fechar" class="ar-visao-fechar" aria-label="Fechar visão">×</button></header>'+
      (r.avisos.length?'<div class="ar-visao-aviso"><b>Previsão condicional</b><p>Não inclui informação desconhecida: '+esc(r.avisos.join(', '))+'. Novas respostas também podem mudar o resultado.</p></div>':'<div class="ar-visao-exato">✧ Efeitos visíveis simulados pelo motor</div>')+
      (r.parcial?'<p class="ar-visao-nenhum">O resultado não pode ser determinado com as informações atuais.</p>':
      '<section><h4>Resultado final</h4>'+(linhas.length?linhas.map(linha).join(''):'<p class="ar-visao-nenhum">Nenhuma alteração visível nos personagens ou recursos.</p>')+'</section>'+
      '<section><h4>Ordem de resolução <span>'+r.passos.length+' efeitos</span></h4><ol class="ar-visao-passos">'+r.passos.map((p,j)=>{const ls=mudancas(p.antes,p.depois);return '<li><span class="ar-visao-num">'+(j+1)+'</span><div><b>'+esc(p.nome)+'</b><small>'+dono(p.dono)+' · '+esc(p.estado)+'</small><p>'+esc(ls.length?ls.map(l=>l.nome+': '+l.txt).join(' · '):p.estado==='resolvido'?'Sem mudança visível imediata.':'Efeito não aplicado.')+'</p></div></li>';}).join('')+'</ol></section>');
    el.hidden=false;bot.setAttribute('aria-expanded','true');marcar(linhas);posicionar();
  }
  function posicionar(){
    if(!painel||painel.hidden)return;
    const b=document.querySelector('[data-visao="abrir"]');if(!b)return;
    const r=b.getBoundingClientRect(),w=Math.min(410,window.innerWidth-20);
    painel.style.width=w+'px';
    const h=Math.min(painel.scrollHeight,window.innerHeight-24),W=window.innerWidth,H=window.innerHeight;
    const clamp=(v,min,max)=>Math.min(Math.max(min,max),Math.max(min,v));
    const candidatos=[[r.right+10,r.top],[r.left-w-10,r.top],[r.left,r.bottom+10],[r.right-w,r.top-h-10],[W-w-10,(H-h)/2],[10,(H-h)/2]].map(([x,y])=>[clamp(x,10,W-w-10),clamp(y,12,H-h-12)]);
    const obst=[...document.querySelectorAll('[data-visao-resultado],#ar-ok button,[data-visao="abrir"]')].filter(e=>e.getClientRects().length).map(e=>({r:e.getBoundingClientRect(),peso:e.matches('[data-visao="abrir"]')?8:e.matches('#ar-ok button')?2:4}));
    const area=(x,y,o)=>Math.max(0,Math.min(x+w,o.right)-Math.max(x,o.left))*Math.max(0,Math.min(y+h,o.bottom)-Math.max(y,o.top));
    const nota=([x,y])=>obst.reduce((n,o)=>n+area(x,y,o.r)*o.peso,0)+Math.hypot(x+w/2-r.x-r.width/2,y+h/2-r.y-r.height/2)*8;
    candidatos.sort((a,b)=>nota(a)-nota(b));const [x,y]=candidatos[0];
    painel.style.left=x+'px';painel.style.top=y+'px';
  }
  function abrir(fixar=false){clearTimeout(tempo);aberto=true;if(fixar)fixo=true;desenhar();}
  function fechar(){clearTimeout(tempo);aberto=false;fixo=false;ultima=null;if(painel)painel.hidden=true;document.querySelector('[data-visao="abrir"]')?.setAttribute('aria-expanded','false');limparMarcas();}
  function sair(){clearTimeout(tempo);if(!fixo)tempo=setTimeout(fechar,170);}
  function atualizar(i,habilitado=true){lado=i;if(!habilitado||!AR.estado()?.pilha.length||!document.querySelector('[data-visao="abrir"]')){if(aberto)fechar();return;}if(aberto){if(ultima!==AR.estado())fechar();else desenhar();}}
  if(typeof document!=='undefined'){
    document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;if(e.target.closest?.('[data-visao="abrir"]')){if(!aberto)abrir();else clearTimeout(tempo);}else if(e.target.closest?.('#ar-visao-futuro'))clearTimeout(tempo);});
    document.addEventListener('pointerout',e=>{if(!e.target.closest?.('[data-visao="abrir"],#ar-visao-futuro'))return;if(e.relatedTarget?.closest?.('[data-visao="abrir"],#ar-visao-futuro'))return;sair();});
    document.addEventListener('focusin',e=>{if(e.target.closest?.('[data-visao="abrir"]'))abrir();});
    document.addEventListener('focusout',e=>{if(e.target.closest?.('[data-visao="abrir"],#ar-visao-futuro')&&!e.relatedTarget?.closest?.('[data-visao="abrir"],#ar-visao-futuro'))sair();});
    document.addEventListener('click',e=>{const b=e.target.closest?.('[data-visao]');if(b){if(b.dataset.visao==='fechar')fechar();else if(fixo)fechar();else abrir(true);return;}if(aberto&&!e.target.closest?.('#ar-visao-futuro'))fechar();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&aberto){fechar();e.stopPropagation();}});
    window.addEventListener('resize',posicionar);
  }
  return {botao,atualizar,fechar,mudancas};
})();
