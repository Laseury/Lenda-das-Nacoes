/* Lendas das Nações — Arena: motor do sistema Estandarte.
 *
 * Rodadas: os dois compram 1 e a Influência máxima sobe 1 (até 10). Quem tem o Estandarte pode atacar nesta rodada;
 * ele passa de mão a cada rodada. Os jogadores alternam ações (jogar 1 carta, usar o Poder do Líder, atacar ou passar);
 * dois "passar" seguidos encerram a rodada. Influência que sobra vai para a Reserva (até 3), que só paga Táticas e Segredos.
 * Combate: o atacante escolhe atacantes, o defensor escolhe 1 bloqueador para cada; depois os dois alternam Táticas
 * Rápidas até passarem; o dano é simultâneo (Golpe Rápido bate antes só no ataque; Acelerado, também na defesa). Quem não for bloqueado acerta a Capital (20 PV).
 * O dano nas unidades FICA: elas só curam com Regeneração, evolução ou efeitos de cura.
 *
 * Mecânicas de nação: Agitar (Tentáculos do Kraken crescem), Descobrir (escolher 1 entre 3 cartas da nação),
 * Saudade (Portugal conta os aliados que caíram), Fúria (cresce ao derrubar), Último Suspiro (efeito ao cair).
 *
 * Saga da Nação (decks com saga): 5 Marcos próprios da nação. Cada Marco fecha um Capítulo: uma Virada (efeito na hora)
 * e uma Lei (regra que vale até o fim). No Capítulo 3 o Líder ascende; no 5 vem o Clímax. Fôlego: a primeira vez que a
 * Capital cai a 5 ou menos, o próximo Marco conta em dobro.
 * Zona de Relíquias (3 espaços): Segredos (virados, disparam sozinhos no gatilho) e Contínuas (efeito permanente).
 * Pilha: Táticas e Poderes de Líder não resolvem na hora: o rival vê, pode responder com Táticas Rápidas (que entram
 * por cima) ou passar. Quando alguém passa com a Pilha cheia, ela resolve de cima para baixo.
 * Lendas com Feito: cumprem uma condição em campo e despertam numa forma nova.
 *
 * Troca: com o banco cheio (6), jogar uma unidade exige sacrificar um aliado (ele cai de verdade).
 * Mercado Mundial: a cada rodada, 3 cartas neutras à venda (cada um compra 1 por rodada, com Influência).
 * Oferenda Tática (1 por rodada, a partir da 3): descarte uma carta e escolha um efeito; passa a vez.
 * Troca de mão: no começo, devolve a mão e compra 1 a menos, até ficar com 3 cartas.
 * Fusão: une 2 aliados numa unidade com Ataque e Vida somados e todas as palavras-chave.
 * Campeão (Irlanda): herói que começa em campo, investe sem o Estandarte e guarda os bônus quando cai (chamarCampeao).
 * Equipamento: carta presa ao Campeão (u.equip); Gáe Bulg ascende com 13 de mana da rodada 10 em diante (p.gaeAsc).
 * Ano do Animal (China): se um deck tem roda, cada rodada é o ano de um signo (G.ano) e a lei dele vale só para os Chineses desse deck (AR_SIGNOS, api.chines).
 * Animais do ano (d.signo): +1 de Ataque, o 1º de cada rodada custa 1 a menos, e liberam a Bênção (d.bencao, 1 vez por ano: u.bencaoAno).
 * Heróis (AR_HEROIS): até 2 por deck, 3 níveis; ganham XP em campo (1 por rodada e mais com a missão), guardado em p.herois. Caiu: volta ao deck.
 * Gelo (Rússia): u.gelo tira 1 de Vida cada, sem limite. Derrete 1 por rodada. Quem cai por causa do Gelo vira um Estilhaço de Gelo
 * na mão do dono: custo 0; fere o próximo personagem jogado e desaparece; ao ser jogado, fere a Capital dele (o valor soma as quedas da rodada).
 * Pangeia: deck para quem todo Evento Mundial é bênção (api.bencao / api.sofre). Precipitar revela o próximo Evento na hora.
 * api.simular(i, fn): roda fn num clone do duelo, visto pelo jogador i (o que ele não vê é sorteado). É o que a IA usa para pensar.
 * Eventos Mundiais: a partir da rodada 3 e a cada 3 rodadas, um Evento muda as regras para os dois até o próximo.
 *
 * O motor é síncrono: cada ação valida, muda o estado e devolve true/false. A mesa (AR_MESA) e a IA (AR_IA) só chamam ações. */
