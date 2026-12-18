// node ferramentas/testar-rede.js — dois clientes isolados e um servidor MQTT simulado.
// Com --online, testa também a descoberta de uma sala temporária nos servidores públicos.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const fonte = fs.readFileSync(path.join(__dirname, '../js/arena/rede.js'), 'utf8');
const conexoes = new Set();
let rede = 'normal';

// Entrega os pacotes MQTT originais entre clientes, sem eco ao remetente.
// Simula portas bloqueadas e um segundo serviço que só devolve eco local.
class Socket {
  constructor(url, protocolo) {
    assert.equal(protocolo, 'mqtt');
    this.url = url;
    this.readyState = 0;
    conexoes.add(this);
    queueMicrotask(() => {
      if (rede === 'offline' || new URL(url).port) return this.close();
      this.readyState = 1;
      this.onopen();
    });
  }
  receber(dados) {
    queueMicrotask(() => {
      if (this.readyState === 1) this.onmessage({ data: Uint8Array.from(dados).buffer });
    });
  }
  send(bytes) {
    let pos = 1;
    while (bytes[pos++] & 128) {}
    const b = Buffer.from(bytes.slice(pos));
    const texto = i => b.toString('utf8', i + 2, i + 2 + b.readUInt16BE(i));
    if (bytes[0] === 0x10) {
      assert.equal(texto(0), 'MQTT');
      this.receber([32, 2, 0, 0]);
    } else if (bytes[0] === 0x82) {
      this.filtro = texto(2);
      this.receber([144, 3, b[0], b[1], 0]);
    } else if (bytes[0] === 0x30) {
      const topico = texto(0);
      for (const outro of conexoes) {
        if (outro.url !== this.url || !outro.filtro) continue;
        const eco = rede === 'eco' || this.url.includes('eclipseprojects');
        if (eco !== (outro === this)) continue;
        if (outro.filtro === topico || outro.filtro === topico.replace(/[^/]+$/, '+')) outro.receber(bytes);
      }
    }
  }
  close() {
    if (!conexoes.delete(this)) return;
    this.readyState = 3;
    queueMicrotask(() => this.onclose());
  }
}

function cliente(transporte = Socket) {
  return vm.runInNewContext(fonte + '\nAR_REDE', {
    WebSocket: transporte, TextEncoder, TextDecoder, AbortController, console,
    setTimeout, clearTimeout, setInterval, clearInterval
  });
}
const esperar = ms => new Promise(ok => setTimeout(ok, ms));
const rival = s => s.sala.peers().find(p => !p.isMe)?.presence;
async function testar(modo) {
  const a = await cliente().criar('br42', modo);
  assert.equal(conexoes.size, 1);
  await a.sala.presence({ deck: 'br' });
  const b = await cliente().entrar('br42', modo);
  assert.equal(conexoes.size, 2);
  assert.equal(rival(b).deck, 'br');
  await b.sala.presence({ deck: 'jp' });
  await esperar(0);
  assert.equal(rival(a).deck, 'jp');
  await assert.rejects(cliente().criar('br42', modo), /ocupado/);
  await assert.rejects(cliente().entrar('br42', modo), /cheia/);
  assert.equal(conexoes.size, 2);
  await a.sala.presence({ inicio: { semente: 123 }, msgs: [{ s: 1, texto: 'ação'.repeat(90) }] });
  await esperar(0);
  assert.equal(rival(b).inicio.semente, 123);
  assert.equal(rival(b).msgs[0].texto, 'ação'.repeat(90));
  await b.sala.presence({ ack: 1 });
  await esperar(0);
  assert.equal(rival(a).ack, 1);
  if (modo === 'arena') {
    [...conexoes][0].close();
    await esperar(1700);
    assert.equal(a.ligado(), true);
    assert.equal(rival(a).ack, 1);
  }
  await b.sala.leave();
  await esperar(0);
  assert.equal(rival(a), undefined);
  await a.sala.leave();
  assert.equal(conexoes.size, 0);
  console.log(modo, 'OK');
}
(async () => {
  await testar('arena');
  await testar('classico');
  rede = 'eco';
  await assert.rejects(cliente().criar('br42'), /sem-corretor/);
  rede = 'offline';
  await assert.rejects(cliente().criar('br42'), /sem-corretor/);
  assert.equal(conexoes.size, 0);
  console.log('Sem salas falsas e sem conexões pendentes.');
  if (process.argv.includes('--online')) {
    const codigo = require('node:crypto').randomBytes(6).toString('hex');
    const a = await cliente(WebSocket).criar(codigo);
    let b;
    try {
      await a.sala.presence({ teste: codigo });
      b = await cliente(WebSocket).entrar(codigo);
      assert.equal(rival(b).teste, codigo);
      await b.sala.presence({ ack: 42 });
      for (let i = 0; i < 30 && rival(a)?.ack !== 42; i++) await esperar(100);
      assert.equal(rival(a)?.ack, 42);
      console.log('Sala pública OK');
    } finally {
      await b?.sala.leave();
      await a.sala.leave();
    }
  }
})().catch(e => { console.error(e); process.exit(1); });
