function arEfeitos(lugar,elUid) {
  const $=s=>document.querySelector(s), fila=[], chave='ln-arena-ritmo';
  let ritmo=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
  try {
    const valor=localStorage.getItem(chave);
    if (['0','1','2'].includes(valor)) ritmo=Number(valor);
  } catch {}
  function indicar() {
    const b=$('#ar-ritmo');
    b.textContent=ritmo ? ritmo+'×' : 'FX–';
    b.title=`Animações ${ritmo ? ritmo+'×' : 'desligadas'} · Clique para ${ritmo===1?'acelerar':ritmo?'desligar':'ativar'}`;
    b.setAttribute('aria-label',b.title);
    $('#ar-jogo').dataset.ritmo=ritmo;
  }
  indicar();
  const temporarios='.ar-vfx,.ar-flutua,.ar-fantasma,.ar-voo,.ar-estilhaco,.ar-estouro,.ar-projetil,.ar-ciclo-anim';
  document.addEventListener('animationstart',e=>{
    if(ritmo!==2 || e.target.closest('#ar-cine') || !e.target.closest('#ar-jogo,'+temporarios))return;
    for(const anim of e.target.getAnimations()){
      if(anim.animationName===e.animationName && anim.effect.getTiming().iterations!==Infinity)
        anim.playbackRate=2;
    }
  });
  function limpar(){
    fila.length=0;
    document.querySelectorAll(temporarios).forEach(el=>{el.getAnimations().forEach(a=>a.cancel());el.remove();});
  }
  function alternar(){
    limpar();
    ritmo=ritmo===1?2:ritmo===2?0:1;
    try {localStorage.setItem(chave,ritmo);} catch {}
    indicar();
  }
  const caixa=el=>{
    const r=el?.getBoundingClientRect();
    return r?.width && r.height ? {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}:null;
  };
  const capital=i=>caixa($('#ar-capital-'+lugar(i)));
  const mao=i=>caixa($(lugar(i)?'#ar-mao-cpu':'#ar-mao-eu')) || capital(i);
  const banco=i=>caixa($(lugar(i)?'#ar-fila-cpu':'#ar-fila-eu')) || capital(i);
  const pedra='<path d="M50 1L84 32 70 80 50 99 18 62 23 22Z" fill="currentColor" stroke="white" stroke-width="2"/><path d="M50 1L39 36 50 99 70 80 64 35Z" fill="#1257a3" opacity=".62"/><path d="M23 22L39 36 64 35 50 1 84 32 64 35 70 80 50 99 39 36" fill="none" stroke="white" stroke-width="2"/>';
  const artes={
    gelo:pedra,
    opala:pedra+'<path d="M39 36L64 35 50 99Z" fill="#9356ff"/><path d="M23 22L39 36 18 62Z" fill="#ffb667"/>',
    escudo:'<path d="M50 5Q70 17 89 18Q89 77 50 96Q11 77 11 18Q30 17 50 5Z" fill="#196ca7aa" stroke="currentColor" stroke-width="5"/><path d="M50 16L79 26Q76 66 50 84Z" fill="#d1ffff99"/><path d="M29 47L44 63 73 33" stroke="white" fill="none" stroke-width="6"/>',
    corte:'<path d="M2 98Q60 68 99 2Q66 70 2 98Z" fill="white" stroke="currentColor" stroke-width="2"/><path d="M16 98Q71 62 94 24" fill="none" stroke="white"/>',
    impacto:'<path d="M2 37L37 40 22 4 50 34 69 9 63 41 99 26 72 55 97 71 63 66 56 98 43 69 13 90 32 57Z" fill="currentColor" stroke="#fff7cd" stroke-width="3"/>',
    racha:'<path d="M36 0L54 32 42 48 58 56 48 77 65 100M42 48L18 41 0 56M58 56L79 36 100 39M48 77L32 79 18 100" fill="none" stroke="#fff2d0" stroke-width="2"/>',
    lanca:'<path d="M1 50H80" stroke="#97092b" stroke-width="5"/><path d="M1 49H80" stroke="#ffca6b"/><path d="M65 40L100 50 65 60 74 50Z" fill="#ff3857" stroke="#ffe9ae"/><path d="M71 50H97" stroke="white"/>',
    sol:'<path d="M0 49L100 42V58L0 51Z" fill="#ffb32d"/><path d="M0 50L100 47V53Z" fill="white"/>',
    anel:'<circle cx="50" cy="50" r="44" stroke="currentColor" fill="none" stroke-width="4"/>',
    estrela:'<path d="M50 0L64 34 100 39 72 62 80 100 50 79 20 100 28 62 0 39 36 34Z" fill="currentColor" stroke="white" stroke-width="4"/>',
    cura:'<path fill="currentColor" d="M36 4H64V36H96V64H64V96H36V64H4V36H36Z"/>'
  };
  function criar(tipo,a,w,h,cor) {
    const el=document.createElement('div');
    el.className='ar-vfx';
    el.dataset.efeito=tipo;
    el.setAttribute('aria-hidden','true');
    Object.assign(el.style,{left:a.x-w/2+'px',top:a.y-h/2+'px',width:w+'px',height:h+'px',color:cor});
    if(artes[tipo]) el.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none">${artes[tipo]}</svg>`;
    document.body.append(el);
    return el;
  }
  function animar(el,quadros,ms,atraso=0){
    const a=el.animate(quadros,{duration:ms/ritmo,delay:atraso/ritmo,fill:'both',easing:'ease-out'});
    a.onfinish=()=>el.remove();
  }
  function explodir(tipo,a,cor,atraso=0){
    const tam=Math.min(105,Math.max(43,a.h)), n=tipo==='estrela'?3:6;
    for(let i=0;i<n;i++){
      const t=i*2*Math.PI/n, x=Math.cos(t)*tam*.73,y=Math.sin(t)*tam*.64;
      const estrela=tipo==='estrela',cura=tipo==='cura', lado=estrela?21:12;
      const el=criar(tipo,a,lado,lado,cor);
      const pos=f=>`translate(${x*f}px,${estrela?y*.2-tam*.36:cura?-tam*f*.64+(i%2)*18:y*f}px) rotate(${cura?0:140*f}deg)`;
      animar(el,[{transform:pos(estrela?.45:.1),opacity:0},{opacity:1,offset:.23},{transform:pos(1),opacity:0}],estrela?1120:740,atraso+i*22);
    }
  }
  function pulso(tipo,a,cor,atraso=0){
    const lado=Math.max(50,Math.min(128,a.h*1.12)), corte=tipo==='corte', racha=tipo==='racha';
    const el=criar(tipo,a,racha?a.w:corte?lado*1.65:lado,racha?a.h:lado,cor);
    animar(el,[{transform:corte?'translate(35%,-40%)':'scale(.4)',opacity:0},
      {transform:'scale(1)',opacity:1,offset:.26},{opacity:1,offset:.55},
      {transform:corte?'translate(-35%,40%)':`scale(${tipo==='anel'?1.85:1.14})`,opacity:0}],tipo==='impacto'?390:740,atraso);
  }
  function disparar(tipo,de,ate){
    const dx=ate.x-de.x,dy=ate.y-de.y,dist=Math.hypot(dx,dy),sol=tipo==='sol';
    const cor=sol?'#ffb324':'#ff2650', w=sol?dist:Math.min(230,dist*.8);
    const el=criar(tipo,de,w,sol?135:120,cor);
    el.style.transformOrigin='left center';
    el.style.left=de.x+'px';
    const eixo=`rotate(${Math.atan2(dy,dx)}rad)`;
    const fim=eixo+` translateX(${dist-w}px)`;
    animar(el,[{transform:eixo+' scaleX(.03)',opacity:0},{transform:fim,opacity:1,offset:.45},{transform:fim,opacity:0}],850);
    pulso('anel',ate,cor,310);
    explodir('estrela',ate,cor,310);
  }
  function voar(tipo,de,ate,c){
    if(!de || !ate)return;
    const w=Math.min(106,innerWidth*.18),el=criar(tipo,de,w,w*1.4,tipo==='volta'?'#84ffca':'#ffc764');
    if(c){
      if(c.d.arte && typeof ARTES!=='undefined' && ARTES.has(c.d.arte))el.style.backgroundImage=`url("arte/${c.d.arte}.jpg")`;
      const nome=document.createElement('span');
      nome.textContent=c.d.nome;
      el.append(nome);
    }
    const x=ate.x-de.x,y=ate.y-de.y;
    animar(el,[{transform:'scale(.32) rotate(-18deg)',opacity:0},
      {transform:`translate(${x*.53}px,${Math.max(w*.75-de.y,y*.52-32)}px) scale(1) rotate(4deg)`,opacity:1,offset:.4},
      {opacity:1,offset:.72},{transform:`translate(${x}px,${y}px) scale(.48)`,opacity:0}],940,tipo==='compra'?ordem++*95:0);
  }
  let ordem=0;
  function registrar(tipo,d,publica){
    if(!ritmo || document.hidden || !document.body.animate)return;
    const {u,p,c,item}=d;
    if(tipo==='comprouDeck'){
      const visivel=publica?c:null;
      fila.push(()=>voar('compra',lugar(p.i)?capital(p.i):caixa($('#ar-pilha-eu'))||capital(p.i),
        visivel && caixa(elUid(c.uid)) || mao(p.i),visivel));
      return;
    }
    if(tipo==='gaeRevela'||(tipo==='resolve'&&!d.falhou&&item.c?.id==='a_eg_10')){
      const gae=tipo==='gaeRevela', i=gae?p.i:item.p;
      const alvo=gae?banco(1-i):capital(1-i);
      fila.push(()=>disparar(gae?'lanca':'sol',gae?capital(i):caixa($('#ar-luta'))||capital(i),alvo));
      return;
    }
    if(tipo==='estilhaco'||(tipo==='resolve'&&!d.falhou&&item.c?.d.estilhaco)){
      fila.push(()=>pulso('gelo',p?mao(p.i):capital(item.p),'#75edff'));
      return;
    }
    const efeito={dano:'impacto',capital:d.n>0?'cura':'impacto',cura:'cura',regenera:'cura',gelo:'gelo',quebraGelo:'gelo',
      atordoar:'estrela',barreira:'escudo',ganhaBarreira:'escudo',protege:'escudo',evolucao:'corte',
      morte:'racha',reviver:'volta'}[tipo];
    if(!efeito)return;
    const origem=u && elUid(u.uid);
    const antes=caixa(origem);
    const emCombate=origem?.closest('.ar-col');
    fila.push(()=>{
      const a=u ? ((emCombate && antes) || caixa(elUid(u.uid)) || antes || banco(u.dono)) : capital(p.i);
      if(!a)return;
      const cor={cura:'#56ffa2',gelo:'#7feaff',escudo:'#7cdeff',corte:'#ff425b',estrela:'#ffde44',impacto:'#ff702d',racha:'#ff9c44'}[efeito];
      if(efeito==='volta'){
        voar('volta',caixa($('#ar-identidade-'+lugar(p.i)+' .ar-mortos'))||capital(p.i),a,u);
        pulso('anel',a,'#7cffba',520);
        return;
      }
      if(efeito==='estrela'||efeito==='cura')return explodir(efeito,a,cor);
      pulso(efeito,a,cor);
      if(efeito==='gelo'||tipo==='barreira')explodir('gelo',a,cor,180);
      if(efeito==='racha'&&u.d.guardiaoOpala) pulso('opala',a,'#58ffd7',320);
      if(efeito==='impacto'&&d.fonte?.d?.heroi?.base==='a_th_arun'){
        pulso('anel',a,'#ffad22',100);
        pulso('impacto',a,'#ffdb5e',210);
      }
    });
  }
  function tocar(){
    ordem=0;
    for(const executar of fila.splice(0)) executar();
  }
  return {registrar,tocar,limpar,alternar,get ritmo(){return ritmo;}};
}