const AR = (() => {
  const api = {};
  let G = null;
  let uid = 1;
  /* Os números das regras vêm de js/arena/dados/ajustes.js. */
  const A = AR_AJUSTES;
  const GINGA_MIN = A.gingaMin || 3;
  api.GINGA_MIN = GINGA_MIN;
  const CAMPO_MAX = A.campoMax, MAO_MAX = A.maoMax, CAPITAL = A.capital, INF_MAX = A.influenciaMax, RESERVA_MAX = A.reservaMax, RELIQUIAS_MAX = A.reliquiasMax, FOLEGO = A.folego;
  api.CAMPO_MAX = CAMPO_MAX;
  api.RELIQUIAS_MAX = RELIQUIAS_MAX;
  /* Zona de Relíquias: Segredos (virados) e Contínuas (efeito permanente), até 3 ao todo. */
  api.reliquias = p => p.segredos.length + p.continuas.length;
  api.estado = () => G;
  api.ouvinte = null; /* a mesa recebe eventos visuais: (tipo, dados) */
  const fx = (tipo, dados) => { if (api.ouvinte) api.ouvinte(tipo, dados); };
  api.rand = Math.random;

  let simulando = false;
  let origem = '';
  function comOrigem(nome, executar) {
    const anterior = origem;
    origem = nome;
    try { return executar(); } finally { origem = anterior; }
  }
  const log = (txt, tipo = '', meta = null) => { if (simulando) return; if (origem) txt = origem + ' · ' + txt; G.log.push({ txt, tipo, rodada: G.rodada, ...(meta||{}) }); fx('log', { txt, tipo, origem }); };
  api.log = log;
  const embaralhar = xs => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(api.rand() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
  const carta = (id, dono) => ({ uid: uid++, id, d: AR_CARTAS[id], dono });
  /* carta criada por efeito (não comprada do deck): o rival vê na mão */
  const cartaVista = (id, dono) => ({ ...carta(id, dono), publica: true });
  /* Escrituras coreanas são conhecidas e ficam fora da mão, até a ativação. */
  api.prepararEscritura = (p,id,seq) => {
    if(p.deckId!=='kr'||!AR_CARTAS[id]?.escritura)return null;
    const c={...cartaVista(id,p.i),seq};
    (p.escrituras??=[]).push(c);
    fx('escritura',{p,c});
    return c;
  };
  api.cartasDisponiveis = p => [...p.mao,...(p.escrituras||[])];

  api.oponente = p => G.jog[1 - p.i];
  api.dono = u => G.jog[u.dono];
  api.aliados = p => p.campo.slice();
  api.inimigos = p => api.oponente(p).campo.slice();
  api.todas = () => [...G.jog[0].campo, ...G.jog[1].campo];
  api.acharUnidade = id => api.todas().find(u => u.uid === id) || G.jog.map(p => p.peste).find(u => u && u.uid === id);
  api.mundo = () => (G && G.mundo ? G.mundo.id : null);
  /* Pangeia: todo Evento é bênção para ela. No Clímax, todas as Eras que ela viveu valem ao mesmo tempo. */
  api.pangeia = p => !!(p && AR_DECKS[p.deckId] && AR_DECKS[p.deckId].pangeia);
  /* Clima do Evento ativo: 'guerra', 'vida', 'ruina' ou null. */
  api.clima = () => (G && G.mundo && G.mundo.clima) || null;
  api.bencao = (p, id) => api.pangeia(p) && (api.mundo() === id || (p.todasEras && p.eras.has(id)));
  api.sofre = (p, id) => api.mundo() === id && !api.pangeia(p) && !(id === 'inverno' && AR_DECKS[p.deckId].inverno);
  api.temLei = (p, k) => !!(p && p.saga && p.saga.leis.has(k));

  /* ───────── atributos ───────── */
  api.temKw = (u, k) => {
    if (k === 'barreira' && u.barreiraGasta) return false;
    if (G && k === 'elusivo' && api.sofre(G.jog[u.dono], 'tempestade')) return false;
    if (G && k === 'furia' && (api.mundo() === 'lua' || api.bencao(G.jog[u.dono], 'lua'))) return true;
    if (u.kw.has(k) || u.kwTemp.has(k)) return true;
    if(k==='esmagar'&&u.d.mascaraEsmagar&&Dominios.solar(u))return true;
    if (k === 'furia' && G && u.romanizada && G.jog[u.dono].continuas.some(x => x.d.coliseu)) return true;
    if (k === 'drenar' && G && G.noite && (u.kw.has('vampiro') || u.kwTemp.has('vampiro'))) return true;
    if (G && G.ano && api.chines(u) && ((G.ano === 'cabra' && k === 'regenera') || (G.ano === 'boi' && k === 'robusto' && api.bloqueando(u)) || (G.ano === 'cavalo' && k === 'rapido' && api.emAtaque(u)))) return true;
    if (u.d.adapta && G && u.d.adapta[api.clima()] === k) return true;
    if (k === 'robusto' && G && api.temLei(G.jog[u.dono], 'leao') && api.vidaMax(u) >= 4) return true;
    if (u.d.tentaculo && G && k === 'vigia' && api.temLei(G.jog[u.dono], 'rasas')) return true;
    if (u.d.tentaculo && G && k === 'esmagar' && api.temLei(G.jog[u.dono], 'abismo')) return true;
    if (u.d.campeao && G && k === 'esmagar' && api.temLei(G.jog[u.dono], 'riastrad')) return true;
    if (k === 'robusto' && G && u.d.evolui && api.temLei(G.jog[u.dono], 'rei')) return true;
    return false;
  };
  api.campeao = p => p.campo.find(u => u.d.campeao) || null;
  api.emAtaque = u => !!G.combate && G.combate.pares.some(x => x.a === u);
  api.bloqueando = u => !!G.combate && G.combate.pares.some(x => x.b === u);
  api.emCombate = u => api.emAtaque(u) || api.bloqueando(u);
  // A ordem declarada é estável mesmo que um atacante saia antes dos golpes.
  api.vento = u => {
    const C=G.combate;
    if(!C || !api.emAtaque(u)) return 0;
    const i=C.ordem ? C.ordem.indexOf(u.uid) : C.pares.findIndex(x=>x.a===u);
    return i>=0 && i<2 ? (api.bencao(G.jog[u.dono],'ventos') ? 2 : api.mundo()==='ventos' ? 1 : 0) : 0;
  };
  function torneio(u) {
    const C=G.combate;
    if(!C || (C.ordem||C.pares).length!==1 || !api.emAtaque(u)) return 0;
    return api.bencao(G.jog[u.dono],'torneio') ? 3 : api.mundo()==='torneio' ? 2 : 0;
  }
  function vigor(u) {
    if(!G.combate)return 0;
    const bonus=api.bloqueando(u) ? (api.bencao(G.jog[u.dono],'paz') ? 2 : api.mundo()==='paz' ? 1 : 0) : torneio(u);
    return Math.max(0,bonus-(G.combate.gasto?.[u.uid]||0));
  }
  api.atk = u => {
    let v = u.d.atk + u.permAtk + u.tempAtk;
    if(Dominios.solar(u)&&api.emAtaque(u))v+=2;
    if(G.mare>=2&&u.d.aquatico)v++;
    if(G.mare>=3&&Horizontes.terra(u))v--;
    if (u.d.bonusAurora && G.rodada >= u.d.ataqueAPartir) v += u.d.bonusAurora;
    if (api.temSol(G.jog[u.dono])) v += solAtk(G.jog[u.dono], u);
    if (G.ciclo) v += cicloAtk(u);
    if (u.romanizada && api.temLei(G.jog[u.dono], 'legioes')) v += 1;
    if (api.temKw(u, 'procurado') && G.jog.some(q => q.i !== u.dono && api.temLei(q, 'cartazes'))) v -= 1;
    if (api.sofre(G.jog[u.dono], 'inverno')) v -= 1;
    v += api.vento(u) + torneio(u);
    if (api.temKw(u, 'ginga') && api.emAtaque(u) && G.combate.pares.filter(x => !x.a.atordoado).length >= GINGA_MIN) v += 1;
    const p = G.jog[u.dono];
    if (api.temLei(p, 'buleria') && G.combate && api.emAtaque(u)) v += 1;
    if (api.temLei(p, 'hidra')) v += 1;
    if (api.temLei(p, 'indias')) v += 1;
    if (api.temLei(p, 'rodinia')) v += 1;
    if ((u.d.signo || u.d.todosSignos) && api.temLei(p, 'jade2')) v += 1;
    if (G.ano) {
      if (api.doAno(u)) v += 1;
      if (api.chines(u)) {
        if (G.ano === 'rato' && u.d.custo <= 2) v += 1;
        if (G.ano === 'dragao' && u.d.custo >= 5) v += 2;
        if (G.ano === 'tigre' && api.emAtaque(u)) v += 1;
      }
    }
    if (u.id === 'a_br_passista' && api.temLei(p, 'comissao')) v += 1;
    if (api.temKw(u, 'desafio') && api.temLei(p, 'yu')) v += 1;
    if (api.temKw(u, 'ginga') && api.temLei(p, 'porta') && api.emAtaque(u) && G.combate.pares.filter(x => !x.a.atordoado).length >= GINGA_MIN) v += 1;
    for (const k of p.continuas) if (k.d.auraAtk) v += k.d.auraAtk(u, p);
    if (u.d.tentaculo) v += api.crescimento(p);
    if (u.equip) v += equipVale(u).atk;
    if (u.d.atkExtra) v += u.d.atkExtra(u, p);
    return Math.max(0, v);
  };
  const equipVale = u => (G.jog[u.dono].gaeAsc && u.equip.d.asc ? u.equip.d.asc : u.equip.d);
  api.gaeAtiva = u => !!(u && u.equip && G.jog[u.dono].gaeAsc);
  api.vidaMax = u => { const p = G.jog[u.dono]; return vigor(u) + (G.mare>=1&&u.d.aquatico?1:0) + (G.ciclo ? cicloVida(u) : 0) + (api.temSol(p) ? solVida(p, u) : 0) + (api.temLei(p, 'trem') ? 1 : 0) + u.d.vida + u.permVida + u.tempVida + (u.equip ? equipVale(u).vida : 0) + (api.bencao(p, 'inverno') ? 1 : 0) + (api.temLei(p, 'pantalassa') ? 1 : 0) + (api.temLei(p, 'taiga') ? 1 : 0) + ((u.d.signo || u.d.todosSignos) && api.temLei(p, 'jade4') ? 1 : 0) + (api.temLei(p, 'hipolita') ? 1 : 0) + (api.temLei(p, 'alegoria') ? 1 : 0) + (u.id === 'a_br_passista' && api.temLei(p, 'comissao') ? 1 : 0) + p.continuas.reduce((n, k) => n + (k.d.auraVida ? k.d.auraVida(u, p) : 0), 0) + (u.d.tentaculo ? api.crescimento(p) : 0); };
  api.vida = u => api.vidaMax(u) - u.dano - (u.gelo || 0);

  /* ───────── eventos: Saga, Feitos e unidades que reagem ───────── */
  function evento(tipo, dados) {
    if (!G || G.vencedor !== null) return;
    for (const p of G.jog) if (p.saga && p.saga.d.ouvir) comOrigem(p.saga.d.nome, () => p.saga.d.ouvir(p, tipo, dados));
    for (const p of G.jog) for (const k of p.continuas.slice()) if (k.d.ouvir) comOrigem(k.d.nome, () => k.d.ouvir(k, p, tipo, dados));
    for (const u of api.todas()) {
      if (!api.noCampo(u)) continue;
      if (u.d.ouvir) comOrigem(u.d.nome, () => u.d.ouvir(u, tipo, dados));
      if (!u.d.feito || !api.noCampo(u)) continue;
      const h = api.heroi(u);
      /* Herói: XP da missão, e 1 por rodada que começa em campo. Outras Lendas: Feito. */
      const ganho = u.d.feito.conta(u, tipo, dados) ? (h ? u.d.feito.peso || 1 : 1) : h && tipo === 'rodada' && u.entrou < G.rodada ? 1 : 0;
      if (ganho) {
        if (h) u.feitoN = h.prog = Math.min(u.d.feito.n, h.prog + ganho); else u.feitoN = (u.feitoN || 0) + 1;
        log(`${h ? 'XP' : 'Feito'} de ${u.d.nome}: ${u.feitoN}/${u.d.feito.n}.`, 'lider');
        fx('feitoPasso', { u });
        if (u.feitoN >= u.d.feito.n) despertar(u);
      }
    }
    for (const p of G.jog) subirCampeao(p);
  }
  /* O registro do Herói (nível e progresso) do dono desta unidade. */
  api.heroi = u => (u.d.heroi && G.jog[u.dono].herois[u.d.heroi.base]) || null;
  /* Sobe de nível: a mão e o deck acompanham; no nível 3 vem a Assinatura. */
  function subirHeroi(p, base, nivel) {
    const h = p.herois[base], H = AR_HEROIS[base];
    h.nivel = nivel; h.prog = 0;
    if (!H.campeao) {
      const d = AR_CARTAS[H.niveis[nivel - 1]], troca = x => (x.d.heroi && x.d.heroi.base === base ? { ...x, id: d.id, d } : x);
      p.mao = p.mao.map(troca); p.deck = p.deck.map(troca);
    } else if (nivel === 2) api.comprar(p, 1);
    log(`HERÓI: ${AR_CARTAS[H.niveis[nivel - 1]].nome} chega ao nível ${nivel}!`, 'lider');
    fx('heroi', { p, base, nivel });
    if (nivel === 3 && p.mao.length < MAO_MAX) { const s = cartaVista(H.assinatura, p.i); p.mao.push(s); log(`A Assinatura ${s.d.nome} vai para a mão de ${p.nome}.`, 'lider'); }
    evento('heroi', { p, base, nivel });
  }
  function subirCampeao(p) {
    const h = p.herois.a_ie_cu, u = h && h.nivel < 3 ? api.campeao(p) : null;
    if (u && api.atk(u) >= AR_HEROIS.a_ie_cu.metas[h.nivel - 1]) subirHeroi(p, 'a_ie_cu', h.nivel + 1);
  }
  const baseHeroi = x => (x.d.heroi ? x.d.heroi.base : null);
  /* Chamado do Herói: traz 1 Herói do deck para a mão. */
  api.heroisNoDeck = p => Object.keys(p.herois).filter(b => p.deck.some(x => baseHeroi(x) === b));
  function trazerHeroi(p, base) {
    const x = p.deck.find(y => baseHeroi(y) === base);
    if (!x || p.mao.length >= MAO_MAX) return;
    p.deck.splice(p.deck.indexOf(x), 1);
    p.mao.push(x);
    log(`Chamado do Herói: ${p.nome} traz ${p.ia ? 'um Herói' : x.d.nome} do deck.`, 'lider');
    fx('chamado', { p, c: x });
  }
  function chamarHeroi(p) {
    const ops = api.heroisNoDeck(p);
    if (!ops.length || p.mao.length >= MAO_MAX) return;
    if (p.ia) { trazerHeroi(p, AR_IA.melhorHeroi(p, ops)); return; }
    if (ops.length === 1) { trazerHeroi(p, ops[0]); return; }
    pender({ tipo: 'heroi', p: p.i, opcoes: ops, titulo: 'Chamado do Herói: quem atende?' });
  }
  api.escolherHeroi = (p, base) => {
    const P = G && G.pendente;
    if (!P || P.tipo !== 'heroi' || P.p !== p.i || !P.opcoes.includes(base)) return false;
    proximaPendencia();
    trazerHeroi(p, base);
    return true;
  };

  /* ───────── Ano do Animal (China) ───────── */
  const ORDEM_ANOS = () => Object.keys(AR_SIGNOS);
  api.ano = () => (G && G.ano) || null;
  api.doAno = u => !!(G && G.ano && (u.d.todosSignos || u.d.signo === G.ano));
  api.mudarAno = (id, por = null) => {
    if (!G || G.vencedor !== null) return;
    const S = AR_SIGNOS[id];
    G.ano = id;
    G.anoN++;
    log(`ANO ${S.artigo.toUpperCase()} ${S.nome.toUpperCase()} ${S.icone}: ${S.lei}. ${S.texto}`, 'mundo');
    fx('ano', { id, por });
    for (const p of G.jog.filter(daRoda)) {
      if (id === 'coelho') api.curarCapital(p, 2);
      if (id === 'porco') { p.inf += 1; p.infTeto = Math.max(p.infTeto || 0, p.maxInf + 1); }
      if (id === 'galo' && p.mao.length <= 4) comprarSeguro(p, 1);
    }
    evento('ano', { id, por });
    limpar();
  };
  const proximoAno = () => { const xs = ORDEM_ANOS(); return xs[(xs.indexOf(G.ano) + 1) % 12]; };
  api.avancarAno = p => { if (G.roda) api.mudarAno(proximoAno(), p); };
  api.girarAno = p => { if (!G.roda) return; const xs = ORDEM_ANOS(); log(`${p.nome} gira o dado do Zodíaco.`, 'mundo'); fx('girar', { p }); api.mudarAno(xs[Math.floor(api.rand() * 12)], p); };
  /* Os signos dos Animais do jogador, em campo e na mão. */
  api.signosDe = p => [...new Set([...p.campo, ...p.mao].map(x => x.d.signo).filter(Boolean))];
  function escolherEntreAnos(p, ops, titulo, depois) {
    if (p.ia) { api.mudarAno(AR_IA.melhorAno(p, ops), p); if (depois) depois(); return; }
    pender({ tipo: 'ano', p: p.i, opcoes: ops, titulo, depois });
    fx('escolherAno', { p });
  }
  api.escolherAno = (p, titulo, depois = null) => {
    if (!G || !G.roda || G.vencedor !== null) return;
    const ops = api.signosDe(p);
    if (!ops.length) { api.girarAno(p); if (depois) depois(); return; }
    escolherEntreAnos(p, ops, titulo, depois);
  };
  api.responderAno = (p, id) => {
    const P = G && G.pendente;
    if (!P || P.tipo !== 'ano' || P.p !== p.i || !P.opcoes.includes(id)) return false;
    proximaPendencia();
    api.mudarAno(id, p);
    if (G.vencedor === null && P.depois) P.depois();
    limpar();
    return true;
  };
  function anoDaRodada() {
    if (!G.roda) return;
    if (!G.ano) { const xs = ORDEM_ANOS(); api.mudarAno(xs[Math.floor(api.rand() * 12)], null); return; }
    const quem = [G.jog[G.estandarte], G.jog[1 - G.estandarte]].find(p => p.continuas.some(k => k.d.escolheAno));
    if (quem) { escolherEntreAnos(quem, [...new Set([...api.signosDe(quem), proximoAno()])], 'Templo do Céu: qual ano começa?', null); return; }
    api.mudarAno(proximoAno(), null);
  }
  /* Bênção: efeito ativo do Animal do ano, 1 vez por ano. Não passa a vez. */
  api.alvosBencao = (p, u) => (u.d.bencao.alvo ? api.alvos(p, u.d.bencao.alvo, u) : []);
  api.podeBencao = (p, u) => api.minhaVez(p) && G.fase === 'acao' && !G.pilha.length && p.campo.includes(u) && !!u.d.bencao && api.doAno(u) && u.bencaoAno !== G.anoN && (!u.d.bencao.alvo || api.alvosBencao(p, u).length > 0);
  api.usarBencao = (p, u, alvo = null) => {
    if (!api.podeBencao(p, u)) return false;
    const B = u.d.bencao;
    if (B.alvo && (!alvo || !api.alvosBencao(p, u).includes(alvo))) return false;
    u.bencaoAno = G.anoN;
    log(`Bênção de ${u.d.nome}: ${B.nome}. ${B.texto}`, 'lider');
    fx('bencao', { p, u, alvo });
    comOrigem(B.nome, () => B.efeito(u, alvo));
    limpar();
    if (G.vencedor !== null) return true;
    if (api.temLei(p, 'jade3') && p.bencaoRodada !== G.rodada && p.deck.length > 3) api.comprar(p, 1);
    p.bencaoRodada = G.rodada;
    evento('bencao', { p, u });
    return true;
  };
  api.evento = evento;
  function despertar(u) {
    const novo = AR_CARTAS[u.d.feito.vira];
    const antes = u.d.nome;
    const bonus = somarForma(u, novo);
    u.id = novo.id; u.d = novo; u.dano = 0; u.feitoN = 0;
    if (bonus) acelerar(u, false);
    log(`${antes} cumpre o Feito e desperta: ${novo.nome}!`, 'lider');
    fx('feito', { u, antes });
    if (novo.heroi && G.jog[u.dono].herois[novo.heroi.base]) subirHeroi(G.jog[u.dono], novo.heroi.base, novo.heroi.nivel);
    if (novo.grito && !novo.heroi) novo.grito(u, null);
  }

  /* ───────── Sol de Inti (Incas) ─────────
   * Decks com sol: true. A Influência é a de todo mundo (começa em 1 e cresce). O Sol começa em A.solInicial (20) e cai 1 por
   * rodada; Acelerar faz ele cair na hora. Quando chega a 0, vem o Pachakuti: o resto do deck vira o Panteão (a lista
   * panteao do deck, os deuses), você compra 2 e a Era dos Deuses dura até o fim da partida (o Sol fica em 0). */
  api.temSol = p => !!(p && p.sol !== undefined);
  api.eraDosDeuses = p => !!(p && p.deuses);
  api.profeciaOk = (p, c) => !c.d.profecia || !api.temSol(p) || p.sol <= c.d.profecia;
  function solCai(p, n, acelerou) {
    if (!api.temSol(p) || p.deuses || n <= 0 || G.vencedor !== null) return;
    p.sol = Math.max(0, p.sol - n);
    if (acelerou) log(`${p.nome} acelera o Sol: ☀️${p.sol}.`, 'saga');
    fx('sol', { p, n, acelerou: !!acelerou });
    evento('sol', { p, n, acelerou: !!acelerou });
    if (acelerou && api.temLei(p, 'qhapaq') && p.qhapaqRodada !== G.rodada) { p.qhapaqRodada = G.rodada; api.comprar(p, 1); }
    if (p.sol <= 0 && !p.deuses && G.vencedor === null) pachakuti(p);
  }
  function pachakuti(p) {
    p.deuses = true;
    const D = AR_DECKS[p.deckId];
    log(`🌀 Pachakuti! O mundo vira: começa a Era dos Deuses de ${p.nome}.`, 'saga');
    if (D.panteao) {
      p.deck = [];
      for (const [cid, n] of D.panteao) for (let k = 0; k < n; k++) p.deck.push(carta(cid, p.i));
      embaralhar(p.deck);
      log(`O deck de ${p.nome} vira o Panteão: ${p.deck.length} cartas de deuses.`, 'saga');
    }
    fx('sol', { p, n: 0, virou: true });
    evento('pachakuti', { p });
    if (G.vencedor === null) api.comprar(p, 2);
  }
  api.acelerarSol = (p, n = 1) => solCai(p, n, true);
  /* bônus das Leis da Saga Inca */
  const solAtk = (p, u) => (api.temLei(p, 'raymi') && u.d.nacao === 'PE' ? 1 : 0);
  const solVida = (p, u) => (api.temLei(p, 'machu') && u.d.nacao === 'PE' ? 1 : 0);

  /* ───────── Dia e Noite (Transilvânia) ─────────
   * Só liga quando algum deck da partida tem ciclo: true. A partida começa de Dia e vira a cada rodada. Cartas forçam a Noite
   * (ou o Dia) na hora. Vampiros: à Noite +1 de Ataque e Drenar; de Dia dormem (não atacam nem bloqueiam, mas o rival não os
   * escolhe como alvo). Servos: de Dia +1/+1. Sangue: dano de Vampiros à Capital rival à Noite, +1 por Mordida. */
  api.noite = () => !!(G && G.noite);
  api.vampiro = u => !!u && !!u.kw && (u.kw.has('vampiro') || u.kwTemp.has('vampiro'));
  api.servo = u => !!u && !!u.kw && (u.kw.has('servo') || u.kwTemp.has('servo'));
  api.dorme = u => !!(G && G.ciclo && !G.noite && api.vampiro(u));
  const cicloAtk = u => (G.noite && api.vampiro(u) ? 1 + (api.temLei(G.jog[u.dono], 'demeter') && u.d.ficha ? 1 : 0) : 0) + (!G.noite && api.servo(u) ? 1 : 0) + (G.noite && u.d.daNoite ? u.d.daNoite[0] : 0);
  const cicloVida = u => (!G.noite && api.servo(u) ? 1 : 0) + (G.noite && u.d.daNoite ? u.d.daNoite[1] : 0) + (api.vampiro(u) && api.temLei(G.jog[u.dono], 'noivas') ? 1 : 0) + (api.temLei(G.jog[u.dono], 'demeter') && u.d.ficha && api.vampiro(u) ? 1 : 0);
  /* vira o ciclo: noite = true/false. motivo aparece no diário. */
  api.virarCiclo = (noite, motivo = '') => {
    if (!G.ciclo || G.vencedor !== null) return;
    if (G.noiteEterna) noite = true;
    if (G.noite === noite) return;
    G.noite = noite;
    log(`${noite ? '🌙 Cai a Noite' : '☀️ Amanhece'}${motivo ? `: ${motivo}` : ''}.`, 'mundo');
    fx('ciclo', { noite });
    evento('ciclo', { noite });
    limpar();
  };
  api.noiteAgora = (p, motivo) => api.virarCiclo(true, motivo || (p ? p.nome : ''));
  /* Lua Cheia: a próxima virada natural não acontece (continua Noite). */
  api.prenderNoite = () => { G.luaPresa = true; };
  api.noiteEterna = () => { G.noiteEterna = true; api.virarCiclo(true, 'Noite Eterna'); };
  api.ganharSangue = (p, n) => { if (n <= 0 || !AR_DECKS[p.deckId].ciclo) return; p.sangue = (p.sangue || 0) + n; fx('sangue', { p, n }); evento('sangue', { p, n }); };
  /* o rival descarta n cartas (ele escolhe) */
  api.fazerDescartar = (p, n, titulo) => escolherMao(p, 'descartar', n, titulo || `Descarte ${n} carta(s)`);

  /* ───────── Roma: Expansão e Captura ─────────
   * Decks com captura: true. Tudo que Roma toma do rival vira 1 Província (o contador da Saga).
   * Espólio de guerra: um Romano que derruba um inimigo em combate e sobrevive leva a carta dele para a mão de Roma.
   * A carta capturada é Romanizada: unidade entra com +2/+1; Tática ou Relíquia custa 1 a menos. Ou vai ao Tesouro:
   * descarte e ganhe Influência igual à metade do custo (mínimo 1) e +1 Província.
   * Vagas de Espólio: até +3 Relíquias além das 3 normais, só para Relíquias capturadas (Fórum, Lei Vias Romanas, César ascendido). */
  api.capturador = u => !!u && !!u.d && !!AR_DECKS[G.jog[u.dono].deckId].captura && (u.d.nacao === 'RM' || !!u.romanizada);
  api.capturavel = u => !!u && !!u.d && !u.d.ficha && !u.d.heroi && !u.d.climax && !u.d.campeao && !u.d.peste && !u.d.doLider && !u.d.fusao && !u.d.deus;
  api.provincias = p => (p && p.provincias) || 0;
  api.espolios = p => [...p.segredos, ...p.continuas].filter(k => k.romanizada).length;
  api.vagasEspolio = p => (AR_DECKS[p.deckId].captura ? Math.min(3, p.continuas.filter(k => k.d.forum).length + (api.temLei(p, 'vias') ? 1 : 0) + (p.lider && p.lider.nivel >= 2 ? 1 : 0)) : 0);
  api.cabeReliquia = (p, c) => {
    const total = api.reliquias(p), teto = RELIQUIAS_MAX + api.vagasEspolio(p);
    if (c.romanizada) return total < teto;
    return [...p.segredos, ...p.continuas].filter(k => !k.romanizada).length < RELIQUIAS_MAX && total < teto;
  };
  api.ganharProvincia = (p, n = 1) => {
    if (!AR_DECKS[p.deckId].captura || n <= 0 || G.vencedor !== null) return;
    p.provincias = api.provincias(p) + n;
    fx('provincia', { p, n });
    evento('provincia', { p, n });
  };
  const valorTesouro = c => Math.max(1, Math.floor((c.d.custo || 0) / 2));
  function irAoTesouro(p, c, motivo) {
    const n = valorTesouro(c);
    p.inf += n;
    log(`🏛️ ${motivo || `${c.d.nome} vai ao Tesouro`}: ${p.nome} ganha ${n} de Influência.`, 'saga');
    fx('tesouro', { p, c, n });
    api.ganharProvincia(p, 1);
  }
  /* uma carta (pelo id) entra Romanizada na mão de Roma */
  api.capturarCarta = (q, id, motivo = 'Captura') => {
    const c = { ...cartaVista(id, q.i), romanizada: true };
    if (AR_CARTAS[id].tipo === 'unidade') q.capturadas = [...(q.capturadas || []), id];
    if (q.mao.length >= MAO_MAX) { irAoTesouro(q, c, `${motivo}: a mão está cheia e ${c.d.nome} vai ao Tesouro`); evento('captura', { p: q, c }); return null; }
    q.mao.push(c);
    log(`🦅 ${motivo}: ${c.d.nome} vai para a mão de ${q.nome}.`, 'saga');
    fx('captura', { p: q, c });
    api.ganharProvincia(q, 1);
    evento('captura', { p: q, c });
    return c;
  };
  /* marca um inimigo que vai cair: quando cair, a carta dele vai para Roma em vez do cemitério */
  api.marcarCaptura = (q, u) => { if (api.capturavel(u) && u.dono !== q.i) u.capturadaPor = q.i; };
  /* Saque: uma Relíquia do rival (Contínua ou Segredo) passa para Roma */
  api.saquear = q => {
    const r = api.oponente(q), pool = [...r.continuas, ...r.segredos];
    if (!pool.length) return false;
    const c = pool[Math.floor(api.rand() * pool.length)];
    const lista = c.d.tipo === 'segredo' ? 'segredos' : 'continuas';
    r[lista] = r[lista].filter(x => x !== c);
    const novo = { ...c, dono: q.i, romanizada: true, publica: true };
    log(`🦅 Saque: ${q.nome} toma ${c.d.tipo === 'segredo' ? 'um Segredo' : c.d.nome} de ${r.nome}.`, 'saga');
    if (api.reliquias(q) < RELIQUIAS_MAX + api.vagasEspolio(q)) { q[lista] = [...q[lista], novo]; fx('saque', { p: q, c: novo }); api.ganharProvincia(q, 1); }
    else irAoTesouro(q, novo, `Sem vaga para ${novo.d.nome}: vai ao Tesouro`);
    evento('captura', { p: q, c: novo, reliquia: true });
    return true;
  };
  /* Cativos: uma carta aleatória da mão do rival */
  api.levarCativo = q => {
    const r = api.oponente(q);
    if (!r.mao.length) return false;
    const c = r.mao[Math.floor(api.rand() * r.mao.length)];
    r.mao = r.mao.filter(x => x !== c);
    const novo = { ...c, dono: q.i, romanizada: true, publica: true };
    log(`🦅 Cativos: ${q.nome} leva uma carta da mão de ${r.nome}.`, 'saga');
    if (q.mao.length >= MAO_MAX) irAoTesouro(q, novo, `A mão está cheia: ${novo.d.nome} vai ao Tesouro`);
    else { q.mao.push(novo); fx('captura', { p: q, c: novo }); api.ganharProvincia(q, 1); }
    evento('captura', { p: q, c: novo });
    return true;
  };
  /* Tributo: tira n de Influência do rival e dá para Roma */
  api.tributo = (q, n = 1) => {
    const r = api.oponente(q), t = Math.min(n, Math.max(0, r.inf));
    if (!t) { log(`Tributo: ${r.nome} não tem Influência para pagar.`); return 0; }
    r.inf -= t; q.inf += t;
    log(`🪙 Tributo: ${r.nome} paga ${t} de Influência a ${q.nome}.`, 'saga');
    fx('tributo', { p: q, n: t });
    return t;
  };
  /* Tesouro: a carta Romanizada da mão vira Influência e Província (ação livre, na sua vez) */
  api.tesouro = (p, c) => {
    if (!api.minhaVez(p) || G.fase !== 'acao' || G.pilha.length || !c || !c.romanizada || !p.mao.includes(c)) return false;
    p.mao.splice(p.mao.indexOf(c), 1);
    irAoTesouro(p, c);
    evento('tesouro', { p, c });
    limpar();
    return true;
  };
  function jogouRomanizada(p, c) { if (c.romanizada) { fx('romanizada', { p, c }); evento('romanizada', { p, c }); } }

  /* ───────── Saga ───────── */
  api.marco = (p, id) => {
    if (!p.saga || G.vencedor !== null) return;
    const S = p.saga;
    const m = S.d.marcos.find(x => x.id === id);
    if (!m || S.feitos.has(id)) return;
    completarMarco(p, m, false);
    if (!S.d.semFolego && S.folego === 'pronto' && G.vencedor === null) {
      const prox = S.d.marcos.find(x => !S.feitos.has(x.id));
      if (prox) { S.folego = 'usado'; log(`Fôlego! O Marco conta em dobro: ${prox.nome} também se cumpre.`, 'saga'); completarMarco(p, prox, true); }
    }
  };
  function completarMarco(p, m, folego) {
    const S = p.saga;
    S.feitos.add(m.id);
    const cap = S.feitos.size;
    log(`${p.nome} cumpre ${m.nome}: Capítulo ${cap} de ${S.d.nome}.${m.lei ? ` Lei: ${m.leiTexto}` : ''}`, 'saga');
    if (m.lei) S.leis.add(m.lei);
    fx('capitulo', { p, m, cap, folego });
    if (m.virada) comOrigem(m.nome, () => m.virada(p));
    progresso(p, 'saga');
    if (cap >= S.d.marcos.length && G.vencedor === null) { log(`CLÍMAX: ${S.d.climaxNome}!`, 'saga'); fx('climax', { p }); comOrigem(S.d.climaxNome, () => S.d.climax(p)); }
    limpar();
  }
  api.capitulo = p => p.saga ? p.saga.feitos.size : 0;

  /* ───────── Agitar (Kraken) ─────────
   * Existe um só Tentáculo por jogador. Cada Agitar soma +1/+1 a ele, mesmo fora de campo: quando ele entrar, já vem
   * crescido. Invocar um Tentáculo quando já há um em campo faz o que está lá crescer (conta como Agitar 1). */
  const TENTACULO_MAX = A.tentaculoMax;
  api.crescimento = p => Math.min(TENTACULO_MAX, (p && p.agitado) || 0);
  api.TENTACULO_MAX = TENTACULO_MAX;
  api.agitar = (p, n = 1) => {
    if (!G || G.vencedor !== null || n <= 0) return;
    p.agitado = (p.agitado || 0) + n;
    log(`${p.nome} Agita ${n}: o Tentáculo tem agora +${api.crescimento(p)}/+${api.crescimento(p)}.`, 'saga');
    fx('agitar', { p, n });
    evento('agitar', { p, n, total: p.agitado });
  };
  /* ───────── Gelo (Rússia) ───────── */
  /* O Ano do Animal só vale para o dono da Roda e os Chineses dele. */
  const daRoda = p => !!AR_DECKS[p.deckId].roda;
  api.chines = u => u.d.nacao === 'CN' && daRoda(G.jog[u.dono]);
  /* Ninguém congela mais: o Gelo tira Vida. (Mantido para as cartas antigas que perguntam.) */
  api.congelada = () => false;
  api.gelar = (p, u, n = 1) => {
    if (!G || G.vencedor !== null || !u || u.d.peste || !api.noCampo(u)) return;
    const antes = u.gelo || 0;
    /* Sem limite: cada Gelo tira 1 de Vida. */
    if (n <= 0) return;
    u.gelo = antes + n;
    const k = n, congelou = false;
    log(`${u.d.nome} recebe ${k} de Gelo (-${k} de Vida).`, 'efeito');
    fx('gelo', { u, n: k });
    if (u.dono === p.i) return;
    p.frio = (p.frio || 0) + k;
    evento('gelo', { p, u, n: k, congelou });
  };
  /* ───────── Descobrir: 3 cartas da nação, escolha 1 para a mão ───────── */
  const descobrivel = (d, nacao) => d.nacao === nacao && !d.ficha && !d.climax && !d.doLider && !d.desperto && !d.assinatura && !(d.kw || []).includes('lenda') && (d.tipo === 'unidade' || d.tipo === 'tatica');
  api.descobrir = (p, filtro = () => true, titulo = 'Descubra uma carta') => {
    if (!G || G.vencedor !== null || p.mao.length >= MAO_MAX) return;
    const pool = Object.values(AR_CARTAS).filter(d => descobrivel(d, p.nacao) && filtro(d));
    const ops = [];
    while (ops.length < 3 && ops.length < pool.length) { const d = pool[Math.floor(api.rand() * pool.length)]; if (!ops.includes(d.id)) ops.push(d.id); }
    if (!ops.length) return;
    if (p.ia) { receberDescoberta(p, AR_IA.melhorDescoberta(p, ops)); return; }
    pender({ tipo: 'descobrir', p: p.i, opcoes: ops, titulo });
    fx('descobrir', { p, opcoes: ops });
  };
  function receberDescoberta(p, id) {
    const c = cartaVista(id, p.i);
    c.descoberta = true;
    p.mao.push(c);
    log(`${p.nome} descobre ${p.ia ? 'uma carta' : c.d.nome}.`, 'saga');
    evento('descobrir', { p, c });
  }
  api.escolherDescoberta = (p, id) => {
    if (!G || !G.pendente || G.pendente.p !== p.i || G.pendente.tipo !== 'descobrir' || !G.pendente.opcoes.includes(id)) return false;
    proximaPendencia();
    receberDescoberta(p, id);
    limpar();
    return true;
  };

  /* ───────── efeitos básicos ───────── */
  api.buff = (u, a, v, temp = true) => {
    if (!u || !api.noCampo(u)) return;
    if (temp) { u.tempAtk += a; u.tempVida += v; } else { u.permAtk += a; u.permVida += v; }
    log(`${u.d.nome} ganha ${a >= 0 ? '+' : ''}${a}/${v >= 0 ? '+' : ''}${v}${temp ? ' nesta rodada' : ''}.`);
    fx('buff', { u, a, v });
  };
  /* Quem golpeia antes: Golpe Rápido só quando ataca; Acelerado sempre. */
  api.golpeiaAntes = (u, atacando) => api.temKw(u, 'acelerado') || (atacando && api.temKw(u, 'rapido'));
  /* Golpe Rápido por cima de Golpe Rápido vira Acelerado. */
  function acelerar(u, temp) {
    if (api.temKw(u, 'acelerado') && (temp || u.kw.has('acelerado'))) return;
    (temp ? u.kwTemp : u.kw).add('acelerado');
    log(`${u.d.nome} fica ACELERADO${temp ? ' nesta rodada' : ''}: golpeia antes também na defesa.`, 'lider');
    fx('acelera', { u });
  }
  /* Troca de forma (evolução, despertar): se o Golpe Rápido veio de um bônus e a nova forma já o traz, acelera. */
  function somarForma(u, nova) {
    const bonus = u.kw.has('rapido') && !(u.d.kw || []).includes('rapido') && (nova.kw || []).includes('rapido');
    for (const k of nova.kw || []) u.kw.add(k);
    return bonus;
  }
  api.darKw = (u, k, temp = true) => {
    if (!u || !api.noCampo(u)) return;
    if (k === 'rapido' && api.temKw(u, 'rapido')) {
      /* Se o que ela tem é só desta rodada e o novo é permanente, guarda o permanente também. */
      const soTemp = !u.kw.has('rapido');
      if (!temp) u.kw.add('rapido');
      acelerar(u, temp || soTemp);
      return;
    }
    (temp ? u.kwTemp : u.kw).add(k);
    if (k === 'barreira') { u.barreiraGasta = false; fx('ganhaBarreira', { u }); }
    log(`${u.d.nome} ganha ${AR_KW[k].nome}${temp ? ' nesta rodada' : ''}.`);
  };
  api.atordoar = u => {
    if (!u || !api.noCampo(u)) return;
    u.atordoado = true;
    log(`${u.d.nome} está Atordoado nesta rodada.`, 'efeito');
    if (G.combate) {
      /* Atacante atordoado sai do ataque; bloqueador atordoado sai, mas o atacante segue bloqueado. */
      G.combate.pares = G.combate.pares.filter(x => x.a !== u);
      for (const x of G.combate.pares) if (x.b === u) { x.b = null; x.bloqueado = true; }
    }
    fx('atordoar', { u });
  };
  api.noCampo = u => !!u && (G.jog[u.dono].campo.includes(u) || G.jog[u.dono].peste === u);
  /* Dano em unidade: Barreira anula, Robusto tira 1. Devolve o dano causado. */
  function danoAjustado(u,n,fonte) {
    if (G.ano === 'serpente' && fonte && fonte.d && fonte.dono !== u.dono && api.chines(fonte)) n += 1;
    if ((u.gelo || 0) > 0 && api.temLei(api.oponente(G.jog[u.dono]), 'geada')) n += 1;
    if (api.temKw(u, 'procurado') && G.jog.some(q => q.i !== u.dono && api.temLei(q, 'diligencia'))) n += 1;
    if (api.temKw(u, 'robusto')) n = Math.max(0, n - 1);
    if(Dominios.guardia(u))n=Math.max(0,n-1);
    return n;
  }
  function golpeCapital(p,n,fonte) {
    if (fonte) n -= p.continuas.reduce((x, k) => x + (k.d.escudoCapital ? k.d.escudoCapital(p) : 0), 0);
    if (fonte && G.ano === 'cao' && daRoda(p)) n -= 1;
    return n;
  }
  api.dano = (u, n, fonte = null) => {
    if (!u || !api.noCampo(u) || n <= 0) return 0;
    if (api.temKw(u, 'barreira')) { u.barreiraGasta = true; log(`A Barreira de ${u.d.nome} anula o dano.`); fx('barreira', { u }); evento('barreira', { u, p: G.jog[u.dono] }); return 0; }
    n = danoAjustado(u,n,fonte);
    Dominios.guardar(u);
    if (!n) return 0;
    const absorvido=Math.min(n,vigor(u));
    if(absorvido){const gasto=G.combate.gasto ||= {}; gasto[u.uid]=(gasto[u.uid]||0)+absorvido;}
    u.dano += n-absorvido;
    log(`${u.d.nome} (${G.jog[u.dono].nome}) sofre ${n} de dano${fonte?.d?.nome ? ' de ' + fonte.d.nome : ''}. Vida restante: ${Math.max(0,api.vida(u))}.`, 'dano');
    fx('dano', { u, n, fonte });
    if (fonte && fonte.kw && api.temKw(fonte, 'drenar')) api.curarCapital(api.dono(fonte), n);
    return n;
  };
  api.danoCapital = (p, n, fonte = null) => {
    if (n <= 0 || G.vencedor !== null) return;
    const n0 = n;
    if (fonte && G.combate && G.combate.nevoa === p.i) { log(`A Névoa protege a Capital de ${p.nome}.`); fx('protege', { p, evitado: n0, tudo: true }); return; }
    n = golpeCapital(p,n,fonte);
    if (n < n0) fx('protege', { p, evitado: Math.min(n0, n0 - n), tudo: n <= 0 });
    if (n <= 0) { log(`O escudo de ${p.nome} apara o golpe na Capital.`); return; }
    p.capital -= n;
    if(p.coroa && p.capital<=0){p.coroa=false;p.capital=1;log('A Coroa de Mictlán preserva a Capital com 1 de Vida.');}
    log(`${capDe(p)} sofre ${n} de dano.`, 'dano');
    fx('capital', { p, n: -n, fonte });
    if (fonte && fonte.kw && api.temKw(fonte, 'drenar')) api.curarCapital(api.dono(fonte), n);
    if (fonte && G.ciclo && G.noite && api.vampiro(fonte) && fonte.dono !== p.i) api.ganharSangue(G.jog[fonte.dono], n);
    if (p.saga && !p.saga.d.semFolego && !p.saga.folego && p.capital <= FOLEGO && p.capital > 0) {
      p.saga.folego = 'pronto';
      log(`Fôlego de ${p.nome}: o próximo Marco da Saga conta em dobro!`, 'saga');
      fx('folego', { p });
    }
  };
  const capDe = p => (p.nome === 'Você' ? 'A sua Capital' : p.nome === 'Rival' ? 'A Capital do rival' : p.nome === 'CPU' ? 'A Capital da CPU' : `A Capital de ${p.nome}`);
  api.curarCapital = (p, n) => {
    const antes = p.capital;
    p.capital = Math.min(CAPITAL, p.capital + n);
    if (p.capital > antes) { log(`${capDe(p)} recupera ${p.capital - antes}.`, 'cura'); fx('capital', { p, n: p.capital - antes }); }
  };
  api.comprar = (p, n = 1, motivo = origem || 'Compra de carta') => {
    for (let k = 0; k < n; k++) {
      if (!p.deck.length) { fim(1 - p.i, `${p.nome} precisava comprar e o deck acabou.`); return; }
      const c = p.deck.shift();
      if (p.mao.length >= MAO_MAX) { log(`${p.nome} está com a mão cheia: ${c.d.nome} se perde.`); continue; }
      p.mao.push(c);
      log(p.nome + ' comprou 1 carta (' + p.deck.length + ' no deck).', 'compra',{rotina:/^Compra da rodada /.test(motivo),motivo});
      fx('comprouDeck', { p, c, motivo });
    }
  };
  /* Cura dano de uma unidade. */
  /* Peste (Contágio): a unidade infectada adoece no fim da rodada e passa a Peste em combate. Qualquer cura a salva. */
  api.infectar = u => {
    if (!u || !api.noCampo(u) || u.infectado || u.d.peste || api.pangeia(G.jog[u.dono])) return;
    u.infectado = true;
    log(`🦠 ${u.d.nome} pegou a Peste.`, 'mundo');
    fx('infectar', { u });
  };
  api.curar = (u, n) => {
    if (!u || !api.noCampo(u)) return;
    if (u.infectado && n > 0) { u.infectado = false; log(`${u.d.nome} se cura da Peste.`, 'cura'); fx('curaPeste', { u }); }
    if (!u.dano) return;
    const c = Math.min(u.dano, n);
    u.dano -= c;
    log(`${u.d.nome} cura ${c}.`, 'cura');
    fx('cura', { u, n: c });
  };
  /* Põe uma carta nova na mão. */
  api.paraMao = (p, id) => { if (p.mao.length < MAO_MAX) p.mao.push(cartaVista(id, p.i)); };
  /* Tira do deck para a mão a primeira carta que passa no filtro. */
  api.buscar = (p, filtro) => {
    const c = p.deck.find(x => filtro(x.d));
    if (!c || p.mao.length >= MAO_MAX) return null;
    p.deck.splice(p.deck.indexOf(c), 1);
    p.mao.push(c);
    log(`${p.nome} buscou uma carta no deck.`, 'compra');
    fx('comprouDeck', {p, c, motivo:origem || 'Busca no deck'});
    return c;
  };
  function novaUnidade(id, p) {
    const c = carta(id, p.i);
    return { ...c, permAtk: 0, permVida: 0, tempAtk: 0, tempVida: 0, dano: 0, kw: new Set(c.d.kw), kwTemp: new Set(), atordoado: false, barreiraGasta: false, entrou: G.rodada, feitoN: c.d.heroi && p.herois[c.d.heroi.base] ? p.herois[c.d.heroi.base].prog : 0 };
  }
  /* Guarda o que o Campeão conquistou e o traz de volta com isso. */
  function guardarCampeao(u, caiu = false) {
    const p = api.dono(u);
    /* Cada queda custa 1 de Ataque. */
    if (caiu) u.permAtk = Math.max(Math.min(0, u.permAtk), u.permAtk - 1);
    p.cao = { permAtk: u.permAtk, permVida: u.permVida, kw: [...u.kw] };
    if (u.equip) { p.mao.push({ ...u.equip, publica: true }); log(`${u.equip.d.nome} volta para a mão de ${p.nome}.`, 'lider'); u.equip = null; }
    log(`${u.d.nome} descansa na Pedra com +${u.permAtk}/+${u.permVida}: pode ser chamado de volta.`, 'lider');
    if (api.temLei(p, 'morrigan')) p.caoVolta = true;
  }
  api.chamarCampeao = (p, vida = null) => {
    const id = AR_DECKS[p.deckId].campeao;
    if (!id || api.campeao(p) || !G || G.vencedor !== null) return null;
    if (p.campo.length >= CAMPO_MAX) { log(`O campo de ${p.nome} está cheio: o Campeão não consegue voltar.`); return null; }
    const u = novaUnidade(id, p);
    if (p.cao) { u.permAtk = p.cao.permAtk; u.permVida = p.cao.permVida; for (const k of p.cao.kw) u.kw.add(k); }
    if (vida) u.dano = Math.max(0, api.vidaMax(u) - vida);
    p.caoVolta = false;
    if (!entrar(p, u)) return null;
    log(`${u.d.nome} volta da morte (${api.atk(u)}/${api.vida(u)})!`, 'lider');
    fx('chamar', { p, u });
    evento('invocar', { p, u });
    evento('chamar', { p, u });
    return u;
  };
  /* Só os n atacantes mais fortes (ou mais fracos) seguem; os outros recuam do combate. */
  api.recuarMenos = (n, fracos = false) => {
    if (!G.combate) return;
    const fica = G.combate.pares.map(x => x.a).sort((a, b) => (fracos ? -1 : 1) * (api.atk(b) - api.atk(a))).slice(0, n);
    for (const x of G.combate.pares) if (!fica.includes(x.a)) log(`${x.a.d.nome} recua do combate.`, 'efeito');
    G.combate.pares = G.combate.pares.filter(x => fica.includes(x.a));
  };
  /* Gáe Bulg Ascendida: o monstro que o Campeão destrói fere a Capital do dono com metade do Ataque. */
  api.gaeMatou = (u, atkVitima) => {
    if (!api.gaeAtiva(u)) return;
    const r = api.oponente(api.dono(u)), n = Math.ceil(atkVitima / 2);
    if (n > 0) { log(`Gáe Bulg Ascendida de ${api.dono(u).nome}: ${u.d.nome} derrubou um inimigo de Ataque ${atkVitima}. Metade, arredondada para cima, causa ${n} à Capital de ${r.nome}.`, 'lider'); api.danoCapital(r, n); }
  };
  /* Gáe Bulg Ascendida: ao atacar, o rival compra 1 e mostra. */
  function gaeAtaque(p) {
    const r = api.oponente(p);
    if (!r.deck.length) { api.comprar(r, 1); return; }
    const c = r.deck.shift();
    if (r.mao.length < MAO_MAX) { r.mao.push(c); fx('comprouDeck', { p:r, c, motivo:'Gáe Bulg Ascendida', publica:true }); } else log('Mão cheia: a carta revelada se perde.');
    const monstro = c.d.tipo === 'unidade';
    log(`Gáe Bulg: ${r.nome} compra e mostra ${c.d.nome} (${monstro ? 'monstro' : 'magia'}).`, 'lider');
    fx('gaeRevela', { p, r, c, monstro });
    if (monstro) {
      log(`A revelação de uma unidade destrói o campo de ${r.nome}: ${r.campo.map(u => u.d.nome).join(', ') || 'campo vazio'}.`, 'lider');
      for (const u of r.campo.slice()) u.dano = 9999;
      limpar();
    } else { log('A carta revelada não é unidade: cure metade da Capital atual de ' + p.nome + ', arredondada para baixo.', 'lider'); api.curarCapital(p, Math.floor(p.capital / 2)); }
  }
  /* 13 de mana no começo da rodada (10 de Influência + 3 de Reserva), sem o bônus do Evento, da rodada 10 em diante. */
  api.manaGae = p => Math.min(p.inf, p.maxInf) + p.reserva;
  function verGae(p) {
    if (!AR_DECKS[p.deckId].campeao || p.gaeAsc || G.rodada < 10 || api.manaGae(p) < 13) return;
    p.gaeAsc = true;
    log(`13 de mana: a Gáe Bulg de ${p.nome} ASCENDE! Cú Chulainn é enfim um herói.`, 'lider');
    fx('gaeAscende', { p });
  }
  function entrar(p, u, daMao = false) {
    if (p.campo.length + (p.vaga || 0) >= CAMPO_MAX) { log(`O campo de ${p.nome} está cheio.`); return null; }
    p.campo.push(u);
    fx('entrar', { u, daMao });
    if (api.temLei(api.oponente(p), 'neve') && !u.d.climax) api.gelar(api.oponente(p), u, 1);
    if (p.peste && !u.d.climax) { log(`A Peste atinge ${u.d.nome}.`, 'dano'); api.dano(u, 1, null); }
    if (daMao) consumirEstilhacos(p, u);
    return u;
  }
  api.invocarFicha = (p, id) => {
    if (AR_CARTAS[id].tentaculo) {
      const ja = p.campo.find(u => u.d.tentaculo);
      if (ja) { log(`Já há um Tentáculo em campo: ele cresce.`, 'saga'); api.agitar(p, 1); return ja; }
    }
    const u = entrar(p, novaUnidade(id, p));
    if (u) { log(`${p.nome} invoca ${u.d.nome}.`, 'invocar'); evento('invocar', { p, u }); }
    return u;
  };
  api.invocar = api.invocarFicha;
  api.entrarExpedicao = (p,u) => { u.entrou=G.rodada; return entrar(p,u,false); };
  api.reviver = (p,id=null,op={}) => {
    if(p.campo.length+(p.vaga||0)>=CAMPO_MAX||!p.mortos.length)return null;
    const k=id==null?p.mortos.length-1:p.mortos.lastIndexOf(id);
    if(k<0||AR_CARTAS[p.mortos[k]]?.tipo!=='unidade')return null;
    const novo=novaUnidade(p.mortos.splice(k,1)[0],p);
    if(op.vida)novo.dano=Math.max(0,api.vidaMax(novo)-op.vida);
    const u = entrar(p, novo);
    if (u) {
      log(`${u.d.nome} volta ao campo.`, 'invocar'); fx('reviver', { p, u });
      if(op.grito&&u.d.grito){log(`Grito de Guerra de ${u.d.nome} é reativado.`, 'invocar');gritoCom(p,u,u.d,escolherAlvoGrito(p,u));}
      if(op.grito)evento('invocar',{p,u});
      evento('reviver', { p, u });
    }
    return u;
  };
  api.opcoesReviver = p => p.mortos.filter(id=>AR_CARTAS[id]?.tipo==='unidade');
  api.quantidadeReviver = (p,c) => {
    const n=c.d.ressurreicao?1:c.d.repetirObras?(p.ultimas||[]).filter(i=>i===5).length:0;
    return n?Math.min(n,Math.max(0,CAMPO_MAX-p.campo.length-(p.vaga||0)),api.opcoesReviver(p).length):0;
  };
  api.escolhaReviverIA = (p,c) => {
    const valor=id=>{const d=AR_CARTAS[id];return d.atk*1.5+Math.min(2,d.vida)+(d.grito?4:0)+(d.kw||[]).length+d.custo*.3;};
    return api.opcoesReviver(p).sort((a,b)=>valor(b)-valor(a)||a.localeCompare(b)).slice(0,api.quantidadeReviver(p,c));
  };
  /* Devolve a unidade para a mão do dono (Fichas somem). */
  api.voltarMao = u => {
    if (!api.noCampo(u)) return;
    const p = api.dono(u);
    p.campo.splice(p.campo.indexOf(u), 1);
    if (G.combate) {
      G.combate.pares = G.combate.pares.filter(x => x.a !== u);
      for (const x of G.combate.pares) if (x.b === u) { x.b = null; x.bloqueado = true; }
    }
    log(`${u.d.nome} volta para a mão de ${p.nome}.`, 'efeito');
    fx('voltar', { u });
    if (u.d.campeao) guardarCampeao(u);
    else if (u.d.fusao) log(`${u.d.nome} se desfaz: a Fusão não volta para a mão.`);
    else if (!u.d.ficha && !u.d.climax && p.mao.length < MAO_MAX) {
      const c=cartaVista(u.id,p.i);
      if(u.revoltada)c.revoltada=true;
      p.mao.push(c);
    }
  };
  /* Velho Oeste: Recompensa por um Procurado que caiu. +1 de Influência na hora (pode passar do teto), compra 1 e avança a Saga. */
  function cobrarRecompensa(q, u) {
    q.ouro = (q.ouro || 0) + 1;
    q.inf += 1;
    log(`Recompensa! ${q.nome} cobra a cabeça de ${u.d.nome}: +1 de Influência e 1 carta (${q.ouro}).`, 'saga');
    fx('recompensa', { p: q, u, n: q.ouro });
    api.comprar(q, 1);
    if (api.temLei(q, 'estrela')) api.danoCapital(api.oponente(q), 1);
    evento('recompensa', { p: q, u });
  }
  /* Estilhaço de Gelo: a carta é da mão do dono de quem caiu pelo frio. As quedas da mesma rodada somam numa carta só. */
  const defEstilhaco = n => ({ ...AR_CARTAS.a_ru_lasca, valor: n, nome: `Estilhaço de Gelo (${n})`,
    texto: `Custo 0. Ao jogar: sua Capital sofre ${n} de dano. Se jogar um personagem primeiro, ele sofre ${n} de dano e este Estilhaço desaparece.` });
  api.estilhacosNaMao = p => p.mao.reduce((s, c) => s + (c.d.estilhaco ? c.d.valor || 1 : 0), 0);
  function consumirEstilhacos(p, u) {
    const dano = api.estilhacosNaMao(p);
    if (!dano) return;
    fx('quebraGelo', { p, u });
    p.mao = p.mao.filter(c => !c.d.estilhaco);
    log('Estilhaços de Gelo de ' + p.nome + ' se desfazem e causam ' + dano + ' de dano a ' + u.d.nome + '.', 'dano');
    api.dano(u, dano, null);
  }
  function darEstilhaco(p) {
    const c = p.mao.find(x => x.d.estilhaco && x.rodadaEstilhaco === G.rodada);
    /* troca por uma carta nova (não muda a antiga: a IA, quando pensa, divide as cartas da mão com o duelo de verdade) */
    if (c) { const n = (c.d.valor || 1) + 1, nova = { ...c, d: defEstilhaco(n) }; p.mao[p.mao.indexOf(c)] = nova; log(`O Estilhaço de Gelo de ${p.nome} cresce: ${n}.`, 'efeito'); fx('estilhaco', { p, n }); return; }
    if (p.mao.length >= MAO_MAX) { log(`${p.nome} está com a mão cheia: o Estilhaço de Gelo se perde.`); return; }
    const nova = cartaVista('a_ru_lasca', p.i);
    nova.d = defEstilhaco(1); nova.rodadaEstilhaco = G.rodada;
    p.mao.push(nova);
    log(`${p.nome} recebe um Estilhaço de Gelo na mão.`, 'efeito');
    fx('estilhaco', { p, n: 1 });
  }
  api.sacrificar = morrer;
  api.progredir = progresso;
  api.retirar = (u,mao=false)=>{
    const p=api.dono(u),i=p.campo.indexOf(u);
    if(i<0)return;
    p.campo.splice(i,1);
    if(mao&&!u.d.ficha&&!u.revoltada)api.paraMao(p,u.id);
    log(u.d.nome+(mao&&!u.d.ficha&&!u.revoltada?' retorna à mão.':' é banido.'));
  };
  function morrer(u) {
    const p = api.dono(u);
    const k = p.campo.indexOf(u);
    if (k < 0) return;
    if ((api.mundo() === 'renascimento' || api.bencao(p, 'renascimento')) && !u.d.ficha && p.renasce !== G.rodada) { p.renasce = G.rodada; G.renasceu = p.i; }
    p.campo.splice(k, 1);
    const eHeroi = !u.d.campeao && api.heroi(u);
    const captor = u.capturadaPor != null && u.capturadaPor !== p.i ? G.jog[u.capturadaPor] : null;
    if (u.revoltada) log(u.d.nome+" foi banida pela Revolta dos Mortos.","mundo");
    if (!u.revoltada && !captor && !u.d.ficha && !u.d.climax && !u.d.fusao && !u.d.campeao && !eHeroi) p.mortos.push(u.id);
    if (!u.revoltada && eHeroi) { p.deck.push(carta(u.id, p.i)); embaralhar(p.deck); log(`${u.d.nome} volta ao deck de ${p.nome} e guarda o nível ${u.d.heroi.nivel}.`, 'lider'); }
    log(`${u.d.nome} de ${p.nome} cai.`, 'morte');
    fx('morte', { u });
    if (!u.revoltada && captor && G.vencedor === null) api.capturarCarta(captor, u.id, 'Espólio de guerra');
    if (u.infectado && api.mundo() === 'peste') { log(`A Peste de ${u.d.nome} atinge a Capital de ${p.nome}.`, 'mundo'); api.danoCapital(p, 1); const r = api.oponente(p); if (api.pangeia(r)) api.curarCapital(r, 1); }
    if (api.temKw(u, 'procurado')) for (const q of G.jog) if (q !== p && AR_DECKS[q.deckId].recompensa) cobrarRecompensa(q, u);
    /* caiu por causa do Gelo (sem ele, ainda teria Vida): vira Estilhaço na mão do dono */
    if ((u.gelo || 0) > 0 && !u.d.peste && api.vidaMax(u) - u.dano > 0) darEstilhaco(p);
    if (u.d.campeao) guardarCampeao(u, true);
    if (AR_DECKS[p.deckId].saudade && !u.d.ficha) { p.saudade = (p.saudade || 0) + 1; log(`Saudade de ${p.nome}: ${p.saudade}.`, 'saga'); fx('saudade', { p }); }
    if (u.d.ultimo) { log(`Último Suspiro de ${u.d.nome}.`); comOrigem(u.d.nome, () => u.d.ultimo(u)); }
    if (api.temLei(p, 'acores') && !u.d.ficha) api.curarCapital(p, 1);
    if (api.temLei(p, 'cerbero') && p.cerberoRodada !== G.rodada) { p.cerberoRodada = G.rodada; log('Guardião do Hades: a queda alimenta a Capital.'); api.curarCapital(p, 2); }
    evento('morte', { u, p });
    if (G.renasceu === p.i) { G.renasceu = null; log('Renascimento: a queda traz 1 carta.'); if (api.bencao(p, 'renascimento')) api.curarCapital(p, 2); if (p.deck.length) api.comprar(p, 1); }
    dispararSegredos(p, 'morte', { u });
  }
  /* Tira do campo quem ficou sem Vida. Chamado depois de cada efeito e de cada combate. */
  function limpar() {
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (const u of api.todas()) if (api.vida(u) <= 0) { morrer(u); mudou = true; }
      for (const p of G.jog) if (p.peste && api.vida(p.peste) <= 0) { log(`A Peste de ${p.nome} foi destruída.`, 'mundo'); fx('pesteFim', { p, u: p.peste }); p.peste = null; mudou = true; }
    }
    if (G.combate) G.combate.pares = G.combate.pares.filter(x => api.noCampo(x.a)).map(x => (x.b && !api.noCampo(x.b) ? { ...x, b: null, bloqueado: true } : x));
    for (const p of G.jog) if (p.capital <= 0 && G.vencedor === null) fim(1 - p.i, `${capDe(p)} caiu.`);
  }

  /* ───────── Segredos ───────── */
  function dispararSegredos(dono, gatilho, dados) {
    if (!G || G.vencedor !== null) return;
    for (const s of dono.segredos.slice()) {
      if (s.d.gatilho !== gatilho || !dono.segredos.includes(s)) continue;
      if (s.d.cond && !s.d.cond(dono, dados)) continue;
      dono.segredos.splice(dono.segredos.indexOf(s), 1);
      log(`SEGREDO de ${dono.nome}: ${s.d.nome}! ${s.d.texto}`, 'segredo');
      fx('segredo', { p: dono, c: s });
      comOrigem(s.d.nome, () => { s.d.efeito(dono, dados); limpar(); });
      if (G.vencedor !== null) return;
    }
  }

  /* ───────── Líder ───────── */
  api.poderAtual = p => p.lider.nivel >= 2 ? p.lider.d.poder2 : p.lider.d.poder;
  function progresso(p, evento, n = 1) {
    const L = p.lider;
    if (L.nivel >= 2 || L.d.ascensao.evento !== evento) return;
    L.prog = Math.min(L.d.ascensao.alvo, L.prog + n);
    log(`Ascensão de ${L.d.nome}: ${L.prog}/${L.d.ascensao.alvo}.`, 'lider');
    if (L.prog >= L.d.ascensao.alvo) {
      L.nivel = 2;
      log(`${L.d.nome} ASCENDE! O Poder melhora e o Líder vai para a sua mão.`, 'lider');
      fx('ascensao', { p });
      if (p.mao.length < MAO_MAX) p.mao.push(cartaVista(L.d.carta, p.i));
    }
  }

  /* ───────── alvos ───────── */
  api.alvos = (p, spec, origem = null) => {
    if (!spec) return [];
    let xs = spec.quem === 'aliado' ? p.campo : spec.quem === 'inimigo' ? [...api.oponente(p).campo, ...(p.peste ? [p.peste] : [])] : api.todas();
    if (G.ciclo && !G.noite) xs = xs.filter(u => u.dono === p.i || !api.dorme(u));
    xs = xs.filter(u => !(spec.outro && u === origem));
    if (spec.filtro) xs = xs.filter(u => spec.filtro(u, p));
    return xs;
  };

  /* ───────── custos ───────── */
  const usaReserva = c => c.d.tipo === 'tatica' || c.d.tipo === 'segredo' || c.d.tipo === 'continua';
  const descontoLenda = c => c.despertar && c.despertar===G.edicaoMundo && api.mundo()==='despertar' ? c.descontoLenda : 0;
  api.custoDireto = c => Math.max(0,c.d.custoDireto-descontoLenda(c));
  api.custo = (p, c) => {
    let n = c.d.custo-descontoLenda(c);
      if (c.d.evolui) n -= p.campo.filter(u => u.d.descontoEvolucao).reduce((s, u) => s + u.d.descontoEvolucao, 0) + (api.temLei(p, 'gi') ? 1 : 0) + (p.ofertaEvolucao > 0 && p.ofertaEvolucao === G.rodada ? 1 : 0);
    if (c.d.tipo === 'tatica' && (api.temLei(p, 'solea') || api.temLei(p, 'armas')) && !p.taticasRodada) n -= 1;
    if (c.descoberta && api.temLei(p, 'bojador')) n -= 1;
    if (c.romanizada && c.d.tipo !== 'unidade') n -= 1;
    if (c.d.signo && G.ano === c.d.signo && p.nascido !== G.rodada) n -= 1;
    if (c.d.tipo === 'tatica') n += api.bencao(p, 'tempestade') ? -1 : api.mundo() === 'tempestade' ? 1 : 0;
    if (c.d.tipo === 'tatica' && p.peste) n += 1;
    return Math.max(0, n);
  };
  const pagavel = (p, c) => usaReserva(c) ? p.inf + p.reserva : p.inf;
  function pagar(p, n, tatica) {
    gastou(p, n);
    if (tatica) { const r = Math.min(p.reserva, n); p.reserva -= r; n -= r; }
    p.inf -= n;
  }
  /* Bases válidas para uma carta de evolução: a forma anterior, em campo desde antes desta rodada. */
  api.basesEvolucao = (p, c) => c.d.evolui ? p.campo.filter(u => c.d.evolui.includes(u.id) && u.entrou < G.rodada && !api.emCombate(u)) : [];

  /* Uma carta de evolução também pode ser jogada direto, sem forma base, pelo custo maior (custoDireto). */
  api.podeEvoluir = (p, c) => !!c.d.evolui && api.custo(p, c) <= p.inf && api.basesEvolucao(p, c).length > 0;
  api.podeSacrificar = p => p.campo.some(u => !api.emCombate(u));
  api.podeDireto = (p, c) => !!c.d.evolui && api.custoDireto(c) <= p.inf && (p.campo.length < CAMPO_MAX || api.podeSacrificar(p));
  /* Banco cheio: jogar esta unidade pede um sacrifício. */
  api.precisaSacrificio = (p, c) => c.d.tipo === 'unidade' && p.campo.length >= CAMPO_MAX;

  /* ───────── quem pode agir ───────── */
  api.minhaVez = p => !!G && G.vencedor === null && !G.pendente && G.vez === p.i;
  api.resposta = d => d.tipo === 'tatica' && ['rapida','instantanea'].includes(d.velocidade);
  api.podeJogar = (p, c) => {
    if (!api.minhaVez(p) || !c || !(p.mao.includes(c)||p.escrituras?.includes(c))) return false;
    const rapida = api.resposta(c.d);
    if (G.pilha.length) { if (!rapida || G.fase === 'bloqueio') return false; }
    else if (G.fase === 'janela') { if (!rapida) return false; }
    else if (G.fase !== 'acao') return false;
    if (c.d.evolui) return api.podeEvoluir(p, c) || api.podeDireto(p, c);
    if (!api.profeciaOk(p, c)) return false;
    const credito=p.deckId==='mx'?Math.min(c.d.credito||0,8-(p.divida||0)):0;
    if (api.custo(p, c) > pagavel(p, c)+credito) return false;
    if (c.d.tipo === 'unidade' && !AR_DECKS[p.deckId].soCampeao) return p.campo.length < CAMPO_MAX || api.podeSacrificar(p);
    if (c.d.tipo === 'segredo') return api.cabeReliquia(p, c) && !p.segredos.some(s => s.id === c.id);
    if (c.d.tipo === 'equipamento') { const u = api.campeao(p); return !!u && !u.equip; }
    if (c.d.tipo === 'unidade' && AR_DECKS[p.deckId].soCampeao) return false;
    if (c.d.tipo === 'continua') return api.cabeReliquia(p, c) && !p.continuas.some(s => s.id === c.id);
    if (c.d.umaPorRodada && p.limitesTatica?.[c.id] === G.rodada) return false;
    if (c.d.pode && !c.d.pode(p)) return false;
    if(c.d.ressurreicao&&!api.quantidadeReviver(p,c))return false;
    if (c.d.alvo && !c.d.alvo.opcional && !api.alvos(p, c.d.alvo).length) return false;
    return true;
  };
  // Mesmas validações do motor, em linguagem de jogador, sem experimentar a jogada.
  api.motivoCarta=(p,c)=>{
    if(!G||!p||!c)return 'Nenhuma partida ativa.';
    if(api.podeJogar(p,c))return '';
    const d=c.d,n=api.custo(p,c);
    if(G.vencedor!==null)return 'O duelo terminou.';
    if(G.pendente)return 'Conclua a escolha pendente primeiro.';
    if(G.vez!==p.i)return 'Aguarde sua vez de agir.';
    if(!p.mao.includes(c)&&!p.escrituras?.includes(c))return 'A carta não está disponível na sua mão ou nas Escrituras.';
    if(G.fase==='bloqueio')return 'Confirme os bloqueios antes de jogar cartas.';
    if((G.pilha.length||G.fase==='janela')&&!api.resposta(d))return 'Neste momento só Táticas Rápidas e Instantâneas podem responder.';
    if(!G.pilha.length&&!['acao','janela'].includes(G.fase))return 'Aguarde a fase de ações.';
    if(d.evolui){const bases=api.basesEvolucao(p,c);return (bases.length?'Evoluir custa '+n+' de Influência. ':'A forma base precisa estar em campo desde a rodada anterior. ')+'Jogar diretamente custa '+api.custoDireto(c)+'; você tem '+p.inf+'. Confira vagas no banco.';}
    if(!api.profeciaOk(p,c))return 'Profecia: o Sol deve chegar a '+d.profecia+' ou menos.';
    const saldo=pagavel(p,c),credito=p.deckId==='mx'?Math.min(d.credito||0,8-(p.divida||0)):0;
    if(n>saldo+credito)return 'Faltam '+(n-saldo-credito)+' de Influência. Custo '+n+'; disponível '+saldo+(credito?' + '+credito+' de crédito':'')+'.';
    if(d.tipo==='unidade')return AR_DECKS[p.deckId].soCampeao?'Este deck só permite seu Campeão no campo.':'Banco cheio e sem unidade elegível para sacrificar.';
    if(d.tipo==='segredo'||d.tipo==='continua')return !api.cabeReliquia(p,c)?'A zona de Relíquias está cheia.':'Uma cópia desta carta já está preparada.';
    if(d.tipo==='equipamento')return !api.campeao(p)?'O Campeão precisa estar em campo.':'O Campeão já tem um equipamento.';
    if(d.umaPorRodada&&p.limitesTatica?.[c.id]===G.rodada)return 'Este efeito já foi utilizado nesta rodada.';
    if(d.ressurreicao&&!api.quantidadeReviver(p,c))return p.campo.length>=CAMPO_MAX?'Abra uma vaga no banco para reviver.':'Não há personagem elegível no cemitério.';
    if(d.alvo&&!d.alvo.opcional&&!api.alvos(p,d.alvo).length)return 'Não há alvo válido: '+(d.alvo.quem==='aliado'?'é necessário um aliado.':d.alvo.quem==='inimigo'?'é necessário um inimigo.':'confira as exigências do efeito.');
    if(d.pode&&!d.pode(p))return 'A condição especial ainda não foi cumprida: '+d.texto;
    return 'As condições da carta ainda não foram satisfeitas.';
  };
  api.precisaAlvo = c => c.d.evolui ? { evolucao: true } : c.d.alvo || null;
  api.alvosDaCarta = (p, c) => c.d.evolui ? api.basesEvolucao(p, c) : c.d.alvo ? api.alvos(p, c.d.alvo) : [];

  /* Toda ação que não é passar zera a sequência de passes e entrega a vez ao outro. */
  function passarVez() { G.passes = 0; G.vez = 1 - G.vez; }

  /* op.sacrificio: o aliado que cai para abrir espaço quando o banco está cheio. */
  function abrirEspaco(p, c, op) {
    if (p.campo.length < CAMPO_MAX) return true;
    const sac = op && op.sacrificio;
    if (!sac || !p.campo.includes(sac) || api.emCombate(sac)) return false;
    log(`${p.nome} sacrifica ${sac.d.nome} para dar lugar a ${c.d.nome}.`, 'morte');
    fx('sacrificio', { u: sac, p });
    /* a vaga é da carta que vem: um Último Suspiro não pode ocupá-la */
    p.vaga = 1;
    morrer(sac);
    limpar();
    p.vaga = 0;
    return p.campo.length < CAMPO_MAX;
  }
  /* Grito com alvo: se o alvo for do rival, a mesa marca a unidade mirada. */
  // O jogador declara o gasto opcional ANTES da ação; a carta só o consome se resolver.
  api.opcoesRecurso=(p,d,alvo=null)=>{
    const r=d?.recurso;if(!r)return [0];
    if(r.tipo==='tinta')return Horizontes.opcoesCorrecao(p);
    const saldo=r.tipo==='ouro'?(p.moedas||0):r.tipo==='veio'?(p.auVeios?.length||0):0;
    if(r.variavel)return alvo?Array.from({length:Math.min(r.custo,saldo)+1},(_,i)=>i):[0];
    return saldo>=r.custo?[0,r.custo]:[0];
  };
  function recursoDeclarado(p,d,alvo,op){
    const xs=api.opcoesRecurso(p,d,alvo);
    const n=op?.recurso??(p.ia&&typeof AR_IA!=='undefined'&&AR_IA.recurso?AR_IA.recurso(p,d,alvo,xs):0);
    return xs.includes(n)?n:null;
  }
  const gritoCom = (p, u, d, alvo, recurso=0) => { if (alvo && alvo.kw && alvo.dono !== p.i) fx('mira', { p, u: alvo, nome: d.nome }); comOrigem(d.nome, () => d.grito(u, alvo,recurso)); };
  api.jogar = (p, c, alvo = null, alvo2 = null, op = {}) => {
    if (!api.podeJogar(p, c)) return false;
    const recurso=recursoDeclarado(p,c.d,alvo,op);
    if(recurso===null)return false;
    if(c.d.tipo==='unidade'&&c.d.recurso&&alvo&&c.d.alvo&&!api.alvos(p,c.d.alvo).includes(alvo))return false;
    const nReviver=api.quantidadeReviver(p,c);
    const reviver=nReviver?(op?.reviver??(p.ia?api.escolhaReviverIA(p,c):null)):[];
    if(nReviver){
      if(!Array.isArray(reviver)||reviver.length!==nReviver)return false;
      const disponiveis=api.opcoesReviver(p);
      for(const id of reviver){const k=disponiveis.indexOf(id);if(k<0)return false;disponiveis.splice(k,1);}
    }
    const custo = api.custo(p, c);
    if (c.d.evolui && !alvo) {
      if (!api.podeDireto(p, c)) return false;
      if (p.campo.length >= CAMPO_MAX && !(op.sacrificio && p.campo.includes(op.sacrificio) && !api.emCombate(op.sacrificio))) return false;
      if (!abrirEspaco(p, c, op)) return G.vencedor !== null;
      pagar(p, api.custoDireto(c), false);
      p.mao.splice(p.mao.indexOf(c), 1);
      const u = entrar(p, Object.assign(novaUnidade(c.id, p),{revoltada:!!c.revoltada}), true);
      log(`${p.nome} joga ${c.d.nome} direto, sem evoluir.`, 'invocar');
      if (u && c.d.grito) gritoCom(p, u, c.d, alvo2 && api.noCampo(alvo2) ? alvo2 : escolherAlvoGrito(p, u));
      if (u) evento('invocar', { p, u });
    } else if (c.d.evolui) {
      if (!api.podeEvoluir(p, c) || !api.basesEvolucao(p, c).includes(alvo)) return false;
      pagar(p, custo, false);
      p.ofertaEvolucao = 0;
      p.mao.splice(p.mao.indexOf(c), 1);
      const antes = alvo.d.nome, ataqueAntes = api.atk(alvo);
      // Os modificadores permanecem na unidade. Transfira só o ataque impresso.
      if (c.d.nacao === 'JP') alvo.permAtk += alvo.d.atk;
      const bonus = somarForma(alvo, c.d);
      alvo.id = c.id; alvo.d = c.d;
      if (bonus) acelerar(alvo, false);
      alvo.dano = 0;
      if (c.d.nacao === 'JP') log('Evolução de ' + antes + ': ' + ataqueAntes + ' + ' + c.d.atk + ' de ataque. Total em campo: ' + api.atk(alvo) + '.', 'evolucao');
      consumirEstilhacos(p, alvo);
      log(`${p.nome} evolui ${antes} em ${c.d.nome}.`, 'evolucao');
      fx('evolucao', { u: alvo });
      if (c.d.grito) gritoCom(p, alvo, c.d, alvo2 && api.noCampo(alvo2) ? alvo2 : escolherAlvoGrito(p, alvo));
      progresso(p, 'evolucao');
      evento('evoluir', { p, u: alvo });
      if (p.nacao === 'JP') { log(`Honra: ${p.nome} compra 1 carta.`); api.comprar(p, 1); }
    } else if (c.d.tipo === 'unidade') {
      if (p.campo.length >= CAMPO_MAX && !(op.sacrificio && p.campo.includes(op.sacrificio) && !api.emCombate(op.sacrificio))) return false;
      if (!abrirEspaco(p, c, op)) return G.vencedor !== null;
      const falta=Math.max(0,custo-p.inf);
      if(falta)Horizontes.divida(p,falta);
      pagar(p, custo-falta, false);
      p.mao.splice(p.mao.indexOf(c), 1);
      const u = entrar(p, Object.assign(novaUnidade(c.id, p),{revoltada:!!c.revoltada}), true);
      if (u && c.romanizada) { u.romanizada = true; u.permAtk += 2; u.permVida += 1; }
      jogouRomanizada(p, c);
      if (c.d.signo && G.ano === c.d.signo) p.nascido = G.rodada;
      log(`${p.nome} joga ${c.d.nome}.`, 'invocar');
      if (u && c.d.grito) gritoCom(p, u, c.d, alvo && api.noCampo(alvo) ? alvo : escolherAlvoGrito(p, u, true),recurso);
      if (u) evento('invocar', { p, u });
    } else if (c.d.tipo === 'equipamento') {
      pagar(p, custo, false);
      p.mao.splice(p.mao.indexOf(c), 1);
      const u = api.campeao(p);
      u.equip = c;
      log(`${p.nome} equipa ${u.d.nome} com ${p.gaeAsc && c.d.asc ? c.d.asc.nome : c.d.nome}.`, 'lider');
      fx('equipar', { p, u, c });
      evento('equipar', { p, u, c });
    } else if (c.d.tipo === 'segredo') {
      pagar(p, custo, true);
      p.mao.splice(p.mao.indexOf(c), 1);
      p.segredos.push(c);
      jogouRomanizada(p, c);
      log(`${p.nome} prepara um Segredo.`, 'segredo');
      fx('segredoPosto', { p, c });
    } else if (c.d.tipo === 'continua') {
      pagar(p, custo, true);
      p.mao.splice(p.mao.indexOf(c), 1);
      p.continuas.push(c);
      jogouRomanizada(p, c);
      log(`${p.nome} ergue ${c.d.nome} (Contínua).`, 'tatica');
      fx('continua', { p, c });
      if (c.d.aoEntrar) c.d.aoEntrar(c, p);
      evento('continua', { p, c });
    } else {
      if (c.d.alvo && !c.d.alvo.opcional && (!alvo || !api.alvos(p, c.d.alvo).includes(alvo))) return false;
      pagar(p, custo, true);
      const origemCarta=p.mao.includes(c)?p.mao:p.escrituras;
      origemCarta.splice(origemCarta.indexOf(c),1);
      if(c.d.simbolo)Horizontes.escrita(p,c.d.simbolo);
      if (c.d.umaPorRodada) (p.limitesTatica ??= {})[c.id] = G.rodada;
      p.taticasRodada = (p.taticasRodada || 0) + 1;
      jogouRomanizada(p, c);
      if (c.d.velocidade === 'instantanea') {
        log(p.nome+' usa '+c.d.nome+' instantaneamente. A prioridade continua com '+p.nome+'.','tatica');
        fx('tatica',{p,c,alvo});
        G.passes=0;
        resolverTatica(p,{tipo:'tatica',p:p.i,c,alvo,reviver,recurso});
        return true;
      }
      empilhar(p, { tipo: 'tatica', c, alvo, reviver,recurso });
      return true;
    }
    if(c.d.simbolo)Horizontes.escrita(p,c.d.simbolo);
    limpar();
    if (G.vencedor === null) passarVez();
    return true;
  };

  /* ───────── Pilha: o rival vê o efeito e pode responder ───────── */
  const nomeItem = it => it.P ? it.P.nome : it.c.d.nome;
  const CONTRAMEDIDA = Object.freeze({custo:A.contramedidaCusto??5,reserva:A.contramedidaReserva??2});
  api.CONTRAMEDIDA = CONTRAMEDIDA;
  api.motivoAnular = p => {
    if(!api.minhaVez(p))return 'Aguarde sua vez de responder.';
    if(!G.pilha.length||G.pilha.at(-1).p===p.i)return 'A Contramedida só anula um efeito rival no topo.';
    if(p.anulou===G.rodada)return 'Contramedida já usada nesta rodada.';
    if(p.reserva<CONTRAMEDIDA.reserva)return 'Contramedida exige '+CONTRAMEDIDA.custo+' de mana, incluindo pelo menos '+CONTRAMEDIDA.reserva+' de Reserva.';
    if(p.inf+p.reserva<CONTRAMEDIDA.custo)return 'Contramedida: faltam '+(CONTRAMEDIDA.custo-p.inf-p.reserva)+' de mana (custo total '+CONTRAMEDIDA.custo+').';
    return '';
  };
  api.podeAnular = p => !!p && !api.motivoAnular(p);
  api.anular = p => {
    if (!api.podeAnular(p)) return false;
    const alvo = G.pilha.at(-1);
    pagar(p,CONTRAMEDIDA.custo,true);
    p.anulou=G.rodada;
    empilhar(p,{tipo:'poder',contra:alvo.id,P:{nome:'Contramedida',especial:'Reação · uma por rodada',custo:CONTRAMEDIDA.custo,
      texto:'Anula '+nomeItem(alvo)+'. Os recursos gastos não voltam.'}});
    log(p.nome+' paga '+CONTRAMEDIDA.custo+' para tentar anular '+nomeItem(alvo)+'.','tatica');
    return true;
  };
  function resolverTatica(p,it) {
    comOrigem(it.c.d.nome, () => { it.c.d.efeito({ dono:p.i,d:it.c.d },it.alvo,it.reviver,it.recurso||0); limpar(); });
    if (G.vencedor !== null) return;
    evento('tatica',{p,c:it.c,alvo:it.alvo});
    dispararSegredos(api.oponente(p),'tatica',{p,c:it.c});
    limpar();
  }
  function empilhar(p, item) {
    if (!G.pilha.length) G.pilhaDono = p.i;
    item.p = p.i;
    item.id = uid++;
    G.pilha.push(item);
    const nome = nomeItem(item);
    log(`${p.nome} usa ${nome}${item.alvo ? ` em ${item.alvo.d.nome}` : ''}${item.recurso?(item.c?.d.recurso?.tipo==='tinta'?' (casa '+(Horizontes.desCorrecao(item.recurso).pos+1)+' → '+Horizontes.desCorrecao(item.recurso).tinta+')':' (gasto opcional: '+item.recurso+')'):''}. O rival pode responder.`, 'tatica');
    fx(item.tipo === 'poder' ? 'poder' : 'tatica', { p, c: item.c, P: item.P, alvo: item.alvo });
    if (item.alvo && item.alvo.kw && item.alvo.dono !== p.i) fx('mira', { p, u: item.alvo, nome: nome.replace('o Poder ', '') });
    fx('pilha', { p, item });
    G.passes = 0;
    G.vez = 1 - p.i;
  }
  function resolverPilha(observar=null) {
    while (G.pilha.length && G.vencedor === null) {
      const it = G.pilha.pop();
      const p = G.jog[it.p];
      let estado='resolvido';
      try {
      if (it.anulado) {
        log(G.jog[it.anulador].nome+' anulou '+nomeItem(it)+'.','tatica');
        estado='anulado';fx('resolve',{item:it,falhou:true,anulado:true});
        continue;
      }
      if (it.alvo && !api.noCampo(it.alvo)) {
        if(it.tipo==='poder'&&it.P.alvo?.opcional){log(`${it.P.nome}: o aliado saiu do campo; resolve apenas o efeito sem alvo.`);it.alvo=null;}
        else {log(`${it.tipo === 'poder' ? it.P.nome : it.c.d.nome} perde o alvo e se desfaz.`); estado='sem alvo';fx('resolve', { item: it, falhou: true }); continue;}
      }
      fx('resolve', { item: it });
      if (it.contra) {
        const alvo=G.pilha.find(x=>x.id===it.contra);
        if(alvo) { alvo.anulado=true; alvo.anulador=p.i; }
        continue;
      }
      if (it.gae) {
        comOrigem('Gáe Bulg Ascendida · ataque de Cú Chulainn',()=>gaeAtaque(p));
        continue;
      }
      if (it.tipo === 'poder') { log(`Resolve: ${it.P.nome}.`, 'lider'); comOrigem(it.P.nome, () => { it.P.efeito(p, it.alvo,it.recurso||0); limpar(); }); if (G.vencedor === null && (api.mundo() === 'festival' || api.bencao(p, 'festival'))) festivalPoder(p); continue; }
      log(`Resolve: ${it.c.d.nome}.`, 'tatica');
      resolverTatica(p,it);
      } finally { if(observar)observar(it,estado); }
    }
    if (G.vencedor !== null) return;
    G.passes = 0;
    G.vez = 1 - G.pilhaDono;
    G.pilhaDono = null;
    if (G.fase === 'reacao') {
      const ataque=G.ataquePendente;
      G.ataquePendente=null;
      prepararDefesa(G.jog[ataque.p],ataque.n,ataque.forca);
    }
  }
  /* Grito sem alvo escolhido (a IA escolhe; a mesa escolhe antes e passa o alvo). */
  function escolherAlvoGrito(p, u, soSeIA = false) {
    if (!u.d.alvo) return null;
    const xs = api.alvos(p, u.d.alvo, u);
    if (!xs.length) return null;
    if (api.escolhaGrito) { const x = api.escolhaGrito(p, u, xs); if (x !== undefined) return x; }
    return typeof AR_IA !== 'undefined' ? AR_IA.melhorAlvo(p, u.d, xs) : xs[0];
  }
  api.escolhaGrito = null;

  api.custoPoder = p => Math.max(0, api.poderAtual(p).custo - (G && G.ano === 'macaco' && daRoda(p) ? 1 : 0));
  api.usosPoder = p => p.lider.usado===G.rodada ? (p.lider.usos||1) : 0;
  api.limitePoder = p => api.mundo()==='reis'||api.bencao(p,'reis') ? 2 : 1;
  api.podePoder = p => {
    if (!api.minhaVez(p) || G.fase !== 'acao' || G.pilha.length || api.usosPoder(p)>=api.limitePoder(p)) return false;
    const P = api.poderAtual(p);
    return p.inf >= api.custoPoder(p) && (!P.pode || P.pode(p)) && (!P.alvo || P.alvo.opcional || api.alvos(p, P.alvo).length > 0);
  };
  const PESTE_GASTO = A.pesteGasto;
  api.PESTE_GASTO = PESTE_GASTO;
  /* Gasto de Influência: 5 ou mais (acumulado) dissipa a Peste do jogador. */
  function gastou(p, n) {
    if (!p.peste || n <= 0) return;
    p.peste.gasto += n;
    if (p.peste.gasto >= PESTE_GASTO) { log(`${p.nome} gastou ${PESTE_GASTO} de Influência: a Peste se dissipa.`, 'mundo'); fx('pesteFim', { p, u: p.peste }); p.peste = null; }
  }
  api.gastou = gastou;
  function nascerPeste(p, n) {
    if (!p.peste) {
      p.peste = { ...carta('a_peste', p.i), permAtk: 0, permVida: 0, tempAtk: 0, tempVida: 0, dano: 0, kw: new Set(), kwTemp: new Set(), atordoado: false, barreiraGasta: false, entrou: G.rodada, feitoN: 0, gasto: 0 };
      log(`Nasce a Peste no campo de ${p.nome}: ${n} de Vida.`, 'mundo');
    } else log(`A Peste de ${p.nome} cresce +${n} de Vida.`, 'mundo');
    p.peste.permVida += n;
    fx('peste', { p });
  }
  api.usarPoder = (p, alvo = null, op={}) => {
    if (!api.podePoder(p)) return false;
    const P = api.poderAtual(p);
    if (P.alvo && (alvo ? !api.alvos(p, P.alvo).includes(alvo) : !P.alvo.opcional)) return false;
    const recurso=recursoDeclarado(p,P,alvo,op);if(recurso===null)return false;
    const custo = api.custoPoder(p);
    p.inf -= custo;
    gastou(p, custo);
    p.lider.usos=api.usosPoder(p)+1;
    p.lider.usado = G.rodada;
    empilhar(p, { tipo: 'poder', P, alvo,recurso });
    return true;
  };

  /* ───────── combate ───────── */
  api.podeAtacar = p => api.minhaVez(p) && G.fase === 'acao' && !G.pilha.length && p.campo.some(u => api.podeSerAtacante(u));
  /* Investida do Campeão: ataca sozinho mesmo sem o Estandarte. Custa 5 de Influência; na mesma rodada, a seguinte custa 8, depois 11… */
  api.ataqueNormal = p => G.estandarte === p.i && !G.atacou;
  api.custoInvestida = p => 5 + 3 * (p.investidas || 0);
  api.podeSerAtacante = u => (!u.d.ataqueAPartir || G.rodada >= u.d.ataqueAPartir) && !u.atordoado && !api.dorme(u) && !api.congelada(u) && api.atk(u) > 0 && (api.ataqueNormal(G.jog[u.dono]) || (!!u.d.campeao && G.jog[u.dono].inf >= api.custoInvestida(G.jog[u.dono])));
  /* Cú Chulainn com o Gelo no máximo dele (2) fica Entorpecido: não Investe sozinho; só ataca com o Estandarte. */
  api.entorpecido = () => false;
  /* Quantas unidades p pode pôr num ataque. */
  api.limiteAtaque = p => {
    const r = api.oponente(p);
    let n = api.sofre(p, 'paz') ? 3 : 99;
    if (api.temLei(r, 'vau') && api.campeao(r)) n = Math.min(n, 2);
    for (const k of r.continuas) if (k.d.limiteRival) n = Math.min(n, k.d.limiteRival(r));
    return n;
  };
  api.podeBloquear = (b, a) => !b.atordoado && !api.dorme(b) && !api.congelada(b) && !api.temKw(b, 'imprudente') && (!api.temKw(a, 'elusivo') || api.temKw(b, 'elusivo') || api.temKw(b, 'vigia'));
  function encerrarCombateVazio(r) {
    G.combate = null;
    G.fase = 'acao';
    G.vez = r.i;
    G.passes = 0;
    fx('fimCombate', {});
  }
  /* desafios: { uidAtacante: unidadeInimiga } — só vale para atacantes com Desafio. */
  api.filtrarMare = xs=>{
    if(!(G.mare>=4))return xs;
    let n=0;
    return xs.filter(u=>!Horizontes.terra(u)||++n<=2);
  };
  api.atacar = (p, atacantes, desafios = {}) => {
    if (!api.podeAtacar(p)) return false;
    atacantes = [...new Set(atacantes)].filter(u => p.campo.includes(u) && api.podeSerAtacante(u));
    atacantes=api.filtrarMare(atacantes);
    const lim = api.limiteAtaque(p);
    if (atacantes.length > lim) { atacantes = atacantes.sort((a, b) => api.atk(b) - api.atk(a)).slice(0, lim); log(`Só ${lim} ${lim > 1 ? 'unidades podem' : 'unidade pode'} atacar por vez.`); }
    if (!atacantes.length) return false;
    const disponiveis = api.ouvinte ? Math.min(lim,p.campo.filter(api.podeSerAtacante).length) : 0;
    if (api.ataqueNormal(p)) G.atacou = true;
    else { const n = api.custoInvestida(p); p.inf -= n; gastou(p, n); log(`${atacantes[0].d.nome} investe sozinho (💎${n})!`, 'ataque'); p.investidas = (p.investidas || 0) + 1; }
    const r = api.oponente(p);
    const usados = new Set();
    G.combate = { atacante: p.i, ordem:atacantes.map(u=>u.uid), pares: atacantes.map(a => {
      const alvo = desafios[a.uid];
      if (alvo && api.temKw(a, 'desafio') && r.campo.includes(alvo) && !alvo.atordoado && !usados.has(alvo)) { usados.add(alvo); return { a, b: alvo, desafio: true }; }
      return { a, b: null };
    }) };
    NovasRotas.formacao(p,atacantes);
    Dominios.ataque(p,atacantes);
    log(`${p.nome} ataca com ${atacantes.map(u => u.d.nome).join(', ')}.`, 'ataque');
    if (atacantes.length >= 3) progresso(p, 'ataque3');
    if (atacantes.length >= 3 && api.temLei(p, 'javali')) { log('Lei do Javali: o ataque em bando rende 1 carta.'); api.comprar(p, 1); }
    fx('ataque', { p, quantidade:atacantes.length, disponiveis });
    /* Clímax que vence ao atacar (El Duende): declarou o ataque, a partida acaba. */
    if (atacantes.length >= GINGA_MIN) for (const u of atacantes) if (api.temKw(u, 'ginga')) api.buff(u, 0, 1, true);
    const final = atacantes.find(u => u.d.venceAoAtacar);
    if (final) { fim(p.i, final.d.venceAoAtacar); return true; }
    if (api.temLei(p, 'tormenta')) api.agitar(p, 1);
    if (atacantes.length >= 3 && api.temLei(p, 'bateria')) api.invocar(p, 'a_br_passista');
    evento('ataque', { p, atacantes });
    const forca=atacantes.reduce((x,u)=>x+api.atk(u),0);
    if (atacantes.some(u=>api.gaeAtiva(u))) {
      G.fase='reacao';
      G.ataquePendente={p:p.i,n:atacantes.length,forca};
      empilhar(p,{tipo:'poder',gae:true,P:{nome:'Gáe Bulg Ascendida',especial:'Equipamento · ataque',custo:0,
        texto:'O defensor compra e revela uma carta. Uma unidade destrói todo o campo defensor. Outra carta cura metade da Capital atual do atacante.'}});
      return true;
    }
    return prepararDefesa(p,atacantes.length,forca);
  };
  function prepararDefesa(p,n,forca) {
    const r=api.oponente(p);
    G.fase='bloqueio';
    G.vez=r.i;
    G.passes=0;
    dispararSegredos(r,'ataque',{p,n,forca});
    if (G.vencedor !== null) return true;
    if (!G.combate || !G.combate.pares.length) { log('O ataque se desfez.'); encerrarCombateVazio(r); return true; }
    /* Sem quem possa bloquear: vai direto para a janela de Táticas. */
    const ocupados = new Set(G.combate.pares.filter(x => x.b).map(x => x.b));
    const livres = r.campo.filter(b => !ocupados.has(b) && G.combate.pares.some(x => !x.b && api.podeBloquear(b, x.a)));
    if (!livres.length) abrirJanela();
    return true;
  };
  /* bloqueios: { uidAtacante: unidadeBloqueadora } */
  api.bloquear = (p, bloqueios = {}) => {
    if (!api.minhaVez(p) || G.fase !== 'bloqueio') return false;
    const usados = new Set(G.combate.pares.filter(x => x.b).map(x => x.b));
    for (const x of G.combate.pares) {
      if (x.b) continue;
      const b = bloqueios[x.a.uid];
      if (b && p.campo.includes(b) && !usados.has(b) && api.podeBloquear(b, x.a)) { x.b = b; usados.add(b); }
    }
    const n = G.combate.pares.filter(x => x.b && !x.desafio).length;
    if (api.ouvinte) {
      const opcoes = G.combate.pares.filter(x => !x.desafio && p.campo.some(b=>api.podeBloquear(b,x.a))).length;
      fx('defesa',{p,n,opcoes});
    }
    log(n ? `${p.nome} bloqueia com ${G.combate.pares.filter(x => x.b && !x.desafio).map(x => x.b.d.nome).join(', ')}.` : `${p.nome} não bloqueia.`, 'bloqueio');
    abrirJanela();
    return true;
  };
  function abrirJanela() {
    G.fase = 'janela';
    G.vez = G.combate.atacante;
    G.passes = 0;
  }
  function crescerFuria(u) { const n = api.bencao(G.jog[u.dono], 'lua') ? 2 : 1; u.permAtk += n; u.permVida += n; log(`Fúria: ${u.d.nome} cresce +${n}/+${n}.`); fx('buff', { u, a: n, v: n }); }
  // A previsão e o combate usam a mesma ordem de golpes, inclusive para Golpe Rápido.
  function trocarGolpes(x,def,ferir,capital,vida) {
    const a = x.a, b = x.b;
    if (!api.noCampo(a) || a.atordoado) return;
    if (!b) {
      if (x.bloqueado) return;
      capital(def, api.atk(a), a);
      return;
    }
    if (!api.noCampo(b)) return;
    const aRap = api.golpeiaAntes(a, true), bRap = api.golpeiaAntes(b, false);
    const golpeA = () => {
      const vidaB = vida(b), atkA = api.atk(a);
      ferir(b, atkA, a);
      if (api.temKw(a, 'esmagar') && atkA > vidaB) capital(def, atkA - vidaB, a);
    };
    const golpeB = () => ferir(a, api.atk(b), b);
    if (aRap && !bRap) { golpeA(); if (vida(b) > 0) golpeB(); }
    else if (bRap && !aRap) { golpeB(); if (vida(a) > 0) golpeA(); }
    else { const atkB = api.atk(b); golpeA(); ferir(a, atkB, b); }
  }
  // Projeta apenas os golpes públicos. Nenhum evento, segredo ou escolha é executado.
  api.preverCombate = (atacante, pares) => {
    const original = G, def = G.jog[1-atacante], vidas = new Map(), resultado = new Map();
    const pn=G.jog[atacante], alteradas=[];
    const vida = u => vidas.get(u.uid);
    let restante = def.capital, coroa=def.coroa;
    G = {...original,combate:{...original.combate,atacante,pares}};
    try {
      if(!original.combate&&pn.deckId==='vn'){
        const xs=pares.map(x=>x.a),{roles,completa}=NovasRotas.analise(xs),dragao=completa&&xs.some(u=>u.d.dragaoFormacao);
        xs.forEach((u,i)=>{alteradas.push([u,u.tempAtk,u.tempVida,u.kwTemp]);u.kwTemp=new Set(u.kwTemp);if(completa){u.tempAtk+=NovasRotas.bonusFormacao()+Number(dragao)+Number((pn.formacoes||0)===2);u.tempVida+=NovasRotas.vidaFormacao();}else if(NovasRotas.bonusPar(roles,completa,i)){u.tempAtk++;u.tempVida++;}if(i===0&&roles[i]==='vanguarda')u.tempVida+=2;if(i===0&&pn.formacaoPreparada===G.rodada){u.tempAtk++;u.tempVida++;}if(roles[i]==='flanco'&&roles[i-1]==='vanguarda')u.kwTemp.add('rapido');if(roles[i]==='retaguarda'&&roles[i-1]==='flanco')u.kwTemp.add('esmagar');});
      }
      const ginga = !original.combate && pares.length >= GINGA_MIN;
      for (const {a,b} of pares) {
        vidas.set(a.uid,api.vida(a)+(ginga && api.temKw(a,'ginga') ? 1 : 0));
        if (b) vidas.set(b.uid,api.vida(b));
      }
      for (const x of pares) {
        const {a,b} = x;
        const r = {ataque:api.atk(a),capital:0};
        const ferir = (u,n,fonte) => {
          if (n<=0 || api.temKw(u,'barreira')) return;
          const dano = danoAjustado(u,n,fonte);
          vidas.set(u.uid,Math.max(0,vida(u)-dano));
          if (fonte.dono===def.i && api.temKw(fonte,'drenar') && restante>0)
            restante=Math.min(CAPITAL,restante+dano);
        };
        trocarGolpes(x,def,ferir,(p,n,fonte)=>{
          if (G.combate.nevoa===p.i) return;
          r.capital=Math.max(0,golpeCapital(p,n,fonte));
          restante-=r.capital;
          if(coroa&&restante<=0){coroa=false;restante=1;}
        },vida);
        r.aMorre=vida(a)<=0;
        r.bMorre=!!b && vida(b)<=0;
        resultado.set(a.uid,r);
      }
      return {vidas,resultado,restante:Math.max(0,restante),capital:def.capital-restante,alvo:def};
    } finally { for(const [u,a,v,k] of alteradas){u.tempAtk=a;u.tempVida=v;u.kwTemp=k;} G=original; }
  };
  function resolverCombate() {
    const C = G.combate;
    const atac = G.jog[C.atacante], def = api.oponente(atac);
    const capAntes = def.capital;
    for (const x of C.pares) { x.atkA = api.atk(x.a); x.atkB = x.b ? api.atk(x.b) : 0; }
    fx('golpes', { pares: C.pares.slice() });
    const saques = [];
    for (const x of C.pares) trocarGolpes(x,def,api.dano,(p,n,fonte)=>{
      const antes=p.capital;api.danoCapital(p,n,fonte);
      // trocarGolpes só chama capital no ataque livre ou no excedente de Esmagar.
      if(antes>p.capital){if(api.temKw(fonte,'saquear'))saques.push([fonte,'saquear']);Dominios.atingir(fonte);}
    },api.vida);
    /* Resumo do combate para Sagas e Feitos (antes de tirar os mortos). */
    const resumo = { atacante: atac, defensor: def, danoCapital: Math.max(0, capAntes - def.capital),
      pares: C.pares.map(x => ({ a: x.a, b: x.b, atkA: x.atkA, atkB: x.atkB, desafio: !!x.desafio,
        aFerido: x.a.dano > 0, bFerido: !!x.b && x.b.dano > 0,
        aMorre: api.noCampo(x.a) && api.vida(x.a) <= 0, bMorre: !!x.b && api.noCampo(x.b) && api.vida(x.b) <= 0 })) };
    for (const x of resumo.pares) {
      if (x.b && x.bMorre && !x.aMorre && api.noCampo(x.a) && api.temKw(x.a, 'furia')) crescerFuria(x.a);
      if (x.b && x.aMorre && !x.bMorre && api.noCampo(x.b) && api.temKw(x.b, 'furia')) crescerFuria(x.b);
    }
    for(const x of resumo.pares)if(x.b && x.bMorre && !x.aMorre && api.noCampo(x.a) && api.temKw(x.a,'abordagem'))saques.push([x.a,'abordagem']);
    const duelo=resumo.pares[0];
    if(duelo?.bMorre && !duelo.aMorre && torneio(duelo.a) && atac.torneio!==G.rodada){
      atac.torneio=G.rodada;
      log('Torneio dos Campeões · '+duelo.a.d.nome+' venceu o duelo e rende uma compra.','mundo');
      comprarSeguro(atac);
    }
    G.combate = null;
    for (const x of resumo.pares) {
      if (x.b && x.bMorre && x.a.d.campeao) api.gaeMatou(x.a, x.atkB);
      if (x.b && x.aMorre && x.b.d.campeao) api.gaeMatou(x.b, x.atkA);
    }
    for (const x of resumo.pares) {
      if (!x.b) continue;
      if (x.bMorre && api.capturador(x.a) && (!x.aMorre || x.a.conquista === G.rodada || x.a.d.sempreCaptura)) api.marcarCaptura(G.jog[x.a.dono], x.b);
      if (x.aMorre && api.capturador(x.b) && (!x.bMorre || x.b.conquista === G.rodada || x.b.d.sempreCaptura)) api.marcarCaptura(G.jog[x.b.dono], x.a);
    }
    if (api.mundo() === 'peste') for (const x of resumo.pares) {
      if (!x.b) continue;
      if (x.a.infectado && !x.bMorre) api.infectar(x.b);
      else if (x.b.infectado && !x.aMorre) api.infectar(x.a);
    }
    if (G.ciclo && G.noite) for (const x of resumo.pares) {
      const par = x.b && x.bMorre && !x.aMorre ? [x.a, x.b] : x.b && x.aMorre && !x.bMorre ? [x.b, x.a] : null;
      if (!par || !api.vampiro(par[0]) || par[1].d.ficha || par[1].d.peste) continue;
      const q = G.jog[par[0].dono];
      if (!AR_DECKS[q.deckId].ciclo) continue;
      log(`Mordida! ${par[1].d.nome} se levanta como Cria da Noite.`, 'saga');
      fx('mordida', { p: q, u: par[1] });
      x.mordida = true;
      mordidas.push(q);
    }
    limpar();
    for (const q of mordidas.splice(0)) { if (q.campo.length < CAMPO_MAX) api.invocarFicha(q, 'a_dr_cria'); api.ganharSangue(q, 1); }
    if (G.vencedor !== null) return;
    for(const [u,tipo] of saques){if(Piratas.saquear(u,tipo))progresso(api.dono(u),'saque');}
    evento('combate', resumo);
    limpar();
    if (G.vencedor !== null) return;
    G.fase = 'acao';
    G.vez = def.i;
    G.passes = 0;
    fx('fimCombate', {});
  }

  api.podePassar = p => api.minhaVez(p) && (!!G.pilha.length || G.fase === 'acao' || G.fase === 'janela');
  api.passar = p => {
    if (!api.podePassar(p)) return false;
    if (G.pilha.length) { log(`${p.nome} deixa resolver.`); resolverPilha(); return true; }
    G.passes++;
    if (G.fase === 'janela') {
      if (G.passes >= 2) { log('As Táticas acabaram: golpes!', 'combate'); resolverCombate(); }
      else G.vez = 1 - G.vez;
      return true;
    }
    log(`${p.nome} passa.`);
    if (G.passes >= 2) fimRodada();
    else G.vez = 1 - G.vez;
    return true;
  };

  /* ───────── rodadas ───────── */
  function fimRodada() {
    for(const u of api.todas())if(u.efemero)morrer(u);
    limpar();
    if(G.vencedor!==null)return;
    for (const p of G.jog) if (api.temLei(p, 'fandango')) { log('Fandango: o compás fere a Capital rival.'); api.danoCapital(api.oponente(p), 1); }
    if (api.mundo() === 'peste') {
      const inf = api.todas().filter(u => u.infectado);
      if (inf.length) log('Peste: as unidades infectadas adoecem.', 'mundo');
      for (const u of inf) api.dano(u, 1, null);
      limpar();
      if (G.vencedor !== null) return;
    }
    for (const p of G.jog) if (api.bencao(p, 'peste')) for (const u of p.campo) api.curar(u, 1);
    if (G.mundo) for (const p of G.jog) if (api.pangeia(p)) viverEra(p);
    if (G.vencedor !== null) return;
    for (const u of api.todas()) {
      if (u.dano && api.temKw(u, 'regenera')) { log(`${u.d.nome} se regenera.`, 'cura'); u.dano = 0; fx('regenera', { u }); }
      u.tempAtk = 0; u.tempVida = 0; u.kwTemp.clear(); u.atordoado = false; u.barreiraGasta = false;
      if (u.gelo && !api.temLei(api.oponente(G.jog[u.dono]), 'permafrost')) u.gelo -= 1;
    }
    for (const p of G.jog) p.reserva = Math.min(RESERVA_MAX, p.reserva + p.inf);
    limpar();
    for (const p of G.jog) if (G.vencedor === null && api.temLei(p, 'coricancha')) { log('O Templo de Ouro queima a Capital rival.', 'saga'); api.danoCapital(api.oponente(p), 1); }
    if (G.vencedor === null) evento('fimRodada', {});
    if (G.vencedor === null) novaRodada();
  }
  /* Pangeia: cada rodada que termina sob um Evento é uma Era do Clima dele. */
  function viverEra(p) {
    const c = G.mundo.clima;
    p.eras.add(G.mundo.id);
    const passo=p.erasClima[c]===0 ? 2 : 1;
    p.erasN+=passo;
    p.erasClima = { ...p.erasClima, [c]: p.erasClima[c] + passo };
    if(passo===2) log('Pangeia · Primeiro contato com '+AR_CLIMAS[c].nome+' concede 1 Era extra à Saga.','saga');
    log(`${p.nome} vive uma Era de ${AR_CLIMAS[c].nome} (${p.erasN} ao todo).`, 'saga');
    fx('era', { p, c });
    evento('era', { p, c });
  }
  function novaRodada() {
    G.rodada++;
    G.estandarte = G.rodada === 1 ? G.estandarte : 1 - G.estandarte;
    G.atacou = false;
    G.fase = 'acao';
    G.passes = 0;
    G.vez = G.estandarte;
    /* Clímax de sobrevivência (campo venceSeSobreviver): se ainda estiver em campo numa rodada nova, vence. (El Duende agora vence ao atacar.) */
    for (const p of G.jog) {
      const u = p.campo.find(x => x.d.venceSeSobreviver && x.entrou < G.rodada);
      if (u) { fim(p.i, u.d.venceSeSobreviver); return; }
    }
    G.inicioMundo='evento';
    if (G.rodada >= 3 && G.rodada % 3 === 0 && typeof AR_MUNDO !== 'undefined') revelarMundo();
    retomarRodada();
  }
  // As escolhas de evento, compra e Chamado precisam enxergar o deck atualizado.
  function retomarRodada(){
    if(G.pendente || G.vencedor!==null)return;
    if(G.inicioMundo==='evento'){
      G.inicioMundo='compras';
      prepararRodada();
    }
    if(G.inicioMundo==='compras' && !G.pendente && G.vencedor===null){
      G.inicioMundo=null;
      concluirInicio();
    }
  }
  function prepararRodada() {
    if (G.vencedor !== null) return;
    if (api.mundo() === 'peste') {
      for (const p of G.jog) {
        const alvo = p.campo.filter(u => !u.infectado && !u.d.peste).sort((a, b) => api.atk(b) - api.atk(a) || api.vida(b) - api.vida(a) || a.uid - b.uid)[0];
        if (alvo) api.infectar(alvo);
      }
    } else for (const u of api.todas()) if (u.infectado) u.infectado = false;
    if (G.ciclo && G.rodada > 1) { if (G.luaPresa) { G.luaPresa = false; log('🌕 A Lua Cheia segura a Noite.', 'mundo'); } else if (api.mundo() === 'eclipse') api.virarCiclo(true, 'Eclipse'); else api.virarCiclo(!G.noite); }
    for (const p of G.jog) {
      if (api.temSol(p) && G.rodada > 1) solCai(p, 1, false);
      p.maxInf = Math.min(INF_MAX, p.maxInf + 1);
      p.inf = p.infTeto = p.maxInf - (p.divida>=7?1:0) + (api.bencao(p, 'ouro') ? 1 : 0);
      p.comprasRodada = 0;
      p.investidas = 0;
      if (p.caoVolta) api.chamarCampeao(p);
      p.taticasRodada = 0;
      if (api.mundo()==='revolta'||api.bencao(p,'revolta')) ressurgir(p);
      const modo=api.bencao(p,'ouro')||api.mundo()==='ouro'?'ouro':
        api.bencao(p,'conhecimento')||api.mundo()==='conhecimento'?'conhecimento':null;
      if(modo && p.deck.length && p.mao.length<MAO_MAX) oferecerCartas(p,modo);
      else api.comprar(p,1,'Compra da rodada '+G.rodada);
      if (api.mundo() === 'feira') comprarEvento(p, 1);
      if (api.temLei(p, 'alegrias')) api.curarCapital(p, 1);
      if (api.temLei(p, 'esperanca')) api.curarCapital(p, 1);
      if (api.temLei(p, 'emain')) api.curarCapital(p, 1);
    }
  }
  function concluirInicio(){
    reporMercado();
    anoDaRodada();
    if (G.vencedor !== null) return;
    if (A.chamado.includes(G.rodada)) for (const p of G.jog) chamarHeroi(p);
    for (const p of G.jog) verGae(p);
    for (const p of G.jog) {
      NovasRotas.retornar(p);
      Dominios.inicio(p);
      if (api.temLei(p, 'correnteza')) api.agitar(p, 1);
      if (api.temLei(p, 'jin')) for (const u of p.campo) if (u.dano && u.d.evolui) api.curar(u, 1);
      for(const c of [...p.campo,...p.continuas])if(c.d.manual)c.manualRodada=G.rodada;
      for (const u of p.campo.slice()) if (u.d.noInicio) comOrigem(u.d.nome, () => u.d.noInicio(u));
    }
    evento('rodada', {});
    /* efeitos do começo da rodada (Eco, Contínuas, Saga) podem derrubar alguém */
    limpar();
    if (G.vencedor !== null) return;
    log(`Rodada ${G.rodada}: o Estandarte está com ${G.jog[G.estandarte].nome}.`, 'rodada');
    fx('rodada', { n: G.rodada });
  }
  /* Compra dada por um Evento: Pangeia não é levada ao fim do deck por ela. */
  const comprarEvento = (p, n) => { if (!api.pangeia(p)) api.comprar(p, n); };
  const comprarSeguro = (p, n = 1) => { for (let k = 0; k < n && p.deck.length && p.mao.length < MAO_MAX; k++) api.comprar(p, 1); };
  function eclipse() {
    api.virarCiclo(true,'Eclipse');
    for(const p of G.jog){
      if(api.pangeia(p)){comprarSeguro(p,Math.min(2,Math.max(0,p.deck.length-5)));continue;}
      comprarSeguro(p,3);
      escolherMao(p,'devolver',2,'Eclipse · Devolva duas cartas ao deck');
    }
  }
  function ressurgir(p){
    if(!p.mortos.length || p.campo.length+(p.vaga||0)>=CAMPO_MAX || AR_DECKS[p.deckId].soCampeao)return;
    const k=Math.floor(api.rand()*p.mortos.length);
    const u=novaUnidade(p.mortos.splice(k,1)[0],p);
    u.revoltada=true;
    u.dano=Math.max(0,api.vidaMax(u)-(api.bencao(p,'revolta')?2:1));
    entrar(p,u);
    log('Revolta dos Mortos · '+u.d.nome+' retornou e será banida quando cair.','mundo');
    fx('reviver',{p,u});evento('reviver',{p,u});
  }
  // Cartas estrangeiras devem funcionar fora da infraestrutura de sua nação.
  const visitantes = d => d.nacao!=='GL' && !d.heroi && !d.precoVida && !d.evolui && !d.campeao && !d.signo &&
    !d.lendaria && !d.climax && !d.ficha && !d.desperto && !d.assinatura && !d.doLider &&
    !d.tentaculo && !d.bencao && !d.palo && !d.peste &&
    (d.tipo==='unidade' && !d.grito && !d.ultimo && !d.noInicio && !d.atkExtra ||
     d.tipo==='tatica' && ['a_jp_flecha','a_jp_corte','a_es_moinhos','a_gr_leao','a_ru_maca','a_ru_strelets','a_mn_7','a_eg_9','a_ie_funda'].includes(d.id));
  function oferecerCartas(p,modo){
    if(p.mao.length>=MAO_MAX){log(AR_MUNDO[modo].nome+' · '+p.nome+' está com a mão cheia.','mundo');return;}
    const pg=api.pangeia(p);
    let opcoes;
    if(modo==='convergencia'){
      const pool=Object.values(AR_CARTAS).filter(d=>visitantes(d) && d.nacao!==p.nacao &&
        (!AR_DECKS[p.deckId].soCampeao || d.tipo==='tatica'));
      opcoes=embaralhar(pool.map(d=>d.id)).slice(0,pg?4:3);
    }else{
      const cartas=modo==='conhecimento'?p.deck.slice(0,pg?5:3):modo==='despertar'?
        p.deck.filter(c=>c.d.tipo==='unidade' && c.d.kw?.includes('lenda')):p.deck;
      opcoes=modo==='conhecimento' ? cartas.map(c=>c.id) : [...new Set(cartas.map(c=>c.id))];
      if(modo!=='conhecimento')opcoes.sort((a,b)=>AR_CARTAS[a].custo-AR_CARTAS[b].custo || (a<b?-1:1));
    }
    if(!opcoes.length){log(AR_MUNDO[modo].nome+' · '+p.nome+' não tem carta elegível.','mundo');return;}
    const P={tipo:'cartaMundo',modo,p:p.i,opcoes,titulo:AR_MUNDO[modo].nome};
    if(p.ia || opcoes.length===1) receberMundo(p,P,opcoes.length===1?opcoes[0]:AR_IA.melhorDescoberta(p,opcoes));
    else pender(P);
  }
  function receberMundo(p,P,id,posicao){
    const modo=P.modo;
    if(modo==='convergencia'){
      api.paraMao(p,id);
      log(P.titulo+' · '+p.nome+' recebeu '+AR_CARTAS[id].nome+'.','mundo');
      return;
    }
    const k=modo==='conhecimento' && p.deck[posicao]?.id===id ? posicao : p.deck.findIndex(c=>c.id===id);
    const c=p.deck.splice(k,1)[0];
    if(modo==='conhecimento'){
      const n=api.pangeia(p)?5:3;
      p.deck.push(...p.deck.splice(0,n-1));
    }
    if(modo==='despertar'){
      c.despertar=G.edicaoMundo;
      c.descontoLenda=api.pangeia(p)?3:2;
    }
    p.mao.push(c);
    log(P.titulo+' · '+p.nome+' escolheu uma carta do deck.','compra');
    fx('comprouDeck',{p,c,motivo:P.titulo});
  }
  api.escolherCartaMundo=(p,id,posicao)=>{
    const P=G?.pendente;
    if(!P || P.tipo!=='cartaMundo'|| P.p!==p.i || !P.opcoes.includes(id))return false;
    if(posicao!==undefined && (!Number.isInteger(posicao)||P.opcoes[posicao]!==id))return false;
    if(p.mao.length<MAO_MAX && (P.modo==='convergencia'||p.deck.some(c=>c.id===id)))receberMundo(p,P,id,posicao);
    proximaPendencia();
    return true;
  };
  /* Se duas escolhas caem juntas, a segunda espera a primeira. */
  function pender(P) { if (G.pendente) G.pendFila.push(P); else G.pendente = P; }
  function proximaPendencia() {
    G.pendente = null;
    while (!G.pendente && G.pendFila.length) {
      const P = G.pendFila.shift();
      if (P.tipo === 'mao') { P.n = Math.min(P.n, G.jog[P.p].mao.length); if (!P.n) continue; }
      G.pendente = P;
    }
  }
  /* Escolhas da mão (descartar, devolver ao deck): a IA decide na hora; você escolhe numa janela. */
  const mordidas = [];
  function escolherMao(p, tipo, n, titulo) {
    n = Math.min(n, p.mao.length);
    if (!n) return;
    if (p.ia) { aplicarMao(p, tipo, AR_IA.escolherMao(p, tipo, n)); return; }
    pender({ tipo: 'mao', acao: tipo, p: p.i, n, titulo });
    fx('escolherMao', { p, tipo, n });
  }
  function aplicarMao(p, tipo, cartas) {
    for (const c of cartas) p.mao.splice(p.mao.indexOf(c), 1);
    if (tipo === 'devolver') { p.deck.push(...cartas); embaralhar(p.deck); log(`${p.nome} devolve ${cartas.length} carta ao deck.`); }
    else log(`${p.nome} descarta ${cartas.length} carta(s).`);
    fx('mao', { p, tipo, n: cartas.length });
  }
  api.responderMao = (p, uids) => {
    const P = G && G.pendente;
    if (!P || P.tipo !== 'mao' || P.p !== p.i) return false;
    const cs = uids.map(id => p.mao.find(c => c.uid === id)).filter(Boolean);
    if (cs.length !== P.n || new Set(cs).size!==P.n) return false;
    aplicarMao(p, P.acao, cs);
    proximaPendencia();
    limpar();
    return true;
  };
  /* Festival das Nações: usar o Poder do Líder compra 2 e devolve 1. */
  function festivalPoder(p) { log(api.pangeia(p) ? 'Festival das Nações: Pangeia compra e não devolve nada.' : 'Festival das Nações: compra 2 cartas e devolve 1 ao deck.', 'mundo'); const n = p.mao.length; if (api.pangeia(p)) { if (p.deck.length > 6) comprarSeguro(p, api.mundo() === 'festival' ? 2 : 1); return; } comprarSeguro(p, 2); if (p.mao.length > n) escolherMao(p, 'devolver', 1, 'Festival: devolva 1 carta ao deck'); }
  const MERCADO_PRECO = A.mercadoPreco;
  api.MERCADO_PRECO = MERCADO_PRECO;
  function sortearOferta(ids){
    let n=api.rand()*ids.reduce((s,id)=>s+AR_CARTAS[id].peso,0);
    return ids.find(id=>(n-=AR_CARTAS[id].peso)<0)||ids.at(-1);
  }
  api.rodadaNegro=8;
  api.limiteNegro=2;
  api.reservaVidaNegro=5;
  api.intervaloNegro=3;
  api.esperaNegro=p=>Math.max(0,(p.ultimaCompraNegro??-99)+api.intervaloNegro-G.rodada);
  api.motivoNegro=(p,d)=>G.rodada<d.rodadaNegro?'Disponível a partir da rodada '+d.rodadaNegro:
    p.capital-d.precoVida<api.reservaVidaNegro?'É preciso manter '+api.reservaVidaNegro+' de Vida':
    api.esperaNegro(p)>0?'Aguarde '+api.esperaNegro(p)+' rodada(s)':
    p.mao.length>api.limiteNegro?'Reduza sua mão para '+api.limiteNegro+' cartas ou menos':
    (p.comprasRodada||0)>=api.comprasMercado(p)?'Compra já usada':'';
  api.podeNegro=(p,k)=>{
    const id=G.negro?.[k],d=AR_CARTAS[id];
    return Number.isInteger(k)&&!!d&&G.rodada>=api.rodadaNegro&&api.minhaVez(p)&&G.fase==='acao'&&!G.pilha.length
      &&AR_NEGRO.includes(id)&&!api.motivoNegro(p,d)&&p.mao.length<MAO_MAX&&!(AR_DECKS[p.deckId].soCampeao&&d.tipo==='unidade');
  };
  api.comprarNegro=(p,k)=>{
    if(!api.podeNegro(p,k))return false;
    const [id]=G.negro.splice(k,1),c=cartaVista(id,p.i);
    p.capital-=c.d.precoVida;
    p.mao.push(c);p.comprasRodada++;p.ultimaCompraNegro=G.rodada;
    log(p.nome+' paga '+c.d.precoVida+' de Vida por '+c.d.nome+' no Mercado Negro. Capital restante: '+p.capital+'.','mercado');
    fx('capital',{p,n:-c.d.precoVida,fonte:null});
    fx('compra',{p,c});
    return true;
  };
  function reporMercado() {
    const ids=Object.keys(AR_CARTAS).filter(id=>AR_CARTAS[id].mercado);
    G.mercado=[];
    while(ids.length&&G.mercado.length<A.mercadoCartas){
      const id=sortearOferta(ids);
      ids.splice(ids.indexOf(id),1);
      G.mercado.push({id,preco:MERCADO_PRECO});
    }
    const elegiveis=AR_NEGRO.filter(id=>G.rodada>=AR_CARTAS[id].rodadaNegro);
    let peso=(elegiveis.length?api.rand():0)*elegiveis.reduce((s,id)=>s+AR_CARTAS[id].pesoNegro,0);
    const contrabando=elegiveis.find(id=>(peso-=AR_CARTAS[id].pesoNegro)<0);
    G.negro=contrabando?[contrabando]:[];
    fx('mercado', {});
  }
  api.podeMercado = (p, k) => api.minhaVez(p) && G.fase === 'acao' && !G.pilha.length && !!G.mercado[k] && !(AR_DECKS[p.deckId].soCampeao && AR_CARTAS[G.mercado[k].id].tipo === 'unidade') && api.comprasMercado(p) > (p.comprasRodada || 0) && p.inf >= api.precoMercado(p, k) && p.mao.length <= A.mercadoMaoMax;
  api.MERCADO_MAO = A.mercadoMaoMax;
  /* Por que não dá para comprar agora (para a tela explicar). */
  api.motivoMercado = p => (p.mao.length > A.mercadoMaoMax ? `Só com ${A.mercadoMaoMax} cartas ou menos na mão (você tem ${p.mao.length}).` : (p.comprasRodada || 0) >= api.comprasMercado(p) ? 'Você já comprou nesta rodada.' : '');
  api.comprasMercado = () => A.mercadoPorRodada || 1;
  api.precoMercado = (p, k) => api.bencao(p, 'feira') ? 0 : G.mercado[k].preco;
  api.podeRenovarMercado=(p,k)=>api.minhaVez(p) && G.fase==='acao' && !G.pilha.length &&
    (api.mundo()==='feira'||api.bencao(p,'feira')) && p.renovou!==G.rodada && Number.isInteger(k) && !!G.mercado[k];
  api.renovarMercado=(p,k)=>{
    if(!api.podeRenovarMercado(p,k))return false;
    const ops=Object.keys(AR_CARTAS).filter(id=>AR_CARTAS[id].mercado && !G.mercado.some(m=>m.id===id));
    if(!ops.length)return false;
    const antes=G.mercado[k].id,id=sortearOferta(ops);
    G.mercado[k]={id,preco:MERCADO_PRECO};
    p.renovou=G.rodada;
    log('Grande Feira · '+p.nome+' trocou '+AR_CARTAS[antes].nome+' por '+AR_CARTAS[id].nome+' gratuitamente.','mercado');
    fx('mercado',{});
    return true;
  };
  api.comprarMercado = (p, k) => {
    if (!api.podeMercado(p, k)) return false;
    const item = G.mercado[k], preco = api.precoMercado(p, k);
    p.inf -= preco;
    gastou(p, preco);
    const c = cartaVista(item.id, p.i);
    p.mao.push(c);
    p.comprasRodada = (p.comprasRodada || 0) + 1;
    G.mercado.splice(k, 1);
    log(`${p.nome} compra ${p.ia ? 'uma carta' : c.d.nome} no Mercado Mundial.`, 'mercado');
    fx('compra', { p, c });
    return true;
  };

  /* Oferenda Tática: a carta sai do jogo; nunca é morte, tesouro ou cemitério. */
  api.tetoInf = p => Math.max(p.maxInf, p.infTeto || 0);
  const ofertaForte = xs => xs.slice().sort((a,b)=>api.atk(b)-api.atk(a)||api.vida(b)-api.vida(a)||a.uid-b.uid)[0];
  const ofertaFerido = u => !!u && (u.dano>0 || u.infectado);
  const ofertaSemKw = (p,k) => ofertaForte(p.campo.filter(u=>!api.temKw(u,k)));
  const ofertaProcurado = p => ofertaForte(api.inimigos(p).filter(u=>!api.temKw(u,'procurado')));
  const ofertaCaravana = p => maComboios(p).filter(u=>(u.etapas||0)<3).sort((a,b)=>(b.etapas||0)-(a.etapas||0)||a.uid-b.uid)[0];
  const ofertaGuardiao = (p,d) => d.guardiaoOpala && !(p.auEspecies||[]).includes(d.id);
  const ofertaSigno = d => !!G.ano && (d.signo===G.ano || d.todosSignos);
  const ofertaRomanizado = p => ofertaForte(p.campo.filter(u=>u.romanizada));
  const nacionais = {
    br: ['Dê +1/+0 aos dois aliados de maior Ataque nesta rodada.',p=>p.campo.length>0,p=>p.campo.slice().sort((a,b)=>api.atk(b)-api.atk(a)||api.vida(b)-api.vida(a)||a.uid-b.uid).slice(0,2).forEach(u=>api.buff(u,1,0))],
    jp: ['Sua próxima evolução nesta rodada custa 1 a menos (não vale para jogar direto).',p=>p.mao.some(c=>c.d.evolui)||p.deck.some(c=>c.d.evolui),p=>{p.ofertaEvolucao=G.rodada;}],
    es: ['Dê Golpe Rápido ao aliado de maior Ataque que ainda não o tenha, nesta rodada.',p=>!!ofertaSemKw(p,'rapido'),p=>api.darKw(ofertaSemKw(p,'rapido'),'rapido')],
    gr: ['Dê Desafio ao aliado de maior Ataque que ainda não o tenha, nesta rodada.',p=>!!ofertaSemKw(p,'desafio'),p=>api.darKw(ofertaSemKw(p,'desafio'),'desafio')],
    no: ['Agite 1.',()=>true,p=>api.agitar(p,1)],
    pt: ['Cure até 3 da Capital: 1 + sua Saudade.',p=>p.capital<CAPITAL,p=>api.curarCapital(p,Math.min(3,1+(p.saudade||0)))],
    pg: ['Cure 1 da Capital por Era vivida, até 3.',p=>p.erasN>0&&p.capital<CAPITAL,p=>api.curarCapital(p,Math.min(3,p.erasN))],
    ie: ['Cure 2 de Cú Chulainn.',p=>ofertaFerido(api.campeao(p)),p=>api.curar(api.campeao(p),2)],
    cn: ['Busque uma carta do signo do ano atual no deck.',p=>p.deck.some(c=>ofertaSigno(c.d)),p=>api.buscar(p,ofertaSigno)],
    ru: ['Crie um Estilhaço de Gelo de valor 1 na mão rival (ou some a um desta rodada).',p=>{const r=api.oponente(p);return r.mao.length<MAO_MAX||r.mao.some(c=>c.d.estilhaco&&c.rodadaEstilhaco===G.rodada);},p=>darEstilhaco(api.oponente(p))],
    oe: ['Marque como Procurado o inimigo de maior Ataque ainda não procurado.',p=>!!ofertaProcurado(p),p=>api.darKw(ofertaProcurado(p),'procurado',false)],
    pe: ['Acelere o Sol em 1.',p=>!p.deuses&&p.sol>0,p=>api.acelerarSol(p,1)],
    th: ['Cure 2 de Arun.',p=>ofertaFerido(thCampeao(p)),p=>api.curar(thCampeao(p),2)],
    dr: ['À noite, ganhe 1 Sangue. De dia, cure 1 da Capital.',p=>api.noite()||p.capital<CAPITAL,p=>api.noite()?api.ganharSangue(p,1):api.curarCapital(p,1)],
    rm: ['Dê +1/+1 ao aliado romanizado de maior Ataque nesta rodada.',p=>!!ofertaRomanizado(p),p=>api.buff(ofertaRomanizado(p),1,1)],
    au: ['Busque um guardião de Opala de espécie ainda não registrada.',p=>p.deck.some(c=>ofertaGuardiao(p,c.d)),p=>api.buscar(p,d=>ofertaGuardiao(p,d))],
    ma: ['Avance uma etapa da sua caravana mais adiantada.',p=>!!ofertaCaravana(p),p=>maAvancar(ofertaCaravana(p))],
    mn: ['Dê Esmagar ao aliado de maior Ataque que ainda não o tenha, nesta rodada.',p=>!!ofertaSemKw(p,'esmagar'),p=>api.darKw(ofertaSemKw(p,'esmagar'),'esmagar')],
    eg: ['Cure 2 da Capital.',p=>p.capital<CAPITAL,p=>api.curarCapital(p,2)],
    kr: ['Adicione um símbolo da tinta selecionada à Escritura. Indisponível enquanto uma receita completa estiver reservada.',p=>!Horizontes.receitaPronta(p),p=>Horizontes.escrita(p,p.tinta||'F')],
    nl: ['Altere a Maré em 1 conforme a direção selecionada.',p=>!p.baixar||(G.mare||0)>0,p=>Horizontes.mare(p.baixar?-1:1)],
    mx: ['Reduza sua Dívida Espiritual em 1.',p=>p.divida>0,p=>Horizontes.divida(p,-1)],
    bs: ['Receba uma Moeda de Ouro para gastar em habilidades piratas.',()=>true,p=>Piratas.ouro(p,1)],
    in: ['Dê Barreira ao aliado de maior Ataque que ainda não a tenha.',p=>!!ofertaSemKw(p,'barreira'),p=>api.darKw(ofertaSemKw(p,'barreira'),'barreira')],
    ca: ['Reduza uma viagem em uma rodada (retorno no mínimo na próxima rodada).',NovasRotas.podeAdiantar,p=>NovasRotas.adiantar(p)],
    vn: ['Dê +1/+1 ao primeiro atacante no próximo ataque desta rodada.',p=>api.podeAtacar(p),p=>{p.formacaoPreparada=G.rodada;}],
    ng:['Recolha a máscara selecionada ou outra ocupada e cure 2 da Capital.',p=>!!Dominios.ativo(p),Dominios.recolher],
    id:['Dê +1/+1 nesta rodada ao ocupante da ilha selecionada ou de outra ilha.',p=>!!Dominios.ativo(p),Dominios.fortalecer]
  };
  api.textoOfertaNacional = id => nacionais[id]?.[0] || '';
  api.ofertas = p => {
    const N=nacionais[p.deckId];
    const alvos=p.campo.slice();
    return [
      {id:'nacional',nome:'Oferenda Nacional',texto:N?.[0]||'',ok:!!N&&N[1](p),alvos:[],efeito:N?.[2]},
      {id:'ofensiva',nome:'Ofensiva',texto:'Conceda +2/+0 a um personagem aliado nesta rodada.',ok:alvos.length>0,alvos,efeito:(p,u)=>api.buff(u,2,0)},
      {id:'protecao',nome:'Proteção',texto:'Conceda +0/+2 a um personagem aliado nesta rodada.',ok:alvos.length>0,alvos,efeito:(p,u)=>api.buff(u,0,2)},
      {id:'renovacao',nome:'Renovação',texto:'Compre uma carta.',ok:p.deck.length>0,alvos:[],efeito:p=>api.comprar(p,1,'Oferenda Tática')}
    ];
  };
  api.valeOferta = (p,c) => !!c && p.mao.includes(c) && !c.d.lendaria && c.d.raridade!=='lendaria' && !(c.d.kw||[]).includes('lenda') && !c.d.estilhaco;
  api.podeOfertar = p => api.minhaVez(p) && G.rodada>=3 && G.fase==='acao' && !G.pilha.length && p.oferta!==G.rodada && p.mao.some(c=>api.valeOferta(p,c)) && api.ofertas(p).some(o=>o.ok);
  api.ofertar = (p,c,id,alvo=null) => {
    if (!api.podeOfertar(p) || !api.valeOferta(p,c)) return false;
    const o=api.ofertas(p).find(x=>x.id===id);
    if(!o?.ok || (o.alvos.length ? !o.alvos.includes(alvo) : alvo!=null)) return false;
    p.mao.splice(p.mao.indexOf(c), 1);
    p.oferta = G.rodada;
    log(`${p.nome} oferece ${c.d.nome}: ${o.nome}. ${o.texto}`, 'mercado');
    fx('oferta', {p,c,nome:o.nome,alvo});
    comOrigem(o.nome,()=>o.efeito(p,alvo));
    if(G.vencedor===null)NovasRotas.oferenda(p,c);
    limpar();
    if(G.vencedor===null)passarVez();
    return true;
  };

  /* ───── Troca da mão inicial ───── */
  const MAO_MIN = A.maoMinTroca;
  const trocaveis = p => p.mao.filter(c => !c.d.lendaria);
  api.podeTrocarMao = p => trocaveis(p).length > MAO_MIN;
  api.cartasDaTroca = p => trocaveis(p).length - 1;
  /* Os dois jogadores trocam a mão AO MESMO TEMPO (P.quem = quem ainda decide). Cada um embaralha com o próprio
   * sorteio (p.sorteTroca), então a ordem em que as decisões chegam pela rede não muda nada. */
  api.decideTroca = p => { const P = G && G.pendente; return !!P && P.tipo === 'troca' && (P.quem || [P.p]).includes(p.i); };
  function saiDaTroca(p) {
    const P = G.pendente;
    if (G.expedicao && p.i===0) {
      const {apoio,comercio}=G.expedicao;
      if(apoio) { api.paraMao(p,apoio); log('Aliança concede '+AR_CARTAS[apoio].nome+'.','mundo'); }
      if(G.expedicao.explorar)comprarSeguro(p,1);
      if(comercio) for(const q of G.jog) comprarSeguro(q,1);
    }
    P.quem = (P.quem || [P.p]).filter(i => i !== p.i);
    if (P.quem.length) P.p = P.quem[0]; else proximaPendencia();
  }
  function trocar(p) {
    const xs = trocaveis(p), n = xs.length - 1;
    p.mao = p.mao.filter(c => c.d.lendaria);
    p.deck.push(...xs);
    const rnd = p.sorteTroca || api.rand;
    for (let i = p.deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p.deck[i], p.deck[j]] = [p.deck[j], p.deck[i]]; }
    p.mao.push(...p.deck.splice(0, n));
    log(`${p.nome} devolve a mão e compra ${n}.`);
    fx('trocaMao', { p, n });
  }
  api.trocarMao = p => {
    if (!api.decideTroca(p) || !api.podeTrocarMao(p)) return false;
    trocar(p);
    if (!api.podeTrocarMao(p)) saiDaTroca(p);
    return true;
  };
  api.manterMao = p => {
    if (!api.decideTroca(p)) return false;
    saiDaTroca(p);
    return true;
  };

  /* ───── Fusão ───── */
  const FUSAO_CUSTO = A.fusaoCusto, FUSAO_MAX = A.fusaoMax;
  api.FUSAO_CUSTO = FUSAO_CUSTO;
  api.podeFundir = p => !!A.fusao && api.minhaVez(p) && G.fase === 'acao' && !G.pilha.length && p.inf >= FUSAO_CUSTO && p.fusaoRodada !== G.rodada && api.fundiveis(p).length >= 2;
  api.fundiveis = p => p.campo.filter(u => !u.d.climax && !u.d.ficha && !u.d.fusao && !u.d.tentaculo && !u.d.campeao && !api.emCombate(u));
  const idFusao = u => (u.d.heroi ? u.d.heroi.base : u.id);
  api.receitaFusao = (a, b) => AR_FUSOES[[idFusao(a), idFusao(b)].sort().join('+')] || null;
  api.fundir = (p, a, b) => {
    if (!api.podeFundir(p) || a === b || !api.fundiveis(p).includes(a) || !api.fundiveis(p).includes(b)) return false;
    const r = api.receitaFusao(a, b);
    p.inf -= FUSAO_CUSTO;
    gastou(p, FUSAO_CUSTO);
    p.fusaoRodada = G.rodada;
    const base = u => ({ atk: u.d.atk + u.permAtk, vida: u.d.vida + u.permVida });
    const x = base(a), y = base(b);
    const kw = [...new Set([...a.kw, ...b.kw, ...((r && r.kw) || [])])];
    if (!kw.includes('acelerado') && [a.kw.has('rapido'), b.kw.has('rapido'), !!(r && r.kw && r.kw.includes('rapido'))].filter(Boolean).length >= 2) kw.push('acelerado');
    const d = { id: 'a_fusao', tipo: 'unidade', nacao: p.nacao, nome: r ? r.nome : `${a.d.nome} e ${b.d.nome}`, icone: r ? r.icone : '⚗️', arte: r ? r.arte : a.d.arte, arte2: r ? undefined : b.d.arte, custo: a.d.custo + b.d.custo,
      todosSignos: !!(r && r.todosSignos), signo: r && r.todosSignos ? undefined : a.d.signo || b.d.signo, atk: Math.min(FUSAO_MAX, x.atk + y.atk), vida: Math.min(FUSAO_MAX, x.vida + y.vida), kw, fusao: true,
      texto: r ? r.texto : 'Fusão: a força de dois aliados numa só unidade.', receita: !!r };
    const danoSoma = Math.min(d.vida - 1, a.dano + b.dano);
    p.campo.splice(p.campo.indexOf(a), 1);
    p.campo.splice(p.campo.indexOf(b), 1);
    const u = { uid: uid++, id: 'a_fusao', d, dono: p.i, permAtk: 0, permVida: 0, tempAtk: 0, tempVida: 0, dano: danoSoma, kw: new Set(kw), kwTemp: new Set(), atordoado: false, barreiraGasta: false, entrou: G.rodada, feitoN: 0, gelo: Math.max(a.gelo || 0, b.gelo || 0) };
    log(`${p.nome} funde ${a.d.nome} e ${b.d.nome}: nasce ${d.nome} (${d.atk}/${d.vida})!`, 'fusao');
    fx('fusao', { u, a, b, r, p });
    p.campo.push(u);
    if (r && r.aoFundir) r.aoFundir(u, p);
    evento('invocar', { p, u });
    limpar();
    if (G.vencedor === null) passarVez();
    return true;
  };
  /* Os próximos n Eventos da fila (nunca o que já está ativo). */
  api.eventosLiberados = rodada => Object.keys(AR_MUNDO).filter(id=>AR_MUNDO[id].rodada<=rodada);
  function proximosEventos(n) {
    const liberados=api.eventosLiberados(G.rodada).filter(id=>id!==api.mundo());
    let fila=(G.mundoFila||[]).filter(id=>liberados.includes(id));
    // Ao abrir uma raridade, suas cartas já podem entrar no sorteio da rodada.
    if(G.rodada!==G.ultimaLiberacao && [3,6,9,12].includes(G.rodada)){
      fila=embaralhar([...new Set([...fila,...liberados.filter(id=>AR_MUNDO[id].rodada===G.rodada)])]);
      G.ultimaLiberacao=G.rodada;
    }
    if(fila.length<n)fila.push(...embaralhar(liberados.filter(id=>!fila.includes(id))));
    G.mundoFila=fila;
    return fila.slice(0,n);
  }
  /* naturais: rodada 3 e a cada 3. Se alguém tem a Pedra do Calendário, essa pessoa escolhe entre 3. */
  function revelarMundo() {
    if (G.mundoFixo) {
      G.mundoFixo = false;
      G.mundoAte = G.rodada + 3;
      log(`${G.mundo.nome} estava Fixado: o Evento não muda.`, 'mundo');
      fx('mundoFica', { d: G.mundo });
      return;
    }
    const quem = [G.jog[G.estandarte], G.jog[1 - G.estandarte]].find(p => p.continuas.some(k => k.d.escolheEvento));
    if (quem) { escolherEntre(quem, 'Pedra do Calendário: escolha o Evento Mundial', null); return; }
    chegarMundo(proximosEventos(1)[0], null);
  }
  function escolherEntre(p, titulo, depois) {
    const ops = proximosEventos(3);
    const sobra = id => { G.mundoFila = [...G.mundoFila.filter(x => !ops.includes(x)), ...ops.filter(x => x !== id)]; };
    if (p.ia) { const id = AR_IA.melhorEvento(p, ops); chegarMundo(id, p); sobra(id); if (depois) depois(); return; }
    pender({ tipo: 'evento', p: p.i, opcoes: ops, titulo, depois, antesRodada: G.rodada });
    fx('escolherEvento', { p, opcoes: ops });
  }
  api.escolherEvento = (p, id) => {
    const P = G && G.pendente;
    if (!P || P.tipo !== 'evento' || P.p !== p.i || !P.opcoes.includes(id)) return false;
    proximaPendencia();
    chegarMundo(id, p);
    G.mundoFila = [...G.mundoFila.filter(x => !P.opcoes.includes(x)), ...P.opcoes.filter(x => x !== id)];
    if (G.vencedor === null && P.depois) P.depois();
    limpar();
    return true;
  };
  /* Um Evento chega. por: quem o escolheu (ou null, se veio da revelação natural no começo da rodada). */
  function chegarMundo(id, por) {
    const antes = G.mundo, d = AR_MUNDO[id];
    G.mundoFila = (G.mundoFila || []).filter(x => x !== id);
    G.mundo = d;
    G.edicaoMundo=(G.edicaoMundo||0)+1;
    G.mundoFixo = false;
    G.mundoAte = Math.max(3, 3 * Math.floor(G.rodada / 3) + 3);
    log(`EVENTO MUNDIAL: ${d.nome}${antes ? ` (no lugar de ${antes.nome})` : ''}. ${d.texto}`, 'mundo');
    fx('mundo', { d, antes, por });
    if(por && !G.inicioMundo)for(const p of G.jog){
      if(id==='feira')comprarEvento(p,1);
      if(id==='revolta')ressurgir(p);
    }
    if (G.vencedor !== null) return;
    evento('mundo', { d });
    if (d.id === 'eclipse') eclipse();
    if(id==='convergencia'||id==='despertar')for(const p of G.jog)oferecerCartas(p,id);
    limpar();
  }
  /* Precipitar (Pangeia, 1 por rodada): ver 3 Eventos e escolher 1. Repetido na mesma rodada, vira Eco. */
  api.precipitar = (p, depois = null) => {
    if (!G || G.vencedor !== null || typeof AR_MUNDO === 'undefined') return;
    if (G.rodada<3){log('Precipitar · Antes da rodada 3, Pangeia recebe um Eco de Vida.','mundo');arEco(p,'vida');return;}
    if (p.precipitou === G.rodada) { log(`${p.nome} já Precipitou nesta rodada: recebe o Eco.`, 'mundo'); arEco(p); return; }
    p.precipitou = G.rodada;
    log(`${p.nome} Precipita um novo Evento.`, 'mundo');
    escolherEntre(p, 'Precipitar: escolha o Evento Mundial', () => { if (api.temLei(p, 'gondwana')) arEco(p); if (depois) depois(); });
  };
  api.fixar = p => {
    if (!G.mundo) { log('Não há Evento para Fixar.'); return; }
    G.mundoFixo = true;
    G.mundoAte = Math.max(3, 3 * Math.floor(G.rodada / 3) + 3) + 3;
    log(`${p.nome} Fixa ${G.mundo.nome}: a próxima revelação não o troca.`, 'mundo');
  };
  /* Devolve ao deck até n aliados que caíram. */
  api.reciclar = (p, n) => {
    const ids = p.mortos.splice(-n);
    if (!ids.length) return;
    for (const id of ids) p.deck.push(carta(id, p.i));
    embaralhar(p.deck);
    log(`${p.nome} embaralha ${ids.length} ${ids.length > 1 ? 'aliados caídos' : 'aliado caído'} de volta no deck.`);
  };
  function fim(vencedor, motivo) {
    if (G.vencedor !== null) return;
    G.vencedor = vencedor;
    G.motivo = motivo;
    log(motivo, 'fim');
    fx('fim', { vencedor, motivo });
  }
  api.vencer = (p, motivo) => fim(p.i, motivo);
  api.desistir = p => fim(1 - p.i, `${p.nome} abandonou o duelo.`);

  /* opcoes: { nomes: [a, b], ia: [bool, bool], semente } */
  api.iniciar = (deckA, deckB, opcoes = {}) => {
    for(const [i,id] of [deckA,deckB].entries())if(opcoes.listas?.[i]!=null&&!AR_EDITOR.validar(id,opcoes.listas[i]).ok)throw Error("Deck personalizado inválido: "+id);
    uid = 1;
    api.rand = opcoes.semente != null ? sorteio(opcoes.semente) : Math.random;
    const nomes = opcoes.nomes || ['Você', 'CPU'];
    const ia = opcoes.ia || [false, true];
    G = { online: opcoes.online || null, roda: [deckA, deckB].some(id => AR_DECKS[id].roda), ano: null, anoN: 0, mercado: [], mundo: null, mundoFila: null, mundoAte: 0, pendente: null, pendFila: [], mundoFixo: false, pilha: [], pilhaDono: null, rodada: 0, estandarte: api.rand() < 0.5 ? 0 : 1, vez: 0, fase: 'acao', passes: 0, atacou: false, combate: null, vencedor: null, motivo: '', log: [], decks: [deckA, deckB] };
    G.academia=!!opcoes.tutorial&&!G.online&&!ia[0]&&ia[1]&&!opcoes.listas?.[0];
    G.jog = [deckA, deckB].map((id, i) => {
      const D = AR_DECKS[id], lista=opcoes.listas?.[i]||D.cartas;
      const p = { moedas:0,saques:0, i, nome: nomes[i], ia: ia[i], deckId: id, nacao: D.nacao, capital: CAPITAL, maxInf: 0, inf: 0, reserva: 0, mao: [], escrituras: [], deck: [], mortos: [], campo: [], segredos: [], continuas: [], peste: null, infTeto: 0,
        taticasRodada: 0, zodiaco: new Set(), frio: 0, nascido: 0, bencaoRodada: 0, herois: Object.fromEntries((opcoes.listas?.[i] ? [...new Set([...lista.map(x=>x[0]).filter(h=>AR_HEROIS[h]),...(D.campeao?[D.campeao].filter(h=>AR_HEROIS[h]):[])])] : (D.herois || [])).map(h => [h, { nivel: 1, prog: 0 }])), agitado: 0, saudade: 0, eras: new Set(), erasN: 0, erasClima: { guerra: 0, vida: 0, ruina: 0 }, precipitou: -1, todasEras: false, comprasRodada: 0, ultimaCompraNegro: -99, oferta: 0, ofertaEvolucao: 0, investidas: 0, cao: null, caoVolta: false, gaeAsc: false, lider: { d: AR_LIDERES[D.lider], nivel: 1, prog: 0, usado: -1 },
        saga: D.saga ? { d: AR_SAGAS[D.saga], feitos: new Set(), leis: new Set(), folego: null } : null };
      for (const [cid, n] of lista) for (let k = 0; k < n; k++) p.deck.push(carta(cid, i));
      if (D.sol) p.sol = A.solInicial;
      embaralhar(p.deck);
      if(i===0&&opcoes.tutorial&&!G.online&&!ia[0]&&ia[1]&&!opcoes.listas?.[0]&&Array.isArray(opcoes.maoTreino)){
        const prontas=[];
        for(const id of opcoes.maoTreino.slice(0,A.maoInicial)){
          const k=p.deck.findIndex(c=>c.id===id);if(k>=0)prontas.push(p.deck.splice(k,1)[0]);
        }
        p.deck.unshift(...prontas);
      }
      return p;
    });
    G.ciclo = [deckA, deckB].some(id => AR_DECKS[id].ciclo); G.noite = false; G.luaPresa = false; G.noiteEterna = false;
    for (const p of G.jog) { const id = AR_DECKS[p.deckId].campeao; if (id) { p.cao = { permAtk: 0, permVida: 0, kw: [] }; p.campo.push(novaUnidade(id, p)); } }
    for (const p of G.jog) { for (const id of AR_DECKS[p.deckId].inicial || []) p.mao.push(carta(id, p.i)); api.comprar(p, A.maoInicial); }
    log(`${AR_DECKS[deckA].nome} contra ${AR_DECKS[deckB].nome}.`, 'rodada');
    if(opcoes.expedicao && !G.online && !ia[0] && ia[1]) {
      const e=G.expedicao=opcoes.expedicao;
      G.jog[0].reserva=Math.min(RESERVA_MAX,e.reserva);
      G.jog[1].reserva=Math.min(RESERVA_MAX,e.reforco);
      log('Conquista Mundial · '+(e.evento || 'Expedição')+' · Reserva inicial '+e.reserva+' contra '+e.reforco+'.','mundo');
    }
    novaRodada();
    for (const p of G.jog) p.sorteTroca = opcoes.semente != null ? sorteio((opcoes.semente ^ Math.imul(0x9E3779B1, p.i + 1)) >>> 0) : null;
    for (const p of G.jog) if (p.ia) { while (api.podeTrocarMao(p) && typeof AR_IA !== 'undefined' && AR_IA.querTrocar(p)) trocar(p); }
    const quem = G.jog.filter(p => !p.ia).map(p => p.i);
    if (quem.length) pender({ tipo: 'troca', p: quem[0], quem });
    return G;
  };
  api.encerrar = () => { G = null; };

  /* ───────── duelo online ─────────
   * Os dois navegadores rodam este motor com a mesma semente. Só um jogador decide por vez (a vez ou a escolha pendente),
   * então basta repetir as ações na mesma ordem. Cartas e unidades viajam pelo uid. Cada mensagem leva um resumo do
   * estado (h): se o do outro lado não bater, o duelo se perdeu e termina sem vencedor.
   * opcoes.online = { eu: 0 ou 1 }; api.rede = { enviar(msg) } é o transporte; o que chega entra por api.receber(msg). */
  api.rede = null;
  const sorteio = semente => { let s = semente >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  api.podeReanimarOpala=(p,fonte)=>api.minhaVez(p)&&G.fase==='acao'&&!G.pilha.length&&auPodeReanimar(p,fonte);
  api.ativacoesPreparadas=p=>!G?[]:[...p.campo,...p.continuas].filter(c=>c.d.manual&&c.manualRodada===G.rodada);
  api.ativacoes=p=>{
    const xs=[];
    for(const c of api.ativacoesPreparadas(p)){
      const m=c.d.manual;if(m.pode&&!m.pode(p,c))continue;
      for(const v of m.variantes||[{id:'usar',nome:m.nome,efeito:m.efeito}]){
        if(v.pode&&!v.pode(p,c))continue;
        for(const a of m.alvo?api.alvos(p,m.alvo).filter(u=>m.alvo.quem!=='inimigo'||u.dono!==p.i&&!u.d.peste):[null])
          xs.push({k:'manual-'+c.uid+'-'+v.id,nome:v.nome,fonte:c,alvo:a,efeito:v.efeito});
      }
    }
    return xs;
  };
  api.acaoNacao=(p,k,u)=>{
    if(!api.minhaVez(p)||G.fase!=='acao'||G.pilha.length)return false;
    if(k.startsWith('manual-')){
      const a=api.ativacoes(p).find(x=>x.k===k&&x.alvo===(u||null));if(!a)return false;
      a.fonte.manualRodada=0;G.passes=0;
      log(p.nome+' ativa '+a.nome+(u?' em '+u.d.nome:'')+'.','saga');
      comOrigem(a.fonte.d.nome,()=>a.efeito(p,u,a.fonte));limpar();fx('manual',{p,fonte:a.fonte,alvo:u,acao:k,nome:a.nome});return true;
    }
    if(p.deckId==='kr'){
      if(k==='compor-escritura'){
        if(!Horizontes.compor(p))return false;
        G.passes=0;limpar();fx('acaoNacao',{p,acao:k});return true;
      }
      if(Object.hasOwn(Horizontes.elementos,k)) {p.tinta=k;return true;}
      if(/^casa-[0-2]$/.test(k)){const i=Number(k.at(-1));if(!Horizontes.livres(p).includes(i))return false;p.posicao=i;return true;}
      if(k==='limpar-escrita'&&p.tracos){p.tracos='';p.posicao=null;log(p.nome+' limpa a Escritura atual.','saga');return true;}
    }
    if(k==='opala-leito'||k==='opala-galeria'){
      if(!api.podeReanimarOpala(p,k.slice(6))||!auAtivarReanimacao(p,k.slice(6)))return false;
      fx('opalaManual',{p,fonte:k.slice(6)});limpar();G.passes=0;return true;
    }
    if(p.deckId==='nl'&&k==='sentido'){p.baixar=!p.baixar;return true;}
    if(p.deckId==='vn'&&k.startsWith('papel-')&&NovasRotas.papeis[k.slice(6)]){p.papelEscolhido=k.slice(6);return true;}
    if(p.deckId==='ca'&&k==='exp-selecionar'&&p.expedicoes?.some(e=>e.u===u)){p.expSelecionada=u.uid;return true;}
    if(['ng','id'].includes(p.deckId)&&k.startsWith('dom-escolher-')&&Object.hasOwn(Dominios.slots(p),k.slice(13))){p.dominioEscolhido=k.slice(13);return true;}
    if(['ng','id'].includes(p.deckId)&&k.startsWith('dom-atribuir-')&&Dominios.podeDireta(p,u,k.slice(13))){if(p.deckId==='id'){p.inf--;gastou(p,1);}Dominios.atribuir(p,u,k.slice(13));}
    else if(p.deckId==='ca'&&k.startsWith('exp-')&&NovasRotas.partir(p,u,k.slice(4))){/* consome a ação */}
    else if(k==='drenar'&&api.oponente(p).deckId==='nl'&&G.mare>0&&p.inf>=2&&p.dreno!==G.rodada){
      p.dreno=G.rodada;p.inf-=2;gastou(p,2);Horizontes.mare(-1);
    }else if(p.deckId==='mx'&&p.divida>0&&k==='quitar'&&p.inf>=1){
      p.inf--;gastou(p,1);Horizontes.divida(p,-1);
    }else if(p.deckId==='mx'&&k==='ritual'&&p.ritual!==G.rodada&&p.campo.includes(u)){
      p.ritual=G.rodada;Horizontes.sacrificar(p,u);
    }else return false;
    limpar();
    fx('acaoNacao',{p,acao:k,alvo:u});
    if(G.vencedor===null)passarVez();
    return true;
  };
  const ACOES = ['comprarNegro','acaoNacao','anular', 'jogar', 'usarPoder', 'atacar', 'bloquear', 'passar', 'fundir', 'comprarMercado', 'renovarMercado', 'escolherCartaMundo', 'ofertar', 'usarBencao', 'escolherDescoberta', 'escolherEvento', 'responderMao', 'trocarMao', 'manterMao', 'escolherHeroi', 'responderAno', 'tesouro'];
  const ser = v => {
    if (v == null || typeof v !== 'object') return v === undefined ? null : v;
    if (G.jog.includes(v)) return { P: v.i };
    if (v.uid != null && v.d) return { C: v.uid };
    if (Array.isArray(v)) return v.map(ser);
    return { O: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ser(x)])) };
  };
  const acharCarta = id => api.acharUnidade(id) || G.jog.flatMap(p => [...p.mao, ...(p.escrituras||[]), ...p.segredos, ...p.continuas,...(p.expedicoes||[]).map(e=>e.u)]).find(c => c.uid === id) || null;
  const des = v => {
    if (v == null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(des);
    if ('P' in v) return G.jog[v.P];
    if ('C' in v) return acharCarta(v.C);
    return Object.fromEntries(Object.entries(v.O || {}).map(([k, x]) => [k, des(x)]));
  };
  api.resumo = () => G ? [G.rodada, G.vez, G.fase, uid, G.mare||0, G.negro?.join(), G.mercado.map(x=>x.id).join(), G.pilha.map(x=>x.id+':'+x.p+':'+(x.reviver||[]).join(',')+':'+(x.recurso||0)).join(','), ...G.jog.map(p => [p.ultimaCompraNegro??-99,p.oferta||0,p.ofertaEvolucao||0,p.auLeitoPronto||0,p.auGaleriaPronta||0,[...p.campo,...p.continuas].filter(c=>c.d.manual).map(c=>c.uid+":"+ (c.manualRodada||0)).join(","),(p.auVeios||[]).join(','),(p.auEspecies||[]).join(','),p.dominioEscolhido||'',p.vinculoRodada||0,p.efeitosDominio||0,JSON.stringify(p.vinculos||{}),JSON.stringify(p.usosDominio||{}),[...(p.tiposDominio||[])].join(','),p.votos||0,p.votoPreparado||0,p.viagemRodada||0,p.viagens||0,p.expSelecionada||0,[...(p.rotasVisitadas||[])].join(","),(p.expedicoes||[]).map(e=>[e.u.uid,e.rota,e.volta,e.u.permAtk,e.u.permVida,e.u.dano,[...e.u.kw].join(",")].join(":")).join(","),p.formacoes||0,p.formacaoPreparada||0,p.papelEscolhido||"",p.moedas,p.saques,p.tracos,p.tinta,p.posicao,(p.escrituras||[]).map(c=>c.uid+':'+c.id+':'+c.seq).join(','),p.mortos.join(','),[...(p.obras||[])].join(','),(p.ultimas||[]).join(','),p.baixar,p.divida,p.quitados,p.coroa,p.cheias,p.obras?.size,p.capital, p.inf, p.reserva, p.mao.length, p.deck.length, p.campo.map(u => u.uid + ':' + (u.primeiraMascara?1:0)+(u.primeiraIlha?1:0)+(u.primeiroComercio?1:0)+':' + api.atk(u) + '/' + api.vida(u) + ':' + (u.papelRodada===G.rodada?u.papelTemp:'')+':'+(u.votosGuerreiro||0)).join(',')].join('-'))].join('|') : '';
  const DA_TROCA = ['trocarMao', 'manterMao'];
  const resumoTroca = p => [p.i, p.mao.map(c => c.uid).join(','), p.deck.map(c => c.uid).join(',')].join('|');
  let recebendo = false, dentro = 0;
  for (const nome of ACOES) {
    const original = api[nome];
    api[nome] = (...args) => {
      const manda = G && G.online && api.rede && !recebendo && !dentro && !simulando && args[0] === G.jog[G.online.eu];
      const a = manda ? args.map(ser) : null, g = G;
      dentro++;
      let r;
      try { r = original(...args); if(r && G?.inicioMundo && !G.pendente && dentro===1)retomarRodada(); } finally { dentro--; }
      if (manda && r) api.rede.enviar({ f: nome, a, h: G === g ? (DA_TROCA.includes(nome) ? resumoTroca(args[0]) : api.resumo()) : '' });
      return r;
    };
  }
  /* Devolve 'ok', 'fim' (o rival desistiu ou já acabou) ou 'perdeu' (os dois lados não estão mais iguais). */
  api.receber = msg => {
    if (!G || !G.online) return 'fim';
    if (msg.sair) { if (G.vencedor === null) fim(G.online.eu, 'O rival desistiu do duelo.'); return 'fim'; }
    if (G.vencedor !== null) return 'fim';
    if (!ACOES.includes(msg.f) || !Array.isArray(msg.a)) return 'perdeu';
    const args = msg.a.map(des);
    if (args[0] !== G.jog[1 - G.online.eu]) return 'perdeu';
    recebendo = true;
    let r = false;
    try { r = api[msg.f](...args); } catch (e) { r = false; } finally { recebendo = false; }
    return r && msg.h === (DA_TROCA.includes(msg.f) ? resumoTroca(args[0]) : api.resumo()) ? 'ok' : 'perdeu';
  };
  api.semVencedor = motivo => { if (G && G.vencedor === null) { G.vencedor = -1; G.motivo = motivo; log(motivo, 'fim'); fx('fim', { vencedor: -1, motivo }); } };
  /* ───────── simulação (a IA pensa aqui) ─────────
   * Cartas e definições não mudam durante o duelo: são compartilhadas. Só o que muda é copiado. O que o jogador i não vê
   * (mão e Segredos do rival, ordem dos decks, próximos Eventos) é sorteado de novo: a IA não espia. */
  function clonar(i) {
    // Copie também filas, equipamentos e contadores mutáveis de cada nação.
    const copia = api.foto(), jog = copia.jog;
    for (const p of jog) {
      p.ia = true;
      p.sorteTroca = null;
      embaralhar(p.deck);
    }
    const r = jog[1 - i];
    const vistas = r.mao.filter(c => c.publica);
    const oculto = embaralhar([...r.mao.filter(c => !c.publica), ...r.deck, ...r.segredos]);
    const nSeg = r.segredos.length, nMao = r.mao.length - vistas.length;
    r.segredos = [];
    for (const c of oculto) if (r.segredos.length < nSeg && c.d.tipo === 'segredo' && !r.segredos.some(x => x.id === c.id)) r.segredos.push(c);
    const resto = oculto.filter(c => !r.segredos.includes(c));
    r.mao = [...vistas, ...resto.slice(0, nMao)];
    r.deck = resto.slice(nMao);
    copia.log = [];
    copia.pendente = null;
    copia.pendFila = [];
    if (copia.mundoFila) embaralhar(copia.mundoFila);
    return copia;
  }
  /* Replay: uma cópia exata do estado (as definições das cartas são compartilhadas; o resto é copiado). */
  let estaticos = null;
  function marcarEstaticos() {
    estaticos = new WeakSet();
    const visita = o => { if (!o || typeof o !== 'object' || estaticos.has(o)) return; estaticos.add(o); for (const v of Object.values(o)) visita(v); };
    for (const R of [AR_CARTAS, AR_LIDERES, AR_SAGAS, AR_DECKS, AR_HEROIS, AR_FUSOES, AR_KW, typeof AR_MUNDO !== 'undefined' ? AR_MUNDO : null, typeof AR_SIGNOS !== 'undefined' ? AR_SIGNOS : null, typeof AR_CLIMAS !== 'undefined' ? AR_CLIMAS : null]) visita(R);
  }
  api.foto = () => {
    if (!G) return null;
    if (!estaticos) marcarEstaticos();
    const vistos = new Map();
    const copia = v => {
      if (!v || typeof v !== 'object' || estaticos.has(v)) return v;
      if (vistos.has(v)) return vistos.get(v);
      let c;
      if (v instanceof Set) { c = new Set(); vistos.set(v, c); for (const x of v) c.add(copia(x)); return c; }
      if (v instanceof Map) { c = new Map(); vistos.set(v, c); for (const [k, x] of v) c.set(k, copia(x)); return c; }
      if (Array.isArray(v)) { c = []; vistos.set(v, c); for (const x of v) c.push(copia(x)); return c; }
      c = {}; vistos.set(v, c);
      for (const k of Object.keys(v)) c[k] = k === 'log' ? v[k].slice() : copia(v[k]);
      return c;
    };
    return copia(G);
  };
  /* Mostra uma fotografia (o replay só olha; não joga a partir dela). */
  api.verFoto = f => { G = f; };
  api.simular = (i, fn, semente = Math.random() * 4294967296) => {
    const anterior = simulando, rand = api.rand;
    api.rand = sorteio(semente);
    const G0 = G, uid0 = uid, ouv = api.ouvinte, esc = api.escolhaGrito;
    api.ouvinte = null; api.escolhaGrito = null; simulando = true;
    try { G = clonar(i); return fn(G); } finally { api.rand = rand; G = G0; uid = uid0; api.ouvinte = ouv; api.escolhaGrito = esc; simulando = anterior; }
  };
  /* Oráculo: resolve uma cópia isolada da pilha atual. Não consulta cartas
   * ocultas, não usa o RNG da partida e não envia ações pela rede.
   * Cartas desconhecidas mantêm apenas a quantidade; se algum efeito exigir
   * sua identidade ou uma escolha, o resultado é explicitamente condicional. */
  api.preverPilha = (i=0) => {
    if(!G||!G.pilha.length||G.pendente||![0,1].includes(i))return null;
    const partida=G,uid0=uid,rand=api.rand,ouv=api.ouvinte,grito=api.escolhaGrito,sim=simulando,orig=origem,mordidas0=mordidas.slice();
    const avisos=new Set(),passos=[];
    const aleatorio=sorteio(0xA12F3821);
    const ocultoD=new Proxy({id:'__visao_oculta',nome:'Carta desconhecida',tipo:'oculta',custo:0,kw:[],nacao:'',texto:''},{
      get(o,k){if(k!=='nome')avisos.add('identidade de cartas ocultas');return o[k];}
    });
    const ocultar=c=>({uid:c.uid,get id(){avisos.add('identidade de cartas ocultas');return '__visao_oculta';},d:ocultoD,dono:c.dono});
    const foto=()=>{
      const unidades=[...api.todas(),...G.jog.map(p=>p.peste).filter(Boolean)].map(u=>({
        uid:u.uid,id:u.id,nome:u.d.nome,dono:u.dono,ataque:api.atk(u),vida:Math.max(0,api.vida(u)),max:api.vidaMax(u),
        barreira:api.temKw(u,'barreira'),gelo:u.gelo||0,atordoado:!!u.atordoado,
        efeitos:Object.keys(AR_KW).filter(k=>api.temKw(u,k))
      }));
      const lados=G.jog.map(p=>({i:p.i,capital:p.capital,inf:p.inf,reserva:p.reserva,mao:p.mao.length,deck:p.deck.length,
        ouro:p.moedas||0,veios:p.auVeios?.length||0,sangue:p.sangue||0,divida:p.divida||0,saga:p.saga?.feitos?.size||0}));
      return {unidades,lados,mare:G.mare||0,ano:G.ano||null,noite:G.noite??null,vencedor:G.vencedor};
    };
    try{
      G=api.foto();simulando=true;api.ouvinte=null;api.escolhaGrito=null;
      api.rand=()=>{avisos.add('sorteios');return aleatorio();};
      for(const p of G.jog){
        p.ia=false;p.sorteTroca=null;p.deck=p.deck.map(ocultar);
        if(p.i!==i){
          p.mao=p.mao.map(c=>c.publica?c:ocultar(c));
          if(p.segredos.length)avisos.add('Segredos não revelados do rival');
          p.segredos=[];
        }
      }
      // Eventos futuros não revelados não fazem parte da previsão.
      G.mundoFila=null;G.pendente=null;G.pendFila=[];
      const antes=foto();
      let anterior=antes;
      resolverPilha((it,estado)=>{
        const depois=foto();
        passos.push({nome:it.P?.nome||it.c?.d?.nome||'Efeito',dono:it.p,estado,antes:anterior,depois});
        anterior=depois;
      });
      if(G.pendente||G.pendFila.length)avisos.add('escolhas pendentes');
      if(G.pilha.length)avisos.add('efeitos restantes após o fim da partida');
      return {antes,depois:foto(),passos,avisos:[...avisos],parcial:false};
    }catch(e){
      // Efeitos dependentes de informação desconhecida podem não formar uma
      // posição válida. Nunca mostre um resultado fictício como certeza.
      return {antes:null,depois:null,passos:[],avisos:['efeito dependente de informação ou escolha ainda desconhecida'],parcial:true};
    }finally{
      G=partida;uid=uid0;api.rand=rand;api.ouvinte=ouv;api.escolhaGrito=grito;simulando=sim;origem=orig;
      mordidas.splice(0,mordidas.length,...mordidas0);
    }
  };
  return api;
})();
