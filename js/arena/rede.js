/* Lendas das Nações — Arena · REDE: o online fora do claude.ai, sem conta e sem servidor do jogo.
 *
 * Sala com código: os navegadores trocam presença e jogadas por MQTT.
 * Quem entra consulta todos os servidores e espera a resposta do anfitrião.
 *
 * Convite direto (reserva): WebRTC copiando e colando um texto, sem servidor de mensagens.
 *
 * A sala devolvida tem o mesmo jeito da sala do claude.ai (presence, peers, onPeers, leave), então a mesa usa as duas igual.
 * AR_REDE.criar(codigo)    → sala do anfitrião
 * AR_REDE.entrar(codigo)   → sala do convidado
 * AR_REDE.convite()        → { texto, aceitar(resposta) → sala }
 * AR_REDE.responder(texto) → { texto, pronto: Promise<sala> } */
const AR_REDE = (() => {
  const SERVIDORES = ['wss://mqtt.eclipseprojects.io/mqtt', 'wss://mqtt.iotbhai.io/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const TOPICO = (codigo, modo) => 'lendas-das-nacoes/' + modo + '/v2/' + codigo + '/';
  /* STUN: cada navegador descobre o próprio endereço público (só o Convite direto usa). */
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  const disponivel = () => typeof RTCPeerConnection !== 'undefined';
  const espera = (ms, msg) => new Promise((_, nao) => setTimeout(() => nao(new Error(msg)), ms));
  const aleatorio = n => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');

  /* ───── a sala: guarda a minha presença e a do outro, com o canal que estiver ligado ───── */
  function novaSala() {
    let eu = {}, outro = null, canal = null, saiu = false;
    const ouvintes = [];
    const avisa = () => setTimeout(() => { for (const f of ouvintes) try { f({}); } catch (e) { console.error(e); } }, 0);
    const envia = () => { if (canal && canal.dc.readyState === 'open') try { canal.dc.send(JSON.stringify({ p: eu })); } catch (e) { /* canal caiu */ } };
    const S = {
      aoCair: null,
      ligado: () => !!(canal && canal.dc.readyState === 'open'),
      ligar(dc, pc) {
        if (canal) S.desligar();
        canal = { dc, pc };
        const cai = () => { if (canal && canal.dc === dc) { canal = null; if (outro) { outro = null; avisa(); } try { pc.close(); } catch (e) { /* já fechou */ } if (S.aoCair && !saiu) S.aoCair(); } };
        dc.onopen = envia;
        dc.onmessage = e => { try { const m = JSON.parse(e.data); if (m.tchau) { cai(); return; } if (m.p && typeof m.p === 'object') { outro = m.p; avisa(); } } catch (x) { /* mensagem estranha: ignora */ } };
        dc.onclose = cai;
        pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') cai(); };
        if (dc.readyState === 'open') envia();
      },
      desligar() { if (!canal) return; try { canal.dc.send('{"tchau":1}'); } catch (e) { /* já fechou */ } const c = canal; canal = null; outro = null; try { c.pc.close(); } catch (e) { /* já fechou */ } avisa(); },
      sala: {
        presence: async patch => { for (const k of Object.keys(patch)) { if (patch[k] === null) delete eu[k]; else eu[k] = patch[k]; } envia(); },
        peers: () => [{ peer: 'eu', sameTab: true, isMe: true, presence: eu }].concat(outro ? [{ peer: 'rival', sameTab: false, isMe: false, presence: outro }] : []),
        onPeers: f => { ouvintes.push(f); setTimeout(() => f({}), 0); return () => { const k = ouvintes.indexOf(f); if (k >= 0) ouvintes.splice(k, 1); }; },
        leave: async () => { saiu = true; S.desligar(); if (S.fim) S.fim(); },
      },
    };
    addEventListener('pagehide', () => { if (canal) try { canal.dc.send('{"tchau":1}'); } catch (e) { /* fechando */ } });
    return S;
  }

  /* Espera o navegador juntar os endereços (sem "trickle": vai tudo de uma vez). */
  const juntarEnderecos = pc => new Promise(ok => {
    if (pc.iceGatheringState === 'complete') { ok(); return; }
    const t = setTimeout(ok, 3500);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } });
  });
  const canalAberto = (dc, ms) => new Promise((ok, nao) => {
    if (dc.readyState === 'open') { ok(); return; }
    const t = setTimeout(() => nao(new Error('sem-ligacao')), ms);
    dc.addEventListener('open', () => { clearTimeout(t); ok(); });
  });

  /* ───── cliente MQTT 3.1.1 mínimo (WebSocket) ───── */
  const enc = new TextEncoder(), dec = new TextDecoder();
  const str = t => { const b = enc.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
  const tam = n => { const r = []; do { let x = n % 128; n = Math.floor(n / 128); if (n > 0) x |= 128; r.push(x); } while (n > 0); return r; };
  const pacote = (tipo, corpo) => new Uint8Array([tipo, ...tam(corpo.length), ...corpo]);
  function conectarMqtt(url, vontade, sinal) {
    return new Promise((ok, nao) => {
      if (sinal?.aborted) { nao(new Error('sem-corretor')); return; }
      let ws;
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { nao(new Error('sem-corretor')); return; }
      ws.binaryType = 'arraybuffer';
      const t = setTimeout(() => { try { ws.close(); } catch (e) { /* nada */ } nao(new Error('sem-corretor')); }, 7000);
      let buf = new Uint8Array(0), pronto = false, bate = null, pid = 1;
      const ouvir = [], assinaturas = new Map();
      const C = {
        url, aberto: () => ws.readyState === 1,
        publicar(topico, texto) {
          if (ws.readyState === 1) ws.send(pacote(0x30, [...str(topico), ...enc.encode(texto)]));
        },
        assinar(filtro) {
          return new Promise((ok, nao) => {
            if (ws.readyState !== 1) { nao(new Error('sem-corretor')); return; }
            const id = pid++;
            const concluir = aceito => {
              clearTimeout(limite);
              assinaturas.delete(id);
              if (aceito) ok(); else nao(new Error('sem-corretor'));
            };
            const limite = setTimeout(() => concluir(false), 4000);
            assinaturas.set(id, concluir);
            ws.send(pacote(0x82, [id >> 8, id & 255, ...str(filtro), 0]));
          });
        },
        ouvir: f => ouvir.push(f),
        aoCair: null,
        fechar() { clearInterval(bate); try { if (ws.readyState === 1) ws.send(new Uint8Array([0xe0, 0])); ws.close(); } catch (e) { /* nada */ } },
      };
      sinal?.addEventListener('abort', C.fechar, { once: true });
      ws.onopen = () => {
        const id = 'ln' + aleatorio(14);
        let flags = 0x02, corpo = [...str(id)];
        if (vontade) { flags |= 0x04; corpo = [...corpo, ...str(vontade), 0, 0]; }
        ws.send(pacote(0x10, [...str('MQTT'), 4, flags, 0, 40, ...corpo]));
      };
      ws.onmessage = e => {
        const novo = new Uint8Array(e.data), junto = new Uint8Array(buf.length + novo.length);
        junto.set(buf); junto.set(novo, buf.length); buf = junto;
        for (;;) {
          if (buf.length < 2) break;
          let mult = 1, n = 0, k = 1, b;
          do { if (k >= buf.length) return; b = buf[k++]; n += (b & 127) * mult; mult *= 128; } while (b & 128);
          if (buf.length < k + n) break;
          const tipo = buf[0], corpo = buf.subarray(k, k + n);
          buf = buf.slice(k + n);
          if ((tipo & 0xf0) === 0x20) {
            clearTimeout(t);
            if (corpo[1] !== 0) { nao(new Error('sem-corretor')); ws.close(); return; }
            pronto = true;
            bate = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 20000);
            ok(C);
          } else if (tipo === 0x90) {
            const concluir = assinaturas.get((corpo[0] << 8) | corpo[1]);
            if (concluir) concluir(corpo[2] === 0);
          } else if ((tipo & 0xf0) === 0x30) {
            const lt = (corpo[0] << 8) | corpo[1];
            const topico = dec.decode(corpo.subarray(2, 2 + lt));
            const ini = 2 + lt + (((tipo >> 1) & 3) ? 2 : 0);
            const texto = dec.decode(corpo.subarray(ini));
            for (const f of ouvir) try { f(topico, texto); } catch (x) { console.error(x); }
          }
        }
      };
      ws.onerror = () => { if (!pronto) ws.close(); };
      ws.onclose = () => {
        sinal?.removeEventListener('abort', C.fechar);
        clearTimeout(t);
        clearInterval(bate);
        for (const concluir of assinaturas.values()) concluir(false);
        if (!pronto) nao(new Error('sem-corretor'));
        else if (C.aoCair) C.aoCair();
      };
    });
  }

  /* ───── a sala pelo servidor de mensagens ───── */
  async function salaMqtt(C, base, eu) {
    let minha = {}, saiu = false, ativa = false;
    const outros = new Map(), ouvintes = [];
    const avisa = () => setTimeout(() => { for (const f of ouvintes) try { f({}); } catch (e) { console.error(e); } }, 0);
    const publicar = () => { if (minha.papel) C.publicar(base + eu, JSON.stringify(minha)); };
    const procurar = () => C.publicar(base + 'busca', eu);
    const ligar = async c => {
      C = c;
      C.ouvir((topico, texto) => {
        const quem = topico.slice(base.length);
        if (quem === 'busca') {
          if (texto !== eu && !texto.startsWith('teste-')) publicar();
          return;
        }
        if (quem === eu) return;
        if (!texto) { if (outros.delete(quem)) avisa(); return; }
        if (outros.get(quem)?.texto === texto) return;
        try {
          const presenca = JSON.parse(texto);
          if (presenca?.papel === 'anfitriao' || presenca?.papel === 'convidado') {
            outros.set(quem, { texto, presenca });
            avisa();
          }
        } catch (e) { /* ignora mensagens inválidas */ }
      });
      try {
        await C.assinar(base + '+');
        if (saiu || !C.aberto()) throw new Error('sem-corretor');
      } catch (e) {
        C.fechar();
        throw e;
      }
      procurar();
      publicar();
      C.aoCair = () => {
        if (saiu || !ativa) return;
        outros.clear();
        avisa();
        reconectar();
      };
    };
    const reconectar = async () => {
      for (let n = 0; n < 12 && !saiu; n++) {
        await new Promise(r => setTimeout(r, 1500 + n * 1000));
        if (saiu) return;
        try { await ligar(await conectarMqtt(C.url, base + eu)); return; } catch (e) { /* tenta de novo */ }
      }
    };
    await ligar(C);
    return {
      sala: {
        presence: async patch => { for (const k of Object.keys(patch)) { if (patch[k] === null) delete minha[k]; else minha[k] = patch[k]; } publicar(); },
        peers: () => [{ peer: eu, sameTab: true, isMe: true, presence: minha }].concat([...outros].map(([peer, p]) => ({ peer, sameTab: false, isMe: false, presence: p.presenca }))),
        onPeers: f => { ouvintes.push(f); setTimeout(() => f({}), 0); return () => { const k = ouvintes.indexOf(f); if (k >= 0) ouvintes.splice(k, 1); }; },
        leave: async () => { saiu = true; C.publicar(base + eu, ''); C.fechar(); },
      },
      ligado: () => C.aberto(),
      ativar: () => { ativa = true; },
      procurar,
      anfitriao: () => [...outros.values()].some(p => p.presenca.papel === 'anfitriao'),
    };
  }
  async function espiar(S, ms) {
    const ate = Date.now() + ms;
    do {
      S.procurar();
      await new Promise(r => setTimeout(r, 500));
      if (!S.ligado()) throw new Error('sem-corretor');
      if (S.anfitriao()) return true;
    } while (Date.now() < ate);
    return false;
  }

  // O eco do próprio navegador não prova que outro jogador consegue entrar.
  // Antes de mostrar o código, valide ida e volta com uma segunda conexão.
  async function testarSala(C, base, sinal) {
    const teste = await conectarMqtt(C.url, null, sinal);
    const ida = 'teste-' + aleatorio(16), volta = ida + '-ok';
    let confirmou = false;
    try {
      teste.ouvir((t, msg) => { if (msg === ida) teste.publicar(t, volta); });
      C.ouvir((t, msg) => { if (t === base + 'busca' && msg === volta) confirmou = true; });
      await teste.assinar(base + 'busca');
      for (let i = 0; i < 5 && !confirmou && C.aberto() && teste.aberto(); i++) {
        C.publicar(base + 'busca', ida);
        await new Promise(r => setTimeout(r, 400));
      }
      if (!confirmou) throw new Error('sem-corretor');
    } finally { teste.fechar(); }
  }

  async function buscar(codigo, modo, criar) {
    const base = TOPICO(codigo, modo);
    const controles = SERVIDORES.map(() => new AbortController());
    const limite = setTimeout(() => controles.forEach(c => c.abort()), criar ? 10000 : 15000);
    const tentativas = SERVIDORES.map(async (url, i) => {
      const { signal } = controles[i];
      const eu = 'p' + aleatorio(10);
      const C = await conectarMqtt(url, base + eu, signal);
      try {
        const S = await salaMqtt(C, base, eu);
        if (criar) {
          await Promise.all([
            espiar(S, 1000).then(ocupado => { if (ocupado) throw new Error('ocupado'); }),
            testarSala(C, base, signal)
          ]);
          if (S.anfitriao()) throw new Error('ocupado');
        } else {
          if (!await espiar(S, 7000)) throw new Error('sem-sala');
          if (S.sala.peers().some(p => p.presence.papel === 'convidado')) throw new Error('cheia');
        }
        if (!S.ligado()) throw new Error('sem-corretor');
        return { S, i };
      } catch (e) {
        controles[i].abort();
        if (e.message === 'ocupado' || e.message === 'cheia') return { erro: e };
        throw e;
      }
    });
    let vencedor;
    try {
      vencedor = await Promise.any(tentativas);
    } catch (e) {
      const erros = e.errors.map(x => x.message);
      throw new Error(erros.includes('sem-sala') ? 'sem-sala' : 'sem-corretor');
    } finally {
      clearTimeout(limite);
      controles.forEach((c, i) => { if (i !== vencedor?.i) c.abort(); });
    }
    if (vencedor.erro) throw vencedor.erro;
    const { S } = vencedor;
    S.ativar();
    await S.sala.presence({ papel: criar ? 'anfitriao' : 'convidado' });
    return S;
  }
  const criar = (codigo, modo = 'arena') => buscar(codigo, modo, true);
  const entrar = (codigo, modo = 'arena') => buscar(codigo, modo, false);

  /* ───── Convite direto (copiar e colar) ───── */
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const deb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const comprime = async txt => {
    const bytes = new TextEncoder().encode(txt);
    if (typeof CompressionStream === 'undefined') return 'T' + b64(bytes);
    const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
    return 'Z' + b64(new Uint8Array(buf));
  };
  const descomprime = async s => {
    const bytes = deb64(s.slice(1));
    if (s[0] === 'T') return new TextDecoder().decode(bytes);
    const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return new TextDecoder().decode(buf);
  };
  /* Só o que importa da descrição: menos texto para copiar. */
  const embala = async (marca, desc) => `${marca}${await comprime(JSON.stringify({ t: desc.type, s: desc.sdp }))}`;
  const desembala = async (marca, texto) => {
    const limpo = String(texto || '').replace(/\s+/g, '');
    const k = limpo.indexOf(marca);
    if (k < 0 || !limpo) throw new Error('codigo-invalido');
    const o = JSON.parse(await descomprime(limpo.slice(k + marca.length)));
    return { type: o.t, sdp: o.s };
  };
  async function convite() {
    const pc = new RTCPeerConnection(ICE);
    const dc = pc.createDataChannel('lendas', { ordered: true });
    await pc.setLocalDescription(await pc.createOffer());
    await juntarEnderecos(pc);
    return {
      texto: await embala('LENDAS1-', pc.localDescription),
      async aceitar(resposta) {
        await pc.setRemoteDescription(await desembala('LENDAS2-', resposta));
        await canalAberto(dc, 25000);
        const S = novaSala(); S.ligar(dc, pc); return S;
      },
      cancelar() { try { pc.close(); } catch (e) { /* nada */ } },
    };
  }
  async function responder(texto) {
    const oferta = await desembala('LENDAS1-', texto);
    const pc = new RTCPeerConnection(ICE);
    const veio = new Promise(ok => { pc.ondatachannel = e => ok(e.channel); });
    await pc.setRemoteDescription(oferta);
    await pc.setLocalDescription(await pc.createAnswer());
    await juntarEnderecos(pc);
    return {
      texto: await embala('LENDAS2-', pc.localDescription),
      pronto: (async () => { const dc = await Promise.race([veio, espera(120000, 'sem-ligacao')]); await canalAberto(dc, 25000); const S = novaSala(); S.ligar(dc, pc); return S; })(),
      cancelar() { try { pc.close(); } catch (e) { /* nada */ } },
    };
  }

  return { disponivel, criar, entrar, convite, responder };
})();
