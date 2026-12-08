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
  const SERVIDORES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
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
  function conectarMqtt(url, vontade) {
    return new Promise((ok, nao) => {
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
    let minha = {}, saiu = false;
    const outros = new Map(), ouvintes = [];
    const avisa = () => setTimeout(() => { for (const f of ouvintes) try { f({}); } catch (e) { console.error(e); } }, 0);
    const publicar = () => { if (minha.papel) C.publicar(base + eu, JSON.stringify(minha)); };
    const procurar = () => C.publicar(base + 'busca', eu);
    const ligar = async c => {
      C = c;
      let confirmou = false;
      C.ouvir((topico, texto) => {
        const quem = topico.slice(base.length);
        if (quem === 'busca') {
          if (texto === eu) confirmou = true;
          else publicar();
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
        for (let n = 0; n < 4 && !confirmou && !saiu && C.aberto(); n++) {
          procurar();
          await new Promise(r => setTimeout(r, 350));
        }
        if (!confirmou || saiu || !C.aberto()) throw new Error('sem-corretor');
      } catch (e) {
        C.fechar();
        throw e;
      }
      publicar();
      C.aoCair = () => {
        if (saiu) return;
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

  async function criar(codigo, modo = 'arena') {
    const base = TOPICO(codigo, modo);
    for (const url of SERVIDORES) {
      let S;
      try {
        const eu = 'p' + aleatorio(10);
        S = await salaMqtt(await conectarMqtt(url, base + eu), base, eu);
        if (await espiar(S, 1000)) throw new Error('ocupado');
        await S.sala.presence({ papel: 'anfitriao' });
        return S;
      } catch (e) {
        if (S) await S.sala.leave();
        if (e.message === 'ocupado') throw e;
      }
    }
    throw new Error('sem-corretor');
  }
  /* Convidado: procura a sala em todos os servidores ao mesmo tempo; fica com o que tiver o anfitrião. */
  async function entrar(codigo, modo = 'arena') {
    const base = TOPICO(codigo, modo);
    const tentativas = SERVIDORES.map(async url => {
      const eu = 'p' + aleatorio(10);
      const S = await salaMqtt(await conectarMqtt(url, base + eu), base, eu);
      try {
        if (await espiar(S, 7000)) return S;
        throw new Error('sem-sala');
      } catch (e) {
        await S.sala.leave();
        throw e;
      }
    });
    /* fica com o primeiro que achar o anfitrião; os outros desistem */
    return new Promise((ok, nao) => {
      let falhas = 0, semSala = false, feito = false;
      for (const t of tentativas) t.then(S => { if (feito) { S.sala.leave(); return; } feito = true; ok(S); }, e => { if (e.message === 'sem-sala') semSala = true; if (++falhas === tentativas.length && !feito) nao(new Error(semSala ? 'sem-sala' : 'sem-corretor')); });
    });
  }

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
