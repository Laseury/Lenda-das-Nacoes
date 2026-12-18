// A mesa fornece os destinos e a ação. Nenhuma regra do duelo depende do gesto.
function arInstalarArraste(tab, iniciar, esconderZoom) {
  let gesto, ignorar = false;
  const distancia = 8;
  function limpar() {
    if (!gesto) return;
    const g = gesto;
    gesto = null;
    if (g.fantasma) {
      g.fantasma.remove();
      g.traco.remove();
      tab.classList.remove('arrastando');
      g.el.classList.remove('ar-origem');
      for (const {zona} of g.locais) zona.classList.remove('ar-destino','ar-sobre');
      // O click sintetizado ao soltar não deve atingir a próxima carta.
      ignorar = true;
    }
    if (tab.hasPointerCapture(g.id)) tab.releasePointerCapture(g.id);
  }
  function levantar(g) {
    esconderZoom();
    g.fantasma = g.el.cloneNode(true);
    g.fantasma.removeAttribute('data-uid');
    g.fantasma.setAttribute('aria-hidden','true');
    g.fantasma.classList.add('ar-arrastada');
    g.fantasma.style.setProperty('--w',g.el.offsetWidth+'px');
    g.fantasma.style.setProperty('--tw',g.el.offsetWidth+'px');
    g.fantasma.style.setProperty('--th',g.el.offsetHeight+'px');
    g.traco = document.createElementNS('http://www.w3.org/2000/svg','svg');
    g.traco.classList.add('ar-fio');
    g.traco.setAttribute('aria-hidden','true');
    g.traco.innerHTML='<defs><marker id="ar-ponta" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6L1 3Z" fill="currentColor"/></marker></defs><path fill="none" stroke="currentColor" stroke-width="4" marker-end="url(#ar-ponta)"/>';
    document.body.append(g.fantasma,g.traco);
    tab.classList.add('arrastando');
    g.el.classList.add('ar-origem');
    for (const {zona} of g.locais) zona.classList.add('ar-destino');
    if (tab.isConnected && g.nativo) tab.setPointerCapture(g.id);
  }
  function localizar(g,x,y) {
    const ponto = document.elementFromPoint(x,y);
    // Um alvo individual tem precedência sobre a zona à qual pertence.
    const destino = g.locais.find(d=>d.zona.contains(ponto) && (!d.aceita || d.aceita(ponto)));
    g.sobre?.zona.classList.remove('ar-sobre');
    g.sobre=destino;
    destino?.zona.classList.add('ar-sobre');
    return destino;
  }
  tab.addEventListener('dragstart',e=>{if(e.target.closest('.ar-carta')) e.preventDefault();});
  document.addEventListener('pointerdown',()=>{ignorar=false;},true);
  tab.addEventListener('pointerdown',e=>{
    if (gesto || e.button!==0 || !e.isPrimary) return;
    const el=e.target.closest('.ar-carta[data-uid]');
    if (!el) return;
    const op=iniciar(el);
    if (!op || !op.locais.length) return;
    gesto={...op,el,id:e.pointerId,nativo:e.isTrusted,x:e.clientX,y:e.clientY};
  });
  document.addEventListener('pointermove',e=>{
    const g=gesto;
    if (!g || g.id!==e.pointerId) return;
    if (!g.el.isConnected) return limpar();
    const x=e.clientX,y=e.clientY;
    if(!g.fantasma){
      if(Math.hypot(x-g.x,y-g.y)<distancia)return;
      levantar(g);
    }
    e.preventDefault();
    const ok=localizar(g,x,y);
    g.fantasma.style.left=x+'px';
    g.fantasma.style.top=y+'px';
    g.traco.style.color=ok?g.cor:'#e8cf95';
    const cx=(g.x+x)/2+Math.min(50,Math.abs(y-g.y)*.22);
    g.traco.lastElementChild.setAttribute('d',`M${g.x} ${g.y} Q${cx} ${(g.y+y)/2} ${x} ${y}`);
  },{passive:false});
  document.addEventListener('pointerup',e=>{
    const g=gesto;
    if (!g || e.pointerId!==g.id)return;
    if (!g.fantasma || !g.el.isConnected)return limpar();
    const alvo=localizar(g,e.clientX,e.clientY);
    limpar();
    if(alvo)alvo.soltar();
  });
  document.addEventListener('click',e=>{
    if(ignorar && e.detail){ignorar=false;e.preventDefault();e.stopImmediatePropagation();}
  },true);
  document.addEventListener('keydown',e=>{
    if(gesto && e.key==='Escape'){limpar();e.stopImmediatePropagation();}
  },true);
  for(const evento of ['pointercancel','lostpointercapture'])
    tab.addEventListener(evento,e=>{
      if(evento==='lostpointercapture' && e.target!==tab) return;
      if(gesto?.id===e.pointerId) limpar();
    });
  window.addEventListener('blur',limpar);
  window.addEventListener('resize',limpar);
  return limpar;
}
