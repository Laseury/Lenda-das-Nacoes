/* Lendas das Nações — sons do duelo, sintetizados com a Web Audio API (nenhum arquivo de áudio).
 * Som.tocar(nome) toca um efeito; Som.alternar() liga e desliga, e a escolha fica salva neste navegador. */

const Som = (() => {
  let ctx = null;
  let ligado = true;
  try { ligado = localStorage.getItem('ln-som') !== 'off'; } catch (e) { /* armazenamento indisponível */ }

  const audio = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  /* Um tom com envelope: frequência inicial e final, duração, forma de onda e volume. */
  function tom(a, { f = 440, f2 = f, t = 0.15, onda = 'sine', vol = 0.18, atraso = 0 }) {
    const o = a.createOscillator(), g = a.createGain();
    const ini = a.currentTime + atraso;
    o.type = onda;
    o.frequency.setValueAtTime(f, ini);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), ini + t);
    g.gain.setValueAtTime(0.0001, ini);
    g.gain.exponentialRampToValueAtTime(vol, ini + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, ini + t);
    o.connect(g).connect(a.destination);
    o.start(ini);
    o.stop(ini + t + 0.02);
  }
  /* Ruído filtrado: impactos, cartas deslizando, explosões. */
  function ruido(a, { t = 0.2, vol = 0.2, freq = 1200, q = 0.8, tipo = 'bandpass', atraso = 0 }) {
    const n = Math.floor(a.sampleRate * t);
    const buf = a.createBuffer(1, n, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf;
    fl.type = tipo; fl.frequency.value = freq; fl.Q.value = q;
    g.gain.value = vol;
    s.connect(fl).connect(g).connect(a.destination);
    s.start(a.currentTime + atraso);
  }

  // Tema original por nação. O último trecho acelera quando uma Capital fica em perigo.
  const trilha = (() => {
    const escalas=[[0,2,3,7,8,10,12],[0,2,4,7,9,12,14],[0,1,4,5,7,8,12],[0,3,5,7,10,12,15]];
    const temas={
      JP:[3,50,660,'05323120'], CN:[1,55,550,'04325431'], TH:[1,50,435,'01243532'], AU:[1,48,680,'03541230'],
      BR:[1,53,485,'02432134'], IE:[0,50,580,'02365231'], RU:[0,45,760,'36430210'], EG:[2,50,620,'01342310'],
      MA:[2,48,470,'02341231'], MN:[3,45,505,'03135320'], GR:[0,52,565,'03214632'], TR:[0,43,790,'01365421'],
      OE:[3,48,615,'03203142'], NO:[0,45,705,'01352431'], PT:[0,50,640,'34563210'], ES:[2,52,505,'02143120'],
      PE:[3,53,590,'03543210'], RM:[0,48,510,'03053432'], PG:[3,43,730,'02305310']
    };
    let tema,base,timer,passo=0,volume=24,tensa=false;
    try {const v=localStorage.getItem('ln-trilha');if(v!==null && +v>=0 && +v<=100)volume=+v;}catch{}
    function parar(){
      clearTimeout(timer);
      if(!base)return;
      const antiga=base;
      antiga.gain.setTargetAtTime(0,ctx.currentTime,.04);
      setTimeout(()=>antiga.disconnect(),220);
      base=null;
    }
    function nota(midi,dur,ganho,onda){
      const o=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime;
      o.type=onda;
      o.frequency.value=440*2**((midi-69)/12);
      env.gain.setValueAtTime(.0001,t);
      env.gain.exponentialRampToValueAtTime(ganho,t+.055);
      env.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(env).connect(base);o.start(t);o.stop(t+dur+.03);
    }
    function tocar(){
      if(!base || !tema)return;
      const [modo,raiz,tempo,frase]=temas[tema]||temas.PG;
      const escala=escalas[modo],k=passo%8,compasso=Math.floor(passo/8)%4;
      const intervalo=tempo*(tensa ? .77 : 1);
      if(ctx.state==='running'){
        const baixo=raiz-12+[0,5,3,7][compasso];
        if(k%4===0){
          nota(baixo,intervalo*.005,.17,'sine');
          nota(baixo+7,intervalo*.004,.062,'triangle');
        }
        if(k!==7 || tensa)nota(raiz+12+escala[+frase[compasso===2?7-k:k]],intervalo*.0029,.083,'triangle');
        if(tensa && k%2===0)nota(baixo-5,.29,.19,'sine');
        passo++;
      }
      timer=setTimeout(tocar,intervalo);
    }
    function atualizar(){
      if(!ligado || !volume || !tema || document.hidden)return parar();
      try{
        if(!base){
          const a=audio();if(!a)return;
          base=a.createGain();base.gain.value=0;base.connect(a.destination);
          tocar();
        }
        base.gain.setTargetAtTime(volume/100,ctx.currentTime,.1);
      }catch{parar();}
    }
    document.addEventListener('visibilitychange',atualizar);
    window.addEventListener('pagehide',parar);
    return {get volume(){return volume;}, definir(v){
      volume=Math.min(100,Math.max(0,Number(v)||0));
      try{localStorage.setItem('ln-trilha',String(volume));}catch{}
      atualizar();
    },tema(id,perigo=false){
      tensa=perigo;
      if(tema===id)return;
      tema=id;passo=0;parar();atualizar();
    },atualizar};
  })();

  const SONS = {
    clique: a => tom(a, { f: 900, f2: 700, t: 0.05, onda: 'triangle', vol: 0.06 }),
    compra: a => ruido(a, { t: 0.12, vol: 0.12, freq: 3200, q: 0.6, tipo: 'highpass' }),
    invocar: a => { tom(a, { f: 330, f2: 660, t: 0.22, onda: 'triangle', vol: 0.14 }); tom(a, { f: 495, f2: 990, t: 0.25, onda: 'sine', vol: 0.08, atraso: 0.05 }); },
    magia: a => { [660, 880, 1320].forEach((f, k) => tom(a, { f, f2: f * 1.02, t: 0.35, onda: 'sine', vol: 0.07, atraso: k * 0.06 })); },
    armadilha: a => { tom(a, { f: 220, f2: 110, t: 0.3, onda: 'sawtooth', vol: 0.09 }); ruido(a, { t: 0.15, vol: 0.12, freq: 600 }); },
    extra: a => { [392, 523, 659, 784].forEach((f, k) => tom(a, { f, t: 0.4, onda: 'triangle', vol: 0.08, atraso: k * 0.07 })); },
    efeito: a => tom(a, { f: 520, f2: 780, t: 0.18, onda: 'sine', vol: 0.09 }),
    ataque: a => { ruido(a, { t: 0.18, vol: 0.18, freq: 900, q: 0.5 }); tom(a, { f: 180, f2: 60, t: 0.2, onda: 'square', vol: 0.06 }); },
    dano: a => { tom(a, { f: 160, f2: 50, t: 0.35, onda: 'sawtooth', vol: 0.12 }); ruido(a, { t: 0.25, vol: 0.15, freq: 300, tipo: 'lowpass' }); },
    cura: a => { [523, 659, 784].forEach((f, k) => tom(a, { f, t: 0.25, onda: 'sine', vol: 0.07, atraso: k * 0.05 })); },
    destruir: a => { ruido(a, { t: 0.45, vol: 0.2, freq: 400, tipo: 'lowpass' }); tom(a, { f: 120, f2: 40, t: 0.4, onda: 'triangle', vol: 0.1 }); },
    banir: a => { tom(a, { f: 1200, f2: 2400, t: 0.4, onda: 'sine', vol: 0.06 }); ruido(a, { t: 0.4, vol: 0.06, freq: 5000, tipo: 'highpass' }); },
    moeda: a => { tom(a, { f: 1800, t: 0.08, onda: 'square', vol: 0.05 }); tom(a, { f: 2400, t: 0.3, onda: 'sine', vol: 0.06, atraso: 0.07 }); },
    dado: a => { for (let k = 0; k < 4; k++) ruido(a, { t: 0.05, vol: 0.14, freq: 1500 + k * 300, q: 2, atraso: k * 0.07 }); },
    turno: a => { tom(a, { f: 392, t: 0.18, onda: 'triangle', vol: 0.08 }); tom(a, { f: 587, t: 0.3, onda: 'triangle', vol: 0.08, atraso: 0.12 }); },
    vitoria: a => { [523, 659, 784, 1047].forEach((f, k) => tom(a, { f, t: 0.5, onda: 'triangle', vol: 0.1, atraso: k * 0.12 })); },
    derrota: a => { [392, 330, 262, 196].forEach((f, k) => tom(a, { f, f2: f * 0.97, t: 0.5, onda: 'triangle', vol: 0.09, atraso: k * 0.16 })); },
  };

  return {
    trilha,
    get ligado() { return ligado; },
    tocar(nome) {
      if (!ligado || !SONS[nome]) return;
      try { const a = audio(); if (a) SONS[nome](a); } catch (e) { /* áudio indisponível */ }
    },
    alternar() {
      ligado = !ligado;
      trilha.atualizar();
      try { localStorage.setItem('ln-som', ligado ? 'on' : 'off'); } catch (e) { /* armazenamento indisponível */ }
      if (ligado) this.tocar('clique');
      return ligado;
    },
  };
})();
