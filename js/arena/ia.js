/* Lendas das Nações — Arena: IA.
 * Duas camadas:
 *  1. Instinto (instinto(p)): regras simples que fazem UMA ação na hora. É rápido e também joga os futuros imaginados.
 *  2. Raciocínio (pensar): lista as jogadas possíveis, imagina cada uma em vários futuros (AR.simular, com o que ela não vê
 *     sorteado), joga os dois lados no instinto por algumas rodadas, dá nota à posição final e fica com a melhor.
 * Níveis: 'normal' = só instinto; 'dificil' e 'mestre' = raciocínio com mais ou menos tempo. */
const AR_IA = (() => {
  const ia = {};
  // A política rápida também joga os futuros avaliados pelo Difícil e pelo Mestre.
  const base = Object.freeze({defesa:6, troca:0, pressao:0, ataque:0, vida:0, chave:0, abertura:0});
  const ativa = Object.freeze({...base,...globalThis.AR_POLITICA});
  let politicas = [ativa,ativa];
  ia.base = base;
  ia.configurarTreino = (a,b) => { politicas = a && b ? [a,b] : [ativa,ativa]; };
  // Os ajustes se somam ao perfil treinado, inclusive nas partidas simuladas.
  const estilo=(nome,ataque,vida,pressao,defesa,troca,chave,blefe=0)=>({nome,ataque,vida,pressao,defesa,troca,chave,blefe});
  ia.estilos={
    br:estilo('Ritmo coletivo',.2,.1,2,-1,1,.3),
    jp:estilo('Preservar evoluções',0,.35,-1,0,-2,.6,12),
    es:estilo('Improvisar combinações',.1,0,1,0,1,.7,18),
    gr:estilo('Vencer duelos',.25,.2,0,1,1,.3),
    no:estilo('Preparar o leviatã',.08,.2,0,1,-1,.7),
    pt:estilo('Recuperar perdas',.1,.1,0,-1,3,.4,10),
    pg:estilo('Esperar o evento',0,.25,-2,2,0,.8,17),
    ie:estilo('Proteger o campeão',0,.4,1,1,-3,1,12),
    cn:estilo('Alinhar o zodíaco',0,.12,-1,1,-1,.9,16),
    ru:estilo('Conter ameaças',0,.28,-2,2,1,.55,22),
    oe:estilo('Caçar recompensas',.26,0,1,0,2,.45,25),
    pe:estilo('Sobreviver até o ocaso',0,.25,-2,3,1,.55),
    th:estilo('Concentrar força',.32,.1,2,-1,-2,.9),
    dr:estilo('Emboscar à noite',.16,.08,1,0,2,.6,24),
    rm:estilo('Capturar e incorporar',.1,.22,0,1,1,.6,10),
    au:estilo('Explorar os veios',.12,.05,1,0,2,.7),
    ma:estilo('Escoltar a caravana',.14,.16,2,-1,-1,.5),
    mn:estilo('Atacar sem trégua',.45,-.18,5,-3,3,.2),
    eg:estilo('Resistir até a aurora',-.1,.42,-3,4,2,.8,20),
    kr:estilo('Compor sequências',0,.1,0,1,0,.55,15),
    nl:estilo('Preparar a cheia',.12,.18,0,1,0,.6,13),
    mx:estilo('Arriscar com oferendas',.25,0,2,-2,2,.5,8),
    bs:estilo('Saquear e financiar a tripulação',.28,.16,3,-1,1,.65,18),
    ng:estilo('Preservar os portadores',.15,.2,1,1,0,.65),
    id:estilo('Dominar e proteger as ilhas',.08,.32,-1,2,-1,.8)
  };
  const perfis=new WeakMap();
  const perfil=p=>{
    const b=politicas[p.i],e=ia.estilos[p.deckId];
    if(!e)return b;
    const aurora=p.deckId==='eg'&&AR.estado().rodada>=10;
    const noite=p.deckId==='dr'&&AR.noite();
    const chave=p.deckId+(aurora||noite?'2':'1');
    if(!perfis.has(b))perfis.set(b,new Map());
    const cache=perfis.get(b);
    if(cache.has(chave))return cache.get(chave);
    const x={...b};
    for(const k of ['ataque','vida','pressao','defesa','troca','chave'])x[k]+=e[k];
    if(aurora){x.pressao+=7;x.ataque+=.5;}
    if(noite)x.pressao+=4;
    cache.set(chave,x);
    return x;
  };
  // Um passe antes do ataque adversário pode sugerir uma resposta.
  // A decisão usa somente informação pública do rival e a mão da própria IA.
  ia.blefar=p=>{
    const g=AR.estado(),r=AR.oponente(p),chance=ia.estilos[p.deckId]?.blefe;
    if(!chance||g.passes||g.atacou||g.estandarte!==r.i||p.inf+p.reserva<3||!p.mao.length||
       !p.campo.length||p.capital<=r.campo.reduce((v,u)=>v+atk(u),0)||!r.campo.length||
       p.mao.some(c=>AR.resposta(c.d)||c.d.tipo==='unidade'&&AR.podeJogar(p,c)))return false;
    return (g.rodada*37+p.i*13+p.capital*3+p.mao.length*17)%100<chance;
  };
  const fortao = p => Math.max(0, ...p.campo.map(u => AR.atk(u)));
  const DANO = { a_kr_29:3, a_kr_33:1, a_gl_ruina:5, a_bs_canhoes: p=>3+Number(p.moedas>0), a_bs_canhoneiro:3, a_mn_7: 3, a_eg_9: 5, a_ma_vento: 3, a_au_clarao: p => p.auVeios?.length ? 4 : 2, a_oe_saque: 2, a_cn_foguetes: 3, b_a_cn_tigre: 3, a_cn_ruyi: 3, a_jp_flecha: 4, a_jp_corte: p => fortao(p), a_es_moinhos: p => fortao(p), a_gr_leao: 4, a_ru_maca: 3, a_ru_estilhaco: 2, a_ru_strelets: 1, a_pg_elementos: () => AR.clima() === 'guerra' ? 3 : 2, a_gl_polvora: 2, a_ie_funda: 2, a_ie_duelo: p => { const c = AR.campeao(p); return c ? AR.atk(c) : 0; }, a_jp_asparco: 1, a_jp_samarco: 2, a_jp_iai: 2, a_es_seguiriya: 2, a_es_taconeo: 1, a_es_cantaor: 1, a_es_bailaora: 2, a_gr_lanca: 2, a_gr_arqueiro: 1, a_gr_zeus: 3,
    a_pt_fado: p => Math.max(1, Math.min(3, p.saudade || 0)),
    a_no_onda: p => Math.max(2, 1 + AR.crescimento(p)), a_in_9:3, a_ca_12:4, a_vn_9:3, a_vn_12:2 };
  const danoDe = (p, id) => typeof DANO[id] === 'function' ? DANO[id](p) : DANO[id] || AR_CARTAS[id]?.danoSuporte;
  const ATORDOA = new Set(['a_br_jeitinho', 'a_no_rede', 'a_cn_fogos']);
  /* Descobrir: a melhor das 3 opções (Unidade que caiba em breve, senão Tática). */
  ia.melhorDescoberta = (p, ids) => ids.slice().sort((a, b) => notaDesc(p, AR_CARTAS[b]) - notaDesc(p, AR_CARTAS[a]))[0];
  const notaDesc = (p, d) => d.tipo === 'unidade' ? d.custo * 2 + (d.atk + d.vida) / 2 + (d.custo <= p.maxInf + 1 ? 6 : -8) + ((d.kw || []).includes('lenda') ? 4 : 0) : 6 + ((DANO[d.id] || AR_CARTAS[d.id]?.danoSuporte) ? 3 : 0);
  /* O Clímax do rival (El Duende) é o alvo número 1. */
  const ameaca = u => u.d.climax ? 500 : 0;
  const atk = u => AR.atk(u), vida = u => AR.vida(u);
  const temKw = (u, k) => AR.temKw(u, k);
  const valorU = u => u.d.custo * 2 + atk(u) + vida(u);

  /* Alvo de um efeito: dano mata o que puder (o mais valioso); atordoar pega o mais forte; buffs vão para quem luta. */
  ia.melhorAlvo = (p, d, xs) => {
    if (!xs.length) return null;
    const G = AR.estado();
    const inimigo = xs[0].dono !== p.i || xs.some(u => u.d.peste);
    if(d.id==='a_kr_30')return xs.slice().sort((a,b)=>Math.min(b.dano,4)-Math.min(a.dano,4)||valorU(b)-valorU(a))[0];
    if(d.id==='a_kr_33')return xs.slice().sort((a,b)=>Number(!!a.atordoado)-Number(!!b.atordoado)||ameaca(b)-ameaca(a))[0];
    let nota;
    if (inimigo) {
      const n = danoDe(p, d.id);
      nota = n ? (u => u.d.peste ? (vida(u) <= n ? 60 : 5) : ameaca(u) + (vida(u) <= n && !temKw(u, 'barreira') ? 100 + valorU(u) : atk(u) / 2)) : (u => u.d.peste ? -100 : ameaca(u) - (d.gela && AR.congelada(u) ? 25 : 0) + atk(u) * 3 + (AR.emCombate(u) ? 5 : 0) + u.d.custo);
    } else {
      nota = u => (AR.emCombate(u) ? 50 : 0) + atk(u) + (G && G.estandarte === p.i && !G.atacou ? atk(u) : 0) + vida(u) / 2;
    }
    return xs.slice().sort((a, b) => nota(b) - nota(a))[0];
  };

  /* ───────── bloqueios ───────── */
  function bloquear(p) {
    const G = AR.estado();
    const pares = G.combate.pares.filter(x => !x.b).sort((x, y) => atk(y.a) - atk(x.a));
    const ocupados = new Set(G.combate.pares.filter(x => x.b).map(x => x.b));
    const livres = (tudo = false) => p.campo.filter(b => !ocupados.has(b) && !b.atordoado && !temKw(b, 'imprudente') && (tudo || !b.d.climax));
    const mapa = {};
    let livre = pares.reduce((s, x) => s + atk(x.a), 0);
    const aguenta = (b, a) => temKw(b, 'barreira') || atk(a) - (temKw(b, 'robusto') ? 1 : 0) < vida(b);
    const derruba = (b, a) => !temKw(a, 'barreira') && atk(b) - (temKw(a, 'robusto') ? 1 : 0) >= vida(a);
    const sobrevive = (b, a) => aguenta(b, a) || (AR.golpeiaAntes(b, false) && !AR.golpeiaAntes(a, true) && derruba(b, a));
    const mata = (b, a) => derruba(b, a) && !(AR.golpeiaAntes(a, true) && !AR.golpeiaAntes(b, false) && !aguenta(b, a));
    for (const x of pares) {
      const cand = livres().filter(b => AR.podeBloquear(b, x.a));
      const escolha = cand.filter(b => mata(b, x.a) && sobrevive(b, x.a)).sort((b, c) => valorU(b) - valorU(c))[0]
        || cand.filter(b => sobrevive(b, x.a)).sort((b, c) => valorU(b) - valorU(c))[0]
        || cand.filter(b => mata(b, x.a) && valorU(b) <= valorU(x.a) + perfil(p).troca).sort((b, c) => valorU(b) - valorU(c))[0];
      if (escolha) { mapa[x.a.uid] = escolha; ocupados.add(escolha); livre -= temKw(x.a, 'esmagar') ? Math.min(atk(x.a), vida(escolha)) : atk(x.a); }
    }
    /* Capital em perigo: sacrifica os menores nos maiores atacantes. */
    for (const x of pares) {
      if (mapa[x.a.uid]) continue;
      if (livre < p.capital && p.capital - livre > perfil(p).defesa) break;
      const cand = livres(livre >= p.capital).filter(b => AR.podeBloquear(b, x.a)).sort((b, c) => valorU(b) - valorU(c));
      if (cand[0]) { mapa[x.a.uid] = cand[0]; ocupados.add(cand[0]); livre -= atk(x.a); }
    }
    return AR.bloquear(p, mapa);
  }

  /* ───────── janela de Táticas no combate ───────── */
  function janela(p) {
    const G = AR.estado();
    const meu = u => u.dono === p.i;
    const rapidas = AR.cartasDisponiveis(p).filter(c => AR.resposta(c.d) && AR.podeJogar(p, c));
    for (const c of rapidas) {
      const alvos = AR.alvosDaCarta(p, c);
      if (ATORDOA.has(c.id)) {
        const defendo = G.combate.atacante !== p.i;
        const x = defendo
          ? G.combate.pares.filter(y => !y.b && !y.bloqueado).map(y => y.a).sort((a, b) => atk(b) - atk(a))[0]
          : G.combate.pares.filter(y => y.b && atk(y.b) >= vida(y.a)).map(y => y.b)[0];
        if (x && (!defendo || atk(x) >= 3 || atk(x) >= p.capital)) return AR.jogar(p, c, x);
      } else if (c.d.gela && c.d.alvo) {
        /* Gelo no meio do combate: tira Ataque de quem está batendo em mim. */
        const x = alvos.filter(u => AR.emCombate(u) && !u.d.peste && atk(u) >= 2).sort((a, b) => atk(b) - atk(a))[0];
        if (x) return AR.jogar(p, c, x);
      } else if ((DANO[c.id] || AR_CARTAS[c.id]?.danoSuporte)) {
        const x = alvos.filter(u => AR.emCombate(u) && vida(u) <= danoDe(p, c.id) && !temKw(u, 'barreira')).sort((a, b) => valorU(b) - valorU(a))[0];
        if (x) return AR.jogar(p, c, x);
      } else if (c.d.alvo && c.d.alvo.quem === 'aliado') {
        /* Salva quem vai cair (ou vira a luta). */
        for (const y of G.combate.pares) {
          const mine = meu(y.a) ? y.a : y.b && meu(y.b) ? y.b : null;
          const outro = mine === y.a ? y.b : y.a;
          if (!mine || !outro || !alvos.includes(mine)) continue;
          if (atk(outro) >= vida(mine) && !temKw(mine, 'barreira')) return AR.jogar(p, c, mine);
        }
      } else if (!c.d.alvo && c.id !== 'a_cn_roda') {
        const meusNaLuta = G.combate.pares.filter(y => meu(y.a) || (y.b && meu(y.b))).length;
        if (meusNaLuta >= 2) return AR.jogar(p, c, null);
      }
    }
    return AR.passar(p);
  }

  /* ───────── fase de ação ───────── */
  function escolherAtaque(p) {
    const r = AR.oponente(p);
    let cand = p.campo.filter(u => AR.podeSerAtacante(u));
    if(AR.estado().mare>=4)cand=AR.filtrarMare(cand.sort((a,b)=>atk(b)-atk(a)));
    if (!cand.length) return null;
    const bloq = r.campo.filter(b => !b.atordoado && !AR.congelada(b) && !temKw(b, 'imprudente'));
    const limite = AR.limiteAtaque(p);
    if (cand.length > limite) { cand.sort((a, b) => atk(b) - atk(a)); cand.length = limite; }
    if(p.deckId==='vn'){
      const ord=NovasRotas.ordenar(p,cand);
      const {roles,completa}=NovasRotas.analise(ord);
      if(!completa&&roles.some((_,i)=>NovasRotas.bonusPar(roles,completa,i))&&ord.reduce((s,u,i)=>s+atk(u)+Number(NovasRotas.bonusPar(roles,completa,i)),0)>=r.campo.reduce((s,u)=>s+atk(u),0))return ord;
      if(completa&&(ord.reduce((s,u)=>s+atk(u),0)+ord.length*NovasRotas.bonusFormacao()>=r.campo.reduce((s,u)=>s+atk(u),0)||(p.formacoes||0)<3))return ord;
    }
    const est = (u, n) => atk(u) + (temKw(u, 'ginga') && n >= AR.GINGA_MIN ? 1 : 0);
    const total = cand.reduce((s, u) => s + est(u, cand.length), 0);
    const passa = danoSemBloqueio(cand, r);
    if (passa >= r.capital || (!bloq.length && total > 0) ||
        (passa > 0 && r.capital - passa <= perfil(p).pressao)) return cand;
    let n = cand.length;
    let sel = cand;
    for (let k = 0; k < 2; k++) {
      sel = cand.filter(u => {
        if (u.d.ficha && temKw(u, 'ginga') && n >= AR.GINGA_MIN) return true;
        const a = est(u, n);
        return !bloq.some(b => AR.podeBloquear(b, u) && atk(b) - (temKw(u, 'robusto') ? 1 : 0) >= vida(u) && !temKw(u, 'barreira') && a < vida(b));
      });
      n = sel.length;
    }
    return sel.length ? sel : null;
  }
  function desafiosPara(p, sel) {
    const r = AR.oponente(p);
    const mapa = {};
    const usados = new Set();
    for (const u of sel) {
      if (!temKw(u, 'desafio')) continue;
      const x = r.campo.filter(e => !e.atordoado && !usados.has(e) && (e.d.climax || (atk(u) >= vida(e) && atk(e) < vida(u)))).sort((a, b) => ameaca(b) - ameaca(a) || valorU(b) - valorU(a))[0];
      if (x) { mapa[u.uid] = x; usados.add(x); }
    }
    return mapa;
  }
  const G0 = () => AR.estado();
  /* Estilhaço de Gelo na mão: joga antes de invocar, se a Capital aguenta com folga. */
  const querEstilhaco = p => { const v = AR.estilhacosNaMao(p); return v > 0 && p.capital > v + 6 && p.mao.some(c => c.d.tipo === 'unidade' && AR.podeJogar(p, c)); };
  function valeLenta(p, c) {
    const r = AR.oponente(p);
    switch (c.id) {
      case 'a_kr_28': {const xs=Horizontes.opcoesCorrecao(p),n=Horizontes.escolherCorrecao(p,xs);if(!n)return false;const a=Horizontes.casas(p),{pos,tinta}=Horizontes.desCorrecao(n);const antes=Horizontes.compativeis(a).length;a[pos]=tinta;return Horizontes.receitas.includes(a.join(''))||(!antes&&Horizontes.compativeis(a).length>0);}
      case 'a_kr_29': return r.campo.length>0;
      case 'a_kr_30': return p.capital<=18||p.campo.some(u=>u.dano>0);
      case 'a_kr_31': case 'a_kr_32': return false; // guarde as defesas para responder
      case 'a_kr_33': return r.campo.length>0;
      case 'a_kr_34': return p.mao.length<=6||p.capital<20;
      case 'a_kr_35': return p.campo.length>0;
      case 'a_kr_36': return r.campo.length>0||p.capital<=18;
      case 'a_bs_bandeira': return AR.ataqueNormal(p)&&p.campo.some(AR.podeSerAtacante)&&(AR.estado().rodada<=5||p.campo.some(u=>!AR.temKw(u,'saquear')));
      case 'a_bs_mapa': return p.mao.length<=6&&p.deck.length>2;
      case 'a_bs_bau': return p.moedas<2&&p.capital>=12&&p.mao.some(x=>x.d.recurso?.tipo==='ouro');
      case 'a_mx_8': return !(p.divida>1)&&p.mao.length<=5;
      case 'a_mx_10': return p.mortos.length>=2&&p.campo.length<AR.CAMPO_MAX&&AR.ataqueNormal(p);
      case 'a_mx_11': return p.divida>=2||p.capital<=10;
      case 'a_kr_13': case 'a_kr_19': return AR.quantidadeReviver(p,c)>0;
      case 'a_kr_15': return p.capital<=17||p.campo.some(u=>u.dano>0);
      case 'a_kr_22': case 'a_kr_24': return p.campo.length>0&&AR.ataqueNormal(p);
      case 'a_kr_23': return p.capital<=17||p.mao.length<=5;
      case 'a_kr_25': return p.campo.length>0;
      case 'a_kr_26': return r.campo.length>0;
      case 'a_kr_27': return p.campo.length>=2||p.capital<=18;
      case 'a_kr_18': return p.capital>3&&r.campo.some(x=>x.d.custo>=3);
      case 'a_kr_9': case 'a_kr_12': case 'a_kr_14': case 'a_kr_16': case 'a_mx_13': return r.campo.length>0;
      case 'a_kr_11': case 'a_kr_17': case 'a_nl_11': return p.campo.length>0;
      case 'a_nl_12': case 'a_nl_17': return p.campo.length<AR.CAMPO_MAX;
      case 'a_eg_7': return r.campo.length >= 2;
      case 'a_in_11': case 'a_ca_11': return p.capital<=17||p.campo.some(u=>u.dano>=2);
      case 'a_in_12': return p.mao.length<=6&&p.deck.length>3;
      case 'a_ng_11': return AR.quantidadeReviver(p,c)>0;
      case 'a_ng_14': return Dominios.total(p)>=2;
      case 'a_id_8': return p.capital<AR_AJUSTES.capital||Dominios.total(p)>0;
      case 'a_ca_10': return NovasRotas.podeAdiantar(p)||p.campo.length>0;
      case 'a_ca_15': return NovasRotas.podeAdiantar(p)||p.mao.length<=5;
      case 'a_vn_15': return r.campo.length>=2;
      case 'a_mn_8': case 'a_mn_9': return AR.ataqueNormal(p) && p.campo.length >= (c.id === 'a_mn_9' ? 2 : 1);
      case 'a_ru_lasca': return querEstilhaco(p);
      case 'a_br_feijoada': case 'a_jp_cha': case 'a_es_fiesta': case 'a_gr_oraculo': return p.mao.length <= 6;
      case 'a_gl_contrato': case 'a_no_hidromel': case 'a_pg_ciclo': case 'a_pg_tremor': case 'a_gl_rota': case 'a_ie_fergus': return p.mao.length <= 7;
      case 'a_cn_anonovo': return p.mao.length <= 8;
      case 'a_br_quilombo': return p.campo.length >= 2;
      case 'a_pg_chama': case 'a_ru_caldeirao': return r.campo.length >= 2;
      case 'a_pt_sagres': case 'a_pt_especiarias': return p.mao.length <= 8;
      case 'a_es_moinhos': return r.campo.some(u => u.d.climax || vida(u) <= fortao(p));
      case 'a_cn_arte': return p.campo.length >= 3;
      case 'a_ru_nevasca': return r.campo.length >= 2;
      case 'a_pg_meteoro': return r.campo.filter(u => vida(u) <= 2).length >= 2;
      case 'a_gl_chifre': return G0().estandarte === p.i && !G0().atacou && p.campo.length >= 3;
      case 'a_pt_astrolabio': return p.mao.length <= 7;
      case 'a_pt_mar': return r.campo.filter(u => vida(u) <= 2).length - p.campo.filter(u => vida(u) <= 2).length >= 2;
      case 'a_no_onda': return r.campo.some(u => u.d.climax || vida(u) <= danoDe(p, c.id));
      case 'a_au_espiral': return !!p.auVeios?.length && p.campo.length < AR_AJUSTES.campoMax;
      case 'a_ie_duelo': { const k = AR.campeao(p); return !!k && r.campo.some(u => atk(k) >= vida(u) && atk(u) < vida(k)); }
      case 'a_gr_zeus': return r.campo.length >= 2 || r.campo.some(u => u.d.climax || vida(u) <= 3);
      case 'a_br_roda': return p.campo.length <= AR.CAMPO_MAX - 2;
      case 'a_br_pororoca': return r.campo.filter(u => vida(u) <= 2).length >= 2 || r.campo.length >= 4;
      case 'a_br_desfile': return p.campo.length >= 3;
      case 'a_jp_reencarnacao': return p.campo.length < AR.CAMPO_MAX;
      default: return !!(c.d.alvo ? AR.alvosDaCarta(p, c).length : true);
    }
  }
  // O Instinto guarda recursos se o bônus não mudar a situação; o Mestre
  // também simula TODAS as quantidades declaradas (inclusive zero).
  ia.recurso=(p,d,a,xs)=>{
    if(d.recurso?.tipo==='tinta')return Horizontes.escolherCorrecao(p,xs);
    const max=xs.at(-1)||0;if(!max)return 0;
    const v=a?vida(a):0;
    switch(d.id){
      case 'a_bs_contrabandista':return p.mao.length<=4&&p.deck.length>2?1:0;
      case 'a_bs_anne':return 1;
      case 'a_bs_amaldicoado':return p.capital<=AR_AJUSTES.capital-3?2:0;
      case 'a_bs_navio':return a?Math.min(max,Math.max(1,v)):0;
      case 'a_bs_canhoes':return a&&v===4&&!temKw(a,'barreira')?1:0;
      case 'a_bs_motim':return a&&!temKw(a,'barreira')&&(v<=3||atk(a)>=5)?2:0;
      case 'a_au_clarao':return a&&!temKw(a,'barreira')&&v>2&&v<=4?1:0;
      default:return d.recurso?.tipo==='veio'&&a&&(p.auVeios.length>=3||AR.ataqueNormal(p)&&atk(a)>=3&&p.campo.length>=3)?1:0;
    }
  };
  function notaManual(p,a){
    const g=AR.estado(),r=AR.oponente(p),m=a.fonte.d.manual,u=a.alvo;
    if(m.gelo)return u?(vida(u)<=m.gelo?12:2)+atk(u)*.7+Number(!!u.d.campeao)*2:0;
    if(m.eco){
      const c=AR.clima();
      return c==='vida'?Math.min(2,AR_AJUSTES.capital-p.capital)+p.campo.filter(x=>x.dano>0).length:
        c==='guerra'?(AR.ataqueNormal(p)?p.campo.filter(AR.podeSerAtacante).length:0):
        r.campo.length?(r.campo.some(x=>vida(x)<=1)?7:2):0;
    }
    if(m.variantes){
      const n=g.mare||0,terra=x=>Horizontes.terra(x),ali=p.campo.filter(terra).length,riv=r.campo.filter(terra).length;
      if(a.k.endsWith('-subir'))return n===4?(riv>ali||!ali?7:-1):n===3?2+riv-ali:n===2?2+riv-ali:3;
      return n>=3&&ali>riv?3+ali-riv:0;
    }
    if(m.ataque)return AR.ataqueNormal(p)?(u?atk(u)+Number(!temKw(u,'rapido')):p.campo.length):0;
    if(m.tipo==='procurado')return u?3+atk(u)*.4+Number(vida(u)<=3)*2:0;
    if(m.tipo==='zodiaco'){
      // Não sacrifique o ano de vários aliados apenas para utilizar a relíquia.
      return p.campo.filter(x=>AR.doAno(x)).length<=1?2:0;
    }
    if(m.tipo==='sol'||m.tipo==='viagem'||m.tipo==='vinculo')return 3;
    if(m.tipo==='sangue')return AR.noite()?4:p.capital<AR_AJUSTES.capital?1:0;
    if(m.tipo==='caravana')return p.campo.some(x=>x.id==='a_ma_caravana'&&x.etapas>0&&x.etapas<3)?4:0;
    if(m.tipo==='escritura'){const a=Horizontes.casas(p),i=a.indexOf('-');if(i<0)return 0;a[i]='F';return Horizontes.compativeis(a).length?3:0;}
    return u&&!u.atordoado&&(AR.ataqueNormal(p)||AR.ataqueNormal(r))?2+atk(u)+Number(temKw(u,'elusivo')):0;
  }
  function escolhaNacional(p){
    const g=AR.estado(),r=AR.oponente(p);
    if(p.deckId==='kr'&&g.fase==='acao'&&!g.pilha.length&&Horizontes.receitaPronta(p))return {k:'compor-escritura'};
    const manual=AR.ativacoes(p).map(a=>({a,nota:notaManual(p,a)})).sort((a,b)=>b.nota-a.nota)[0];
    if(manual?.nota>0)return {k:'manual',s:manual.a.k,a:manual.a.alvo?.uid};
    if(p.deckId==='au'){
      const velho=AR_CARTAS[p.auVeios?.[0]],vale=velho&&(p.campo.length<=4||velho.atk>=4||!p.mao.some(c=>c.d.tipo==='unidade'&&AR.podeJogar(p,c)&&c.d.atk>velho.atk+1));
      if(vale&&AR.podeReanimarOpala(p,'galeria'))return {k:'opala-galeria'};
      if(vale&&AR.podeReanimarOpala(p,'leito'))return {k:'opala-leito'};
    }
    if(['ng','id'].includes(p.deckId)&&p.vinculoRodada!==g.rodada&&p.campo.length&&p.capital>3&&(p.deckId!=='id'||p.inf>=1)){
      const ch=p.deckId==='ng'?(AR.ataqueNormal(p)?['solar','mensageira','guardia']:['guardia','mensageira','solar']):['comercio','fortaleza','sagrada'];
      for(const k of ch){if(Dominios.ocupante(p,k))continue;const u=p.campo.filter(x=>Dominios.podeDireta(p,x,k)).sort((a,b)=>vida(b)+atk(b)*.5+(b.d.aoVincular?1:0)-vida(a)-atk(a)*.5-(a.d.aoVincular?1:0))[0];if(u)return {k:'dominio',slot:k,a:u.uid,poder:p.lider.nivel>=2&&p.inf>=1&&AR.usosPoder(p)<AR.limitePoder(p)};}
    }
    if(p.deckId==='ca'&&p.campo.length>=2&&(!AR.ataqueNormal(p)||p.campo.length>=4)&&p.capital>5){
      const u=p.campo.filter(x=>NovasRotas.podeExpedicao(p,x)).sort((a,b)=>Number(!!b.d.aoRetornar)-Number(!!a.d.aoRetornar)||atk(a)-atk(b))[0];
      if(u){const visit=p.rotasVisitadas||new Set(), rota=!visit.has('montanha')&&p.campo.length>=3?'montanha':!visit.has('tundra')||u.dano>=2||p.mao.length<=2?'tundra':'floresta';return {k:'expedicao',rota,a:u.uid};}
    }
    if(p.deckId==='in'&&AR.podePoder(p)&&p.mao.length>=3&&p.mao.some(c=>c.d.consagracao&&c.d.custo>=3))return {k:'poder'};
    if(p.deckId==='mx'){
      const u=p.campo.filter(x=>x.d.ultimo&&x.id!=='a_mx_7'&&x.d.custo<=2).sort((a,b)=>valorU(a)-valorU(b))[0];
      if(p.lider.nivel>=2&&u&&AR.podePoder(p)&&(p.divida>=1||p.mao.length<=4))return {k:'poder',a:u.uid};
      if(u&&p.divida>=2&&p.ritual!==g.rodada&&(p.campo.length>1||u.d.efemero||p.divida>=5))return {k:'ritual',a:u.uid};
      if(u&&p.lider.nivel<2&&p.campo.length>=3&&AR.podePoder(p)&&p.divida>=2)return {k:'poder',a:u.uid};
      if(p.inf&&p.divida>=3&&(!p.mao.some(c=>c.id==='a_mx_11'&&AR.podeJogar(p,c))||p.divida>=6))return {k:'quitar'};
    }
    if(p.deckId==='ma'&&AR.podePoder(p)){
      const u=p.campo.filter(x=>x.id==='a_ma_caravana'&&x.etapas>0).sort((a,b)=>b.etapas-a.etapas)[0];
      if(u&&(u.etapas>=2||p.inf<=1&&p.mao.some(c=>AR.custo(p,c)>p.inf&&AR.custo(p,c)<=p.inf+u.etapas)))return {k:'poder',a:u.uid};
    }
    if(r.deckId==='nl'&&g.mare>=3&&p.dreno!==g.rodada&&p.inf>=2&&p.campo.filter(Horizontes.terra).length>=2&&AR.ataqueNormal(p))return {k:'drenar'};
    if(p.deckId==='nl'&&g.mare===4&&AR.podePoder(p)&&r.campo.some(Horizontes.terra)&&!p.campo.some(Horizontes.terra))return {k:'poder'};
    if(p.deckId==='kr'&&AR.podePoder(p)){
      const xs=Horizontes.casas(p),i=xs.indexOf('-'),livres=Horizontes.livres(p).length;
      const cartasComp=p.mao.some(c=>{if(!c.d.simbolo||!AR.podeJogar(p,c))return false;const v=xs.slice();v[i]=c.d.simbolo;return Horizontes.compativeis(v).length>0;});
      if(Horizontes.compativeis(xs).length&&(p.lider.nivel>=2||livres===1||p.inf>=4||p.inf>=2&&!cartasComp&&p.campo.length)){const s=tintaOferta(p,i);return {k:'pincel',s,pos:i};}
    }
  }
  function acao(p) {
    const G = AR.estado();
    const r = AR.oponente(p);
    if(p.deckId==='kr'&&!Horizontes.receitaPronta(p)){const c=p.mao.find(c=>c.id==='a_kr_28'&&AR.podeJogar(p,c)&&valeLenta(p,c));if(c&&AR.jogar(p,c))return true;}
    const especial=escolhaNacional(p);
    if(especial&&executar(p,especial))return true;
    const jogaveis = AR.cartasDisponiveis(p).filter(c => AR.podeJogar(p, c)&&!(c.d.credito&&AR.custo(p,c)>p.inf&&(p.divida||0)+AR.custo(p,c)-p.inf>5));
    if(p.deckId==='kr'&&Horizontes.livres(p).length===1){
      const exata=jogaveis.find(c=>{if(!c.d.simbolo||!valeLenta(p,c))return false;const xs=Horizontes.casas(p);xs[xs.indexOf('-')]=c.d.simbolo;return Horizontes.receitas.includes(xs.join(''));});
      if(exata&&AR.jogar(p,exata))return true;
    }
    // Não gastar o orçamento de uma resposta decisiva em novas unidades ou no mercado.
    if(p.deckId==='kr'&&p.escrituras?.length){
      const rival=r.campo.slice().sort((a,b)=>atk(b)-atk(a)||vida(b)-vida(a)),maior=rival[0];
      const fatal=(u,n)=>u&&!temKw(u,'barreira')&&vida(u)<=n-Number(temKw(u,'robusto'));
      const urgente=c=>{
        switch(c.id){
          case 'a_kr_14': return fatal(maior,5)&&atk(maior)>=3?8:0;
          case 'a_kr_16': return rival.filter(u=>fatal(u,2)).length>=2?9:0;
          case 'a_kr_18': return p.capital>3&&maior&&atk(maior)>=5&&vida(maior)>4?7:0;
          case 'a_kr_29': return rival.some(u=>atk(u)>=3&&fatal(u,3))?7:0;
          case 'a_kr_15': case 'a_kr_23': case 'a_kr_30': case 'a_kr_36': return p.capital<=7?6:0;
          case 'a_kr_33': return G.estandarte===r.i&&!G.atacou&&rival.some(u=>!u.atordoado&&atk(u)>=5)?5:0;
          default:return 0;
        }
      };
      const c=jogaveis.filter(c=>c.d.escritura&&urgente(c)>0).sort((a,b)=>urgente(b)-urgente(a)||AR.custo(p,a)-AR.custo(p,b))[0];
      if(c&&AR.jogar(p,c,c.d.alvo?ia.melhorAlvo(p,c.d,AR.alvosDaCarta(p,c)):null))return true;
    }
    // Não gaste Influência no mercado antes de uma sequência de dano direto.
    const final = sequenciaFinal(p, jogaveis);
    if (final && AR.jogar(p, final)) return true;
    if(ia.blefar(p))return AR.passar(p);
    if (bencaos(p)) return true;
    if (mercado(p)) return true;
    const lasca = jogaveis.find(c => c.d.estilhaco);
    if (lasca && querEstilhaco(p) && AR.jogar(p, lasca, null)) return true;
    const roda = jogaveis.find(c => c.id === 'a_cn_roda');
    if (roda && G.anoRoda !== G.rodada) { const s = ia.melhorAno(p, AR.signosDe(p)); if (s && s !== G.ano && p.campo.some(u => u.d.signo === s) && !p.campo.some(u => AR.doAno(u))) { if (AR.jogar(p, roda)) return true; } }
    if (!jogaveis.some(c => c.d.tipo === 'unidade') && ofertar(p,jogaveis.length===0)) return true;
    if (fusao(p)) return true;
    /* 1. Evoluções: curam e crescem. */
    const evo = jogaveis.filter(c => AR.podeEvoluir(p, c)).sort((a, b) => b.d.custo - a.d.custo)[0];
    if (evo) {
      const base = AR.basesEvolucao(p, evo).sort((a, b) => b.dano - a.dano || valorU(b) - valorU(a))[0];
      const alvo2 = evo.d.alvo ? ia.melhorAlvo(p, evo.d, AR.alvos(p, evo.d.alvo)) : null;
      if (base && AR.jogar(p, evo, base, alvo2)) return true;
    }
    /* 1b. Segredos: armar a partir da 2ª rodada. */
    const eqp = jogaveis.find(c => c.d.tipo === 'equipamento');
    if (eqp && AR.jogar(p, eqp)) return true;
    const seg = jogaveis.find(c => c.d.tipo === 'continua') || jogaveis.find(c => c.d.tipo === 'segredo');
    if (seg && G.rodada >= 2 && AR.jogar(p, seg)) return true;
    /* 1c. Saga: Palo que ainda não foi tocado vale mais que quase tudo (com o campo já ocupado). */
    const palos = jogaveis.filter(c => c.d.palo && p.saga && !p.saga.feitos.has(c.d.palo));
    if (palos.length && (p.campo.length >= 2 || !jogaveis.some(c => c.d.tipo === 'unidade'))) {
      for (const c of palos) {
        const xs = AR.alvosDaCarta(p, c);
        if (c.d.alvo && !xs.length) continue;
        const alvo = c.d.alvo ? ia.melhorAlvo(p, c.d, xs) : null;
        if (AR.jogar(p, c, alvo)) return true;
      }
    }
    /* 2. Unidades: a mais cara que cabe. */
    /* Evolução sem base: joga direto se não houver unidade normal melhor. */
    const custoJ = c => c.d.evolui ? AR.custoDireto(c) : AR.custo(p,c);
    const w = perfil(p);
    const prioridade = c => custoJ(c) + w.ataque*c.d.atk + w.vida*c.d.vida
      + (AR_DECKS[p.deckId].estrategia?.chave?.includes(c.id) ? w.chave : 0);
    const uni = jogaveis.filter(c => c.d.tipo === 'unidade' && (!c.d.evolui || AR.podeDireto(p, c))).sort((a, b) => prioridade(b) - prioridade(a) || (a.d.evolui ? 1 : 0) - (b.d.evolui ? 1 : 0))[0];
    if (uni) {
      /* Banco cheio: troca a pior unidade pela nova, se a nova vale bem mais. */
      let op = {};
      if (p.campo.length >= AR.CAMPO_MAX) {
        const pior = p.campo.filter(u => !AR.emCombate(u) && !u.d.climax).sort((a, b) => valorU(a) - valorU(b))[0];
        const nova = uni.d.custo * 2 + uni.d.atk + uni.d.vida;
        op = pior && nova > valorU(pior) + 4 ? { sacrificio: pior } : null;
      }
      if (op) {
        const alvo = uni.d.alvo ? ia.melhorAlvo(p, uni.d, AR.alvos(p, uni.d.alvo).filter(u => u !== op.sacrificio)) : null;
        if (uni.d.evolui ? AR.jogar(p, uni, null, alvo, op) : AR.jogar(p, uni, alvo, null, op)) return true;
      }
    }
    /* 3. Táticas Lentas que valem agora; Rápidas de dano que matam algo. */
    for (const c of jogaveis.filter(c => c.d.tipo === 'tatica')) {
      if (c.d.velocidade === 'lenta' && valeLenta(p, c)) {
        const alvo = c.d.alvo ? ia.melhorAlvo(p, c.d, AR.alvosDaCarta(p, c)) : null;
        if (AR.jogar(p, c, alvo)) return true;
      }
      if ((DANO[c.id] || AR_CARTAS[c.id]?.danoSuporte)) {
        const x = r.campo.filter(u => !u.d.peste && (u.d.climax || vida(u) <= danoDe(p, c.id)) && !temKw(u, 'barreira') && u.d.custo >= 1).sort((a, b) => (b.d.climax ? 500 : 0) - (a.d.climax ? 500 : 0) || valorU(b) - valorU(a))[0];
        if (x && AR.jogar(p, c, x)) return true;
      }
    }
    /* 3c. Transilvânia: de Dia, com Vampiros em campo, traz a Noite (Crepúsculo) antes de atacar. */
    if (AR.estado().ciclo && !AR.noite() && AR.podePoder(p) && !AR.poderAtual(p).alvo && AR_DECKS[p.deckId].ciclo && p.campo.some(u => AR.vampiro(u)) && AR.usarPoder(p, null)) return true;
    const vouAtacar = AR.podeAtacar(p) && (AR.ataqueNormal(p) || AR.custoInvestida(p) <= 3);
    const sel = vouAtacar ? escolherAtaque(p) : null;
    /* 4a. Poder que causa dano: usa quando derruba alguém ou fere o Clímax rival. */
    if (AR.podePoder(p) && AR.poderAtual(p).alvo && AR.poderAtual(p).alvo.quem === 'inimigo') {
      const P = AR.poderAtual(p), n = (p.lider.nivel >= 2 ? 2 : 1) + (AR.temLei(p, 'seguiriya') ? 1 : 0);
      const x = P.gela ? r.campo.filter(u => !AR.congelada(u)).sort((a, b) => ameaca(b) - ameaca(a) || atk(b) - atk(a))[0] : r.campo.filter(u => u.d.climax || (vida(u) <= n && !temKw(u, 'barreira'))).sort((a, b) => ameaca(b) - ameaca(a) || valorU(b) - valorU(a))[0];
      if (x && AR.usarPoder(p, x)) return true;
    }
    /* 4. Poder do Líder: na hora do ataque (ou o permanente, a qualquer hora). */
    if (p.deckId!=='mx'&&p.deckId!=='ma'&&AR.podePoder(p) && AR.poderAtual(p).alvo && AR.poderAtual(p).alvo.quem === 'aliado' && (sel || p.lider.nivel >= 2 && p.lider.d.id === 'jp')) {
      const P = AR.poderAtual(p);
      const xs = AR.alvos(p, P.alvo);
      if(p.deckId==='bs' && P.alvo.opcional && sel){
        const a=sel.filter(u=>xs.includes(u)).sort((a,b)=>Number(AR.temKw(a,'saquear'))-Number(AR.temKw(b,'saquear'))||atk(b)-atk(a))[0]||xs[0]||null;
        if(AR.usarPoder(p,a))return true;
      }
      const alvo = sel ? sel.filter(u => xs.includes(u)).sort((a, b) => atk(b) - atk(a))[0] || xs[0] : ia.melhorAlvo(p, {}, xs);
      if (alvo && p.deckId==='vn') {const xs=sel||p.campo;const falta=Object.keys(NovasRotas.papeis).find(k=>!xs.some(u=>NovasRotas.papel(u)===k||u.d.flexivel));if(falta&&xs.length>=3){const a=xs.find(u=>!NovasRotas.papel(u)||xs.filter(v=>NovasRotas.papel(v)===NovasRotas.papel(u)).length>=2);if(a&&AR.acaoNacao(p,'papel-'+falta)&&AR.usarPoder(p,a))return true;}}
      else if (alvo && AR.usarPoder(p, alvo)) return true;
    }
    /* 4b. Poder sem alvo (Agitar): usa quando sobra Influência. */
    if (p.deckId!=='kr' && AR.podePoder(p) && !AR.poderAtual(p).alvo && !sel && AR.usarPoder(p, null)) return true;
    if (p.deckId==='bs'&&AR.podePoder(p)&&!sel&&AR.usarPoder(p,null))return true;
    /* 5. Ataque. */
    if(sel && ofertar(p,false,true))return true;
    if (sel && AR.atacar(p, NovasRotas.ordenar(p,sel), desafiosPara(p, sel))) return true;
    return AR.passar(p);
  }

  /* Precipitar: o Evento que mais ajuda agora (e o Clima que ainda falta na Saga). */
  ia.melhorEvento = (p, ids) => {
    const G = AR.estado(), r = AR.oponente(p), meus = p.campo, dele = r.campo;
    const ataco = G.estandarte === p.i && !G.atacou;
    const falta = c => (p.erasClima && p.erasClima[c] < 3 ? 2.5 : 0);
    const N = {
      torneio:()=>ataco && meus.length ? 3.6 : 1, conhecimento:()=>2.5, revolta:()=>Math.min(3,p.mortos.length)*1.4-r.mortos.length*.1,
      reis:()=>p.inf>=AR.custoPoder(p)*2?3:1, convergencia:()=>p.mao.length<8?2:0,
      despertar:()=>p.deck.some(c=>c.d.kw?.includes('lenda'))?4:0,
      ventos: () => (ataco ? Math.min(2,meus.length) * 1.4 : .5), lua: () => meus.length * .8 - dele.length * .3,
      paz: () => (ataco ? 0 : Math.max(0, dele.length - 3) * 1.8), tempestade: () => p.mao.filter(c => c.d.tipo === 'tatica').length * .8 + dele.filter(u => temKw(u, 'elusivo')).length * 1.5,
      feira: () => 2.2 + Math.min(p.mao.length, 10) * -.1, ouro: () => 2.8, festival: () => (p.lider.usado === G.rodada ? 1.2 : 2.2), renascimento: () => 1 + (20 - p.capital) * .1,
      inverno: () => dele.reduce((n, u) => n + (atk(u) <= 1 ? 1.7 : .8), 0) + meus.length * .5,
      peste: () => (dele.length - meus.length) * .8 + 1,
      eclipse: () => 2 * 1.2 + 2,
    };
    return ids.slice().sort((a, b) => (N[b]() + falta(AR_MUNDO[b].clima)) - (N[a]() + falta(AR_MUNDO[a].clima)))[0];
  };
  /* Escolhas da mão (Eclipse, Festival): descarta o mais caro que ainda não cabe e depois o mais barato. */
  ia.escolherMao = (p, tipo, n) => {
    const nota = c => (c.d.tipo === 'unidade' ? c.d.custo * 1.5 + c.d.atk + c.d.vida : c.d.custo * 2) - (c.d.custo > p.maxInf + 2 ? 12 : 0) + (c.d.palo ? 6 : 0) + (c.d.doLider ? 8 : 0);
    return p.mao.slice().sort((a, b) => nota(a) - nota(b)).slice(0, n);
  };
  /* Ano que mais ajuda: Animais e Bênçãos meus, anos ainda não celebrados e a lei do ano para os dois lados. */
  ia.melhorAno = (p, ids) => {
    const G = AR.estado(), meus = p.campo.filter(AR.chines), ataco = G.estandarte === p.i && !G.atacou;
    const conta = (xs, f) => xs.filter(f).length;
    const LEI = {
      rato: () => conta(meus, u => u.d.custo <= 2) * .7, boi: () => (ataco ? 0 : Math.min(3, meus.length) * .6), tigre: () => (ataco ? meus.length * .8 : 0),
      coelho: () => Math.min(2, 20 - p.capital) * .6, dragao: () => conta(meus, u => u.d.custo >= 5) * 1.5, serpente: () => meus.length * .5,
      cavalo: () => (ataco ? meus.length * .6 : 0), cabra: () => conta(meus, u => u.dano) * .9, macaco: () => (p.lider.usado === G.rodada ? 0 : .6), galo: () => (p.mao.length <= 4 ? 1.8 : 0),
      cao: () => (ataco ? .2 : 1.3), porco: () => .9,
    };
    const nota = id => {
      let n = LEI[id]();
      const av = meus.filter(u => u.d.signo === id || u.d.todosSignos);
      n += av.length * 2.2 + av.filter(u => u.d.bencao && (!u.d.bencao.vale || u.d.bencao.vale(p))).length * 2.6;
      if (av.length && p.zodiaco && !p.zodiaco.has(id)) n += 3;
      if (p.mao.some(c => c.d.signo === id && c.d.custo - 1 <= p.inf && p.nascido !== G.rodada)) n += 2 + (p.zodiaco && !p.zodiaco.has(id) ? 1.5 : 0);
      return n;
    };
    return ids.slice().sort((a, b) => nota(b) - nota(a))[0];
  };
  ia.melhorHeroi = (p, bases) => bases.slice().sort((a, b) => AR_CARTAS[AR_HEROIS[a].niveis[p.herois[a].nivel - 1]].custo - AR_CARTAS[AR_HEROIS[b].niveis[p.herois[b].nivel - 1]].custo)[0];
  /* Bênçãos prontas: usa as que valem agora. */
  function bencaos(p) {
    for (const u of p.campo) {
      if (!u.d.bencao || !AR.podeBencao(p, u) || (u.d.bencao.vale && !u.d.bencao.vale(p))) continue;
      const alvo = u.d.bencao.alvo ? ia.melhorAlvo(p, { id: 'b_' + u.id }, AR.alvosBencao(p, u)) : null;
      if (AR.usarBencao(p, u, alvo)) return true;
    }
    return false;
  }
  /* Mão inicial ruim: nada que caiba nas 3 primeiras rodadas. */
  ia.querTrocar = p => {
    const xs = p.mao.filter(c => !c.d.lendaria);
    if (perfil(p).abertura && xs.length >= 5 && !AR_DECKS[p.deckId].soCampeao &&
        !xs.some(c => c.d.tipo === 'unidade' && (c.d.custoDireto || c.d.custo) <= perfil(p).abertura)) return true;
    return xs.length >= 5 && !xs.some(c => c.d.custo <= 2) && xs.filter(c => c.d.custo <= 3).length < 2;
  };
  /* Oferenda Tática: escolhe uma carta fraca e um efeito compatível com o estado da partida. */
  const notaMao = (p, c) => (c.d.tipo === 'unidade' ? c.d.custo * 1.5 + c.d.atk + c.d.vida : c.d.custo * 2 + ((DANO[c.id] || AR_CARTAS[c.id]?.danoSuporte) ? 2 : 0)) - (c.d.custo > p.maxInf + 3 ? 10 : 0) + (c.d.palo ? 6 : 0) + (c.d.doLider ? 10 : 0) + ((c.d.kw || []).includes('lenda') ? 3 : 0)
    + (AR_DECKS[p.deckId].estrategia?.chave?.includes(c.id) ? 4 : 0)
    + (c.d.evolui && p.campo.some(u => c.d.evolui.includes(u.id)) ? 5 : 0);
  const tintaOferta = (p,pos=null) => {
    let xs=Horizontes.casas(p);if(!xs.includes('-'))xs=['-','-','-'];
    const i=pos??xs.indexOf('-'),r=AR.oponente(p);
    const receitas=Horizontes.compativeis(xs).map(s=>({s,i:Horizontes.receitas.indexOf(s)}));
    const ordem=r.campo.length>=2?[2,0,12,4,16,10,19,11,6,18,9,8,14,15,13,1,7,3,17,5]:r.campo.length?[0,12,4,16,10,2,19,6,18,8,9,14,15,11,13,1,7,3,17,5]:[1,7,17,5,18,6,8,9,14,15,13,19,11,3,2,4,16,10,12,0];
    receitas.sort((a,b)=>Number(!!p.obras?.has(a.i))-Number(!!p.obras?.has(b.i))||ordem.indexOf(a.i)-ordem.indexOf(b.i));
    return receitas[0]?.s[i]||p.tinta||'F';
  };
  function ofertasIA(p,limite=2) {
    if(!AR.podeOfertar(p))return [];
    const nota=c=>notaMao(p,c)-(p.deckId==='in'&&c.d.consagracao?6:0)-(p.deckId==='in'&&p.votoPreparado===AR.estado().rodada&&c.d.custo>=3?6:0);
    const xs=p.mao.filter(c=>AR.valeOferta(p,c)).sort((a,b)=>nota(a)-nota(b)).slice(0,limite);
    const r=[];
    for(const c of xs)for(const o of AR.ofertas(p).filter(x=>x.ok)){
      if(o.alvos.length)for(const u of o.alvos.slice().sort((a,b)=>valorU(b)-valorU(a)).slice(0,2))r.push({k:'ofertar',c,efeito:o.id,a:u.uid});
      else r.push({k:'ofertar',c,efeito:o.id,a:null,...(p.deckId==='kr'&&o.id==='nacional'?{s:tintaOferta(p)}:{})});
    }
    return r;
  }
  function ofertar(p,semJogada=false,antesAtaque=false) {
    if(p.mao.length<2)return false;
    const op=ofertasIA(p,1);if(!op.length)return false;
    const G=AR.estado(),r=AR.oponente(p),ataco=AR.podeAtacar(p),c=op[0].c;
    const fraca=notaMao(p,c)<8||c.d.custo>p.maxInf+2;
    const folga=p.mao.length>=4||fraca;
    let melhor=null,nota=0;
    for(const j of op){
      const u=j.a==null?null:AR.acharUnidade(j.a);
      let s=0;
      if(j.efeito==='renovacao'&&!antesAtaque&&p.deck.length>2&&semJogada)s=fraca?4:1;
      if(j.efeito==='ofensiva'&&ataco&&u&&AR.podeSerAtacante(u)&&folga){
        const troca=r.campo.some(v=>AR.podeBloquear(v,u)&&vida(v)>atk(u)&&vida(v)<=atk(u)+2);
        s=troca?5:r.campo.length===0&&atk(u)+2>=r.capital?10:0;
      }
      if(j.efeito==='protecao'&&u&&folga&&(ataco||G.estandarte===r.i&&!G.atacou)){
        if(r.campo.some(v=>atk(v)>=vida(u)&&atk(v)<vida(u)+2&&atk(u)>=vida(v)))s=5;
      }
      if(j.efeito==='nacional'&&folga&&!antesAtaque){
        s=({br:ataco&&p.campo.length>=2?4:0,jp:p.mao.some(x=>x!==c&&x.d.evolui&&AR.basesEvolucao(p,x).length&&AR.custo(p,x)===p.inf+1)?6:0,es:ataco?3:0,gr:ataco?3:0,no:p.mao.length>=5?3:0,pt:p.capital<=10?5:0,pg:p.capital<=10?5:0,ie:4,cn:semJogada?5:2,ru:p.mao.length>=3?4:0,oe:ataco?3:0,pe:p.sol<=5?5:2,th:4,dr:AR.noite()?3:p.capital<=10?3:0,rm:ataco?3:0,au:semJogada?5:2,ma:4,mn:ataco?3:0,eg:p.capital<=12?5:0,kr:p.tracos?.length===2?6:2,nl:0,mx:p.divida>=4?6:3,bs:p.mao.length>=4?3:0})[p.deckId]||0;
      }
      if(p.deckId==='in'&&c.d.consagracao&&(folga||p.votoPreparado===G.rodada)){if(j.efeito==='renovacao'&&!antesAtaque)s=Math.max(s,5);if(j.efeito==='nacional')s=Math.max(s,6);}
      if(p.deckId==='id'&&j.efeito==='nacional'&&ataco)s=Math.max(s,3);
    if(p.deckId==='ca'&&j.efeito==='nacional'&&folga&&!antesAtaque)s=Math.max(s,4);
      if(p.deckId==='vn'&&j.efeito==='nacional'&&folga&&ataco)s=Math.max(s,4);
      if(s>nota){melhor=j;nota=s;}
    }
    return !!melhor&&executar(p,melhor);
  }
  /* Mercado: compra 1 por rodada quando sobra Influência e há espaço na mão. */
  function ofertaNegra(p){
    const g=AR.estado(),r=AR.oponente(p);
    if(!g.negro?.length)return -1;
    const risco=AR.ataqueNormal(r)?r.campo.reduce((s,u)=>s+atk(u),0):0;
    const valor=id=>{
      if(id==='a_gl_ruina')return r.campo.some(u=>vida(u)<=5&&!temKw(u,'barreira')&&(!temKw(u,'robusto')||vida(u)<=4)&&(atk(u)>=5||u.d.climax))?8:0;
      if(id==='a_gl_sombrio')return p.campo.length<3&&p.inf>=5?7:0;
      if(id==='a_gl_contrato')return p.mao.length<3&&p.deck.length>4?6:0;
      return p.mao.length<=2?4:0;
    };
    return g.negro.map((id,k)=>({k,id,v:valor(id)}))
      .filter(x=>x.v&&AR.podeNegro(p,x.k)&&p.inf+(AR_CARTAS[x.id].tipo==='tatica'?p.reserva:0)>=AR_CARTAS[x.id].custo&&p.capital-AR_CARTAS[x.id].precoVida>Math.max(5,risco+2))
      .sort((a,b)=>b.v-a.v)[0]?.k??-1;
  }
  function mercado(p) {
    const G = AR.estado();
    const negro=ofertaNegra(p);
    if(negro>=0)return AR.comprarNegro(p,negro);
    const troca=ofertaFraca(p);
    if(troca>=0)return AR.renovarMercado(p,troca);
    if (p.inf < 5 || p.mao.length > 5 || p.campo.length < 2) return false;
    const ops = G.mercado.map((x, k) => ({ k, d: AR_CARTAS[x.id] })).filter(x => AR.podeMercado(p, x.k))
      .sort((a, b) => notaMerc(p, b.d) - notaMerc(p, a.d));
    return !!ops[0] && notaMerc(p, ops[0].d) > 4 && AR.comprarMercado(p, ops[0].k);
  }
  function ofertaFraca(p){
    const xs=AR.estado().mercado;
    return xs.findIndex((m,k)=>AR.podeRenovarMercado(p,k) && notaMerc(p,AR_CARTAS[m.id])<=4);
  }
  const notaMerc = (p, d) => d.tipo === 'unidade' ? (d.custo <= p.maxInf ? d.custo * 1.5 + 2 : 0) : 4 + ((DANO[d.id] || AR_CARTAS[d.id]?.danoSuporte) ? 3 : 0);
  /* Fusão: pares com receita sempre que der; pares comuns só para liberar espaço. */
  function fusao(p) {
    if (!AR.podeFundir(p)) return false;
    const xs = AR.fundiveis(p);
    for (const a of xs) for (const b of xs) if (a !== b && AR.receitaFusao(a, b) && p.inf >= 6) { if (AR.fundir(p, a, b)) return true; }
    if (p.campo.length < 5 || p.inf < 5) return false;
    const [a, b] = xs.slice().sort((x, y) => valorU(x) - valorU(y));
    return a && b && valorU(a) + valorU(b) <= 14 ? AR.fundir(p, a, b) : false;
  }
  /* Pilha: responde só para salvar uma unidade sua de um dano que a derrubaria; senão, deixa resolver. */
  const SALVA = { a_kr_31: 'barreira', a_kr_32: 4, a_jp_kamae: 'barreira', a_cn_leao: 2, a_gr_forja: 'barreira', a_es_tizona: 3, a_br_acai: 2, a_gr_ambrosia: 2, a_es_buleria: 1, a_pt_bacalhau: 99, a_no_drakkar: 1, a_pg_harmonia: () => AR.clima() === 'ruina' ? 'barreira' : AR.clima() === 'vida' ? 99 : 2, a_gl_balsamo: 'barreira', a_ie_couro: 'barreira', a_ie_furia: 1, a_ie_sono: 0 };
  function responder(p) {
    const G = AR.estado();
    const it = G.pilha[G.pilha.length - 1];
    const rival = G.jog[it.p];
    const custo = it.P?.custo ?? it.c?.d.custo ?? 0;
    const custoContra=AR.CONTRAMEDIDA.custo, u = it.alvo;
    let ameacaValiosa=false;
    if (it.tipo === 'tatica' && u && u.dono === p.i && (DANO[it.c.id] || AR_CARTAS[it.c.id]?.danoSuporte) && !temKw(u, 'barreira')) {
      const declarado=it.c.id==='a_bs_canhoes'?3+Number(it.recurso===1):it.c.id==='a_au_clarao'?2+2*Number(it.recurso===1):danoDe(rival,it.c.id);
      const n = declarado - (temKw(u, 'robusto') ? 1 : 0);
      if (n >= vida(u)) {
        ameacaValiosa=AR.atk(u)>=5 || u.d.heroi || u.d.campeao;
        const respostas=AR.cartasDisponiveis(p).filter(c => SALVA[c.id] && AR.podeJogar(p,c) && AR.custo(p,c)<custoContra && (!c.d.alvo || AR.alvosDaCarta(p,c).includes(u))).sort((a,b)=>AR.custo(p,a)-AR.custo(p,b));
        for (const c of respostas) {
          const ajuda = typeof SALVA[c.id] === 'function' ? SALVA[c.id](p) : SALVA[c.id];
          if (ajuda === 'barreira' || vida(u) + ajuda > n || ajuda === 99) { if (AR.jogar(p, c, u)) return true; }
        }
      }
    }
    const protegido=it.contra&&G.pilha.find(x=>x.id===it.contra);
    const custoProtegido=protegido?.P?.custo??protegido?.c?.d.custo??0;
    if(AR.podeAnular(p)&&(it.contra?(protegido?.gae||custoProtegido>=custoContra):((it.gae&&p.campo.length)||custo>=custoContra||ameacaValiosa)))return AR.anular(p);
    return AR.passar(p);
  }
  /* Clímax que vence ao atacar (El Duende): ataca com ele assim que puder. */
  function golpeFinal(p) {
    const G = AR.estado();
    if (!G || G.vez !== p.i || G.fase !== 'acao' || G.pilha.length || G.pendente || !AR.podeAtacar(p)) return false;
    const u = p.campo.find(x => x.d.venceAoAtacar && AR.podeSerAtacante(x));
    return !!u && AR.atacar(p, [u], {});
  }
  function instinto(p) {
    const G = AR.estado();
    if (!G || G.vencedor !== null || G.vez !== p.i) return false;
    if (golpeFinal(p)) return true;
    if (G.pilha.length) return responder(p);
    if (G.fase === 'bloqueio') return bloquear(p);
    if (G.fase === 'janela') return janela(p);
    return acao(p);
  }

  /* ═════════════════════ Raciocínio ═════════════════════ */
  /* Nota da posição para p, de -1 (perdida) a 1 (ganha). */
  const KW_VALE = { barreira: 1.2, robusto: 1.4, elusivo: 1.6, desafio: 1, esmagar: 1, rapido: .8, acelerado: .9, drenar: 1.5, vigia: .4, imprudente: -.8, ginga: .5, regenera: 1.2, furia: 1 };
  function forca(u) {
    if (u.d.peste) return -2;
    const a = atk(u), v = Math.max(0, vida(u));
    let n = a * 1.1 + Math.min(v, 8) * .9 + (a > 0 && v > 0 ? .6 : 0);
    for (const k of u.kw) n += KW_VALE[k] || 0;
    if (u.d.feito) n += 1 + 1.4 * (u.feitoN || 0);
    if (u.d.climax) n += u.d.venceAoAtacar || u.d.venceSeSobreviver ? 14 : 3;
    if (u.d.campeao) n += 2 + (AR.gaeAtiva(u) ? 9 : u.equip ? 1 : 0);
    if (u.atordoado) n -= 1;
    if (u.gelo) n -= u.gelo * .4;
    return n;
  }
  /* Capital vale mais quanto menor ela está. */
  const segura = n => n <= 0 ? -30 : 9 * Math.sqrt(n);
  // Pontos adicionais em posições simuladas. Não consultar a mão real do adversário.
  const contar = (p, pred) => p.campo.filter(pred).length;
  const planos = {
    ng:p=>Dominios.total(p)*1.8+Math.min(6,p.efeitosDominio||0)*.7,
    id:p=>Dominios.total(p)*2.3+Math.min(8,p.efeitosDominio||0)*.55,
    in:p=>Math.min(6,p.votos||0)*.65+p.mao.filter(c=>c.d.consagracao).length*.4+(p.votoPreparado===AR.estado().rodada?1:0),
    ca:p=>(p.expedicoes||[]).reduce((s,e)=>s+Math.max(1,(e.u.d.atk+e.u.permAtk+e.u.d.vida+e.u.permVida-e.u.dano)*.65+2-Math.max(0,e.volta-AR.estado().rodada)),0)+(p.rotasVisitadas?.size||0)*.8,
    vn:p=>new Set(p.campo.map(NovasRotas.papel).filter(Boolean)).size*.9+(NovasRotas.analise(NovasRotas.ordenar(p,p.campo)).completa?2:0),
    nl:p=>contar(p,u=>u.d.aquatico)*Math.min(2,AR.estado().mare||0)*.45+(p.cheias||0)*.65,
    mx:p=>(p.coroa?3:0)+Math.min(12,p.quitados||0)*.2-Math.max(0,(p.divida||0)-2)*1.6,
    bs:p=>Math.min(6,p.moedas||0)*.55,
    br: p => Math.min(4, p.campo.length) * .85 + (p.samba || 0) * .3,
    jp: p => contar(p, u => p.mao.some(c => c.d.evolui?.includes(u.id))) * 2.5
      + contar(p, u => u.d.descontoEvolucao && p.mao.some(c => c.d.evolui)) * 1.5,
    es: p => new Set(p.mao.filter(c => c.d.palo && !p.saga?.feitos.has(c.d.palo)).map(c => c.d.palo)).size * 1.6,
    gr: p => contar(p, u => temKw(u,'desafio') && AR.oponente(p).campo.some(e => atk(u) >= vida(e) && vida(u) > atk(e))) * 2,
    no: p => AR.crescimento(p) * (p.campo.some(u => u.d.tentaculo) ? .95 : .5),
    pt: p => Math.min(3, AR_AJUSTES.maoMax - p.mao.length) * .35 + (p.saga?.feitos.size || 0) * 1.3,
    pg: p => contar(p, u => u.d.adapta?.[AR.clima()]) * 1.4 + p.eras.size * .65,
    ie: p => p.campo.reduce((v,u) => v + (u.d.campeao ? Math.min(5,vida(u)) * .6 + (u.equip ? 3 : 0) : 0),0),
    cn: p => contar(p, AR.doAno) * 1.4 + (p.zodiaco?.size || 0) * .5,
    ru: p => AR.oponente(p).campo.reduce((v,u) => v + (u.gelo && vida(u) <= 2 ? 1.2 : 0),0)
      + Math.min(4, AR.estilhacosNaMao(AR.oponente(p))),
    oe: p => contar(AR.oponente(p), u => temKw(u,'procurado') && vida(u) <= fortao(p)) * 1.4,
    pe: p => p.deuses ? 6 : Math.max(0, 6 - p.sol) + Math.min(10,p.capital) * .25,
    th: p => contar(p,u => u.id === 'a_th_arun' || u.d.campeao) * 3 + contar(p,u => temKw(u,'barreira')) * .7,
    dr: p => contar(p, AR.vampiro) * (AR.noite() ? 1.8 : .6),
    rm: p => Math.min(8,AR.provincias(p)) * .8 + p.mao.filter(c => c.romanizada).length,
    au: p => (p.auVeios?.length || 0) * (p.campo.length < AR.CAMPO_MAX ? 1.8 : .9),
    ma: p => p.campo.reduce((v,u) => v + (u.id === 'a_ma_caravana' ? 1 + (u.etapas || 0) * 1.4 : 0),0),
    mn: p => Math.min(9,p.cavaleiros || 0) * .45 + Math.max(0,15 - AR.oponente(p).capital) * .55,
    kr: p => Math.min(6,p.obras?.size||0)*1.4 + Math.min(5,p.escrituras?.length||0)*.8 + (p.tracos?.length||0)*.5,
    eg: p => Math.min(12,p.capital) * .45 + Math.min(3,p.mao.filter(c => c.id === 'a_eg_10').length)
      * Math.max(0,Math.min(5,AR.estado().rodada - 6))
  };
  const danoDireto = { a_mn_10: 4, a_eg_10: 7 };
  // Dano que passa mesmo com a melhor associação de bloqueadores.
  // É uma estimativa conservadora: a simulação resolve Esmagar, segredos e respostas.
  function danoSemBloqueio(atacantes, defensor) {
    const escudo = defensor.continuas.reduce((n,c) => n + (c.d.escudoCapital?.(defensor) || 0),0)
      + (AR.estado().ano === 'cao' && AR_DECKS[defensor.deckId].roda ? 1 : 0);
    const livres = new Map();
    function minimo(i, usados) {
      if (i === atacantes.length) return 0;
      const chave = i + ':' + usados;
      if (livres.has(chave)) return livres.get(chave);
      const a = atacantes[i];
      let dano = Math.max(0,atk(a) - escudo) + minimo(i+1, usados);
      for (let b=0; dano && b<defensor.campo.length; b++) {
        if (!(usados & (1 << b)) && AR.podeBloquear(defensor.campo[b],a))
          dano = Math.min(dano, minimo(i+1, usados | (1 << b)));
      }
      livres.set(chave,dano);
      return dano;
    }
    return minimo(0,0);
  }
  function sequenciaFinal(p, cartas) {
    const usadas = new Set();
    let mana = p.inf + p.reserva, dano = 0, primeira;
    for (const c of cartas) {
      if (!danoDireto[c.id] || AR.custo(p,c) > mana) continue;
      if (c.d.umaPorRodada && usadas.has(c.id)) continue;
      usadas.add(c.id);
      primeira ||= c;
      mana -= AR.custo(p,c);
      dano += danoDireto[c.id];
      if (dano >= AR.oponente(p).capital) return primeira;
    }
  }
  function lado(p) {
    let n = segura(p.capital);
    const estilo=ia.estilos[p.deckId];
    if(estilo)n+=p.campo.reduce((s,u)=>s+estilo.ataque*atk(u)+estilo.vida*vida(u),0)*.35;
    for (const u of p.campo) n += forca(u);
    n += Math.min(p.mao.length, 8) * 1.5 + Math.max(0, 2 - p.deck.length) * -5;
    n += p.segredos.length * 2.4 + p.continuas.length * 2.6 + p.reserva * .35;
    if (p.saga) { const c = p.saga.feitos.size; n += c * 2.2 + (c >= 3 ? 1.5 : 0) + (c >= 4 ? 3 : 0) + (p.saga.folego === 'pronto' ? 1 : 0); }
    n += (p.zodiaco ? p.zodiaco.size : 0) * .8 + Math.min(45, p.frio || 0) * .16 + (p.agitado || 0) * .55 + Math.min(16, p.samba || 0) * .25 + (p.saudade || 0) * .25 + (p.erasN || 0) * .7;
    if (p.cao && !p.gaeAsc && AR.estado().rodada >= 7) n += p.reserva * 1.2;
    if (p.gaeAsc) n += 6;
    if (p.cao && !AR.campeao(p)) n += (p.cao.permAtk + p.cao.permVida) * .5 + (p.caoVolta ? 3 : 0);
    if (p.lider.nivel >= 2) n += 2;
    for (const h of Object.values(p.herois)) n += (h.nivel - 1) * 2 + h.prog * .5;
    if (p.peste) n -= 2.5;
    n += planos[p.deckId]?.(p) || 0;
    if (AR.ataqueNormal(p)) {
      const r = AR.oponente(p);
      const ativos = p.campo.filter(AR.podeSerAtacante).sort((a,b) => atk(b)-atk(a)).slice(0,AR.limiteAtaque(p));
      if (ativos.length && danoSemBloqueio(ativos,r) >= r.capital) n += 12;
    }
    return n;
  }
  // O ajuste só avalia campos públicos e os recursos da própria CPU.
  function ajusteEstilo(p,m) {
    const r=AR.oponente(p);
    const defensores=contar(p,u=>!u.atordoado && !AR.congelada(u) && !temKw(u,'imprudente'));
    const alvos=contar(r,u=>u.d.evolui || u.permAtk>0 || u.d.campeao);
    const resguardo=contar(p,u=>temKw(u,'barreira') || temKw(u,'robusto'));
    const remocao=p.mao.some(c=>(DANO[c.id] || AR_CARTAS[c.id]?.danoSuporte) && c.d.velocidade==='rapida' && AR.custo(p,c)<=p.inf+p.reserva);
    return m.agressao*(Math.min(3,defensores)*1.7 + Math.min(12,p.capital)*.32)
      + m.defesa*contar(p,u=>temKw(u,'elusivo') || temKw(u,'esmagar'))*1.8
      + m.controle*(Math.min(4,p.mao.length)*.8 + resguardo - Math.max(0,p.campo.length-3)*1.3)
      + m.truques*(Math.min(3,p.reserva)*.5 + resguardo*.7)
      + m.foco*((remocao?2:0) - alvos*1.8);
  }
  function nota(i, modelo) {
    const G = AR.estado();
    if (G.vencedor !== null) return G.vencedor === i ? 1 : -1;
    const x = lado(G.jog[i]) - lado(G.jog[1 - i]) + (G.estandarte === i ? 1 : -1) * .8;
    return Math.tanh((x + (modelo ? modelo.peso*ajusteEstilo(G.jog[i],modelo) : 0)) / 26) * .95;
  }
  const achar = id => (id == null ? null : AR.acharUnidade(id) || null);
  /* Uma jogada é só dados (uids), para valer no duelo de verdade e nos futuros imaginados. */
  function executar(p, j) {
    switch (j.k) {
      case 'manual': return AR.acaoNacao(p,j.s,achar(j.a));
      case 'compor-escritura': return AR.acaoNacao(p,j.k);
      case 'pincel': return AR.acaoNacao(p,j.s)&&(j.pos==null||AR.acaoNacao(p,'casa-'+j.pos))&&AR.usarPoder(p);
    case 'expedicao': return AR.acaoNacao(p,'exp-'+j.rota,achar(j.a));
      case 'dominio': if(j.poder&&AR.acaoNacao(p,'dom-escolher-'+j.slot)&&AR.usarPoder(p,achar(j.a)))return true;return AR.acaoNacao(p,'dom-atribuir-'+j.slot,achar(j.a));
    case 'opala-leito': case 'opala-galeria': case 'ritual': case 'quitar': case 'drenar': return AR.acaoNacao(p,j.k,achar(j.a));
      case 'jogar': {
        if (j.precisa && (!achar(j.a) || (j.b != null && !achar(j.b)))) return false;
        const c = AR.cartasDisponiveis(p).find(c => c.uid === j.c.uid);
        return !!c && AR.jogar(p, c, achar(j.a), achar(j.b), {...(j.s!=null?{sacrificio:achar(j.s)}:{}),...(j.reviver?{reviver:j.reviver}:{}),...(j.recurso!=null?{recurso:j.recurso}:{})});
      }
      case 'anular': return AR.anular(p);
      case 'poder': return (!j.papel||AR.acaoNacao(p,'papel-'+j.papel))&&AR.usarPoder(p, achar(j.a),j.recurso!=null?{recurso:j.recurso}:{});
      case 'fundir': return AR.fundir(p, achar(j.a), achar(j.b));
      case 'renovar': return AR.renovarMercado(p,j.n);
      case 'negro': return AR.comprarNegro(p,j.n);
      case 'mercado': return AR.comprarMercado(p, j.n);
      case 'ofertar': {
        const c=p.mao.find(c=>c.uid===j.c.uid);
        if(!AR.podeOfertar(p)||!AR.valeOferta(p,c))return false;
        if(j.s&&p.deckId==='kr'&&j.efeito==='nacional'&&!AR.acaoNacao(p,j.s))return false;
        return AR.ofertar(p,c,j.efeito,achar(j.a));
      }
      case 'bencao': { const u = achar(j.a); return !!u && AR.usarBencao(p, u, achar(j.b)); }
      case 'atacar': {
        const des = {};
        for (const [x, y] of Object.entries(j.des || {})) { const e = achar(y); if (e) des[x] = e; }
        return AR.atacar(p, NovasRotas.ordenar(p,j.sel.map(achar).filter(Boolean)), des);
      }
      case 'bloquear': {
        const m = {};
        for (const [x, y] of Object.entries(j.mapa)) { const e = achar(y); if (e) m[x] = e; }
        return AR.bloquear(p, m);
      }
      default: return AR.passar(p);
    }
  }
  /* Joga os dois lados no instinto até a rodada limite. */
  function imitar(p,modelo) {
    const g=AR.estado();
    if (!modelo || p.i===modelo.cpu || modelo.usado || g.pilha.length || g.fase!=='acao') return false;
    modelo.usado=true;
    // Só tentamos reproduzir a sequência se a carta existir na mão SORTEADA do clone.
    if(modelo.proxima) {
      const c=p.mao.find(c=>c.id===modelo.proxima && AR.podeJogar(p,c));
      if(c){
        const j=jogadasDeCarta(p,c)[0];
        if(j && executar(p,j))return true;
      }
    }
    if(modelo.agressao>.55 && AR.podeAtacar(p)){
      const xs=p.campo.filter(AR.podeSerAtacante).sort((a,b)=>atk(b)-atk(a)).slice(0,AR.limiteAtaque(p));
      if(xs.length>=2)return AR.atacar(p,NovasRotas.ordenar(p,xs),desafiosPara(p,xs));
    }
    if(modelo.controle>.4 && AR.oponente(p).campo.length){
      const c=p.mao.find(c=>(DANO[c.id] || AR_CARTAS[c.id]?.danoSuporte) && c.d.alvo?.quem==='inimigo' && AR.podeJogar(p,c));
      if(c){
        const j=jogadasDeCarta(p,c)[0];
        if(j)return executar(p,j);
      }
    }
    return false;
  }
  function imaginar(limite,modelo) {
    const G = AR.estado();
    let n = 0;
    while (G.vencedor === null && G.rodada <= limite && n++ < 160) {
      const q = G.jog[G.vez];
      if (!imitar(q,modelo) && !instinto(q) && !AR.passar(q)) break;
    }
  }

  /* ───────── jogadas possíveis ───────── */
  const melhores = (p, d, xs, n) => {
    const r = [];
    const resto = xs.slice();
    while (r.length < n && resto.length) { const x = ia.melhorAlvo(p, d, resto); if (!x) break; r.push(x); resto.splice(resto.indexOf(x), 1); }
    return r;
  };
  function jogadasDeCarta(p, c) {
    const d = c.d, r = [];
    const nReviver=AR.quantidadeReviver(p,c);
    if(nReviver===1){
      const ids=[...new Set(AR.opcoesReviver(p))];
      ids.sort((a,b)=>Number(AR_CARTAS[b].grito!=null)-Number(AR_CARTAS[a].grito!=null)||AR_CARTAS[b].atk-AR_CARTAS[a].atk);
      return ids.slice(0,5).map(id=>({k:'jogar',c,a:null,reviver:[id]}));
    }
    if(nReviver>1)return [{k:'jogar',c,a:null,reviver:AR.escolhaReviverIA(p,c)}];
    const gritos = fora => { if (!d.alvo) return [null]; const xs = AR.alvos(p, d.alvo).filter(u => u !== fora); return xs.length ? [...melhores(p, d, xs, 4)] : [null]; };
    const uid = u => (u ? u.uid : null);
    if (d.evolui) {
      if (AR.podeEvoluir(p, c)) for (const b of AR.basesEvolucao(p, c)) for (const g of gritos(b).slice(0, 2)) r.push({ k: 'jogar', c, a: b.uid, b: uid(g), precisa: true });
      if (AR.podeDireto(p, c)) {
        const sac = p.campo.length >= AR.CAMPO_MAX ? p.campo.filter(u => !AR.emCombate(u) && !u.d.climax).sort((x, y) => forca(x) - forca(y)).slice(0, 1) : [null];
        for (const s of sac) for (const g of gritos(s).slice(0, 2)) r.push({ k: 'jogar', c, a: null, b: uid(g), s: uid(s) });
      }
      return r;
    }
    if (d.tipo === 'unidade') {
      const sac = p.campo.length >= AR.CAMPO_MAX ? p.campo.filter(u => !AR.emCombate(u) && !u.d.climax).sort((x, y) => forca(x) - forca(y)).slice(0, 2) : [null];
      for (const s of sac) for (const g of gritos(s)) r.push({ k: 'jogar', c, a: uid(g), s: uid(s) });
      return r;
    }
    if (d.alvo) {
      const xs = AR.alvosDaCarta(p, c);
      for (const x of melhores(p, d, xs, 5)) r.push({ k: 'jogar', c, a: x.uid });
      if (d.alvo.opcional && !xs.length) r.push({ k: 'jogar', c, a: null });
      return r;
    }
    return [{ k: 'jogar', c, a: null }];
  }
  function ataques(p) {
    const r = AR.oponente(p);
    const cand = p.campo.filter(u => AR.podeSerAtacante(u)).sort((a, b) => atk(b) - atk(a));
    if (!cand.length) return [];
    const conj = new Map();
    const limite = AR.limiteAtaque(p);
    const por = xs => { if (xs && xs.length && AR.filtrarMare(xs).length===xs.length && xs.length <= limite) conj.set(xs.map(u => u.uid).sort((a, b) => a - b).join(','), xs); };
    por(escolherAtaque(p));
    if (cand.length <= 4) for (let m = 1; m < 1 << cand.length; m++) por(cand.filter((_, k) => m >> k & 1));
    else {
      por(cand);
      for (let n = 1; n < cand.length; n++) por(cand.slice(0, n));
      for (const u of cand) { por([u]); por(cand.filter(x => x !== u)); }
      por(cand.filter(u => temKw(u, 'elusivo')));
      por(cand.filter(u => temKw(u, 'elusivo') || temKw(u, 'desafio') || temKw(u, 'barreira')));
    }
    const saida = [];
    for (const xs of conj.values()) {
      const base = desafiosPara(p, xs), des = {};
      for (const [k, u] of Object.entries(base)) des[k] = u.uid;
      saida.push({ k: 'atacar', sel: xs.map(u => u.uid), des });
      /* Desafio em alvos diferentes. */
      const dz = xs.find(u => temKw(u, 'desafio'));
      if (dz && xs.length <= 3) {
        for (const e of r.campo.filter(e => !e.atordoado).sort((a, b) => forca(b) - forca(a)).slice(0, 3)) if (des[dz.uid] !== e.uid) saida.push({ k: 'atacar', sel: xs.map(u => u.uid), des: { ...des, [dz.uid]: e.uid } });
        if (Object.keys(des).length) saida.push({ k: 'atacar', sel: xs.map(u => u.uid), des: {} });
      }
    }
    return saida;
  }
  function bloqueios(p) {
    const G = AR.estado();
    const pares = G.combate.pares.filter(x => !x.b);
    const ocup = new Set(G.combate.pares.filter(x => x.b).map(x => x.b));
    const meus = p.campo.filter(b => !ocup.has(b));
    const lista = [];
    const rec = (k, mapa, usados) => {
      if (lista.length > 400) return;
      if (k === pares.length) { lista.push({ ...mapa }); return; }
      const x = pares[k];
      for (const b of meus) if (!usados.has(b) && AR.podeBloquear(b, x.a)) { usados.add(b); mapa[x.a.uid] = b.uid; rec(k + 1, mapa, usados); delete mapa[x.a.uid]; usados.delete(b); }
      rec(k + 1, mapa, usados);
    };
    rec(0, {}, new Set());
    /* Pré-seleção: uma conta rápida de trocas e de dano na Capital. */
    const val = mapa => {
      let n = 0, cap = 0;
      for (const x of pares) {
        const b = mapa[x.a.uid] ? meus.find(u => u.uid === mapa[x.a.uid]) : null;
        if (!b) { cap += atk(x.a); continue; }
        const mB = !temKw(b, 'barreira') && atk(x.a) - (temKw(b, 'robusto') ? 1 : 0) >= vida(b);
        const mA = !temKw(x.a, 'barreira') && atk(b) - (temKw(x.a, 'robusto') ? 1 : 0) >= vida(x.a);
        const fa = AR.golpeiaAntes(x.a, true), fb = AR.golpeiaAntes(b, false), antes = fa && !fb, depois = fb && !fa;
        const caiA = mA && !(antes && mB), caiB = mB && !(depois && mA);
        n += (caiA ? forca(x.a) + 2 : 0) - (caiB ? forca(b) : 0);
        if (temKw(x.a, 'esmagar') && caiB) cap += Math.max(0, atk(x.a) - vida(b));
      }
      return n + (segura(p.capital - cap) - segura(p.capital)) * 1.2 - (cap >= p.capital ? 500 : 0);
    };
    return lista.map(mapa => ({ k: 'bloquear', mapa, v: val(mapa) })).sort((a, b) => b.v - a.v).slice(0, 12);
  }
  function jogadas(p) {
    const G = AR.estado();
    if (G.fase === 'bloqueio') return bloqueios(p);
    const r = [];
    const vistas = new Set();
    for (const c of AR.cartasDisponiveis(p)) {
      if ((c.id==='a_mx_8'&&p.divida>=6)||vistas.has(c.id) || !AR.podeJogar(p, c)) continue;
      vistas.add(c.id);
      for(const j of jogadasDeCarta(p,c)){
        if(c.d.recurso)for(const recurso of AR.opcoesRecurso(p,c.d,achar(j.a)))r.push({...j,recurso});
        else r.push(j);
      }
    }
    if (AR.podeAnular(p)) r.push({k:'anular'});
    if (G.fase === 'acao' && !G.pilha.length) {
      for (const u of p.campo) if (u.d.bencao && AR.podeBencao(p, u)) { if (u.d.bencao.alvo) for (const x of melhores(p, { id: 'b_' + u.id }, AR.alvosBencao(p, u), 3)) r.push({ k: 'bencao', a: u.uid, b: x.uid }); else r.push({ k: 'bencao', a: u.uid, b: null }); }
      const nacional=escolhaNacional(p);
      if(nacional&&nacional.k!=='manual')r.push(nacional);
      for(const a of AR.ativacoes(p))r.push({k:'manual',s:a.k,a:a.alvo?.uid});
      for(const fonte of ['leito','galeria'])if(AR.podeReanimarOpala(p,fonte)&&nacional?.k!=='opala-'+fonte)r.push({k:'opala-'+fonte});
      if (AR.podePoder(p)) {
        const P = AR.poderAtual(p);
        if (P.alvo) for (const x of melhores(p, { id: '' }, AR.alvos(p, P.alvo), 4)) {
          if(p.deckId==='vn')for(const papel of Object.keys(NovasRotas.papeis))r.push({k:'poder',a:x.uid,papel});
          else if(P.recurso)for(const recurso of AR.opcoesRecurso(p,P,x))r.push({k:'poder',a:x.uid,recurso});
          else r.push({ k: 'poder', a: x.uid });
        }
        if(!P.alvo || P.alvo.opcional)r.push({k:'poder',a:null});
      }
      if (AR.podeAtacar(p)) r.push(...ataques(p));
      if (AR.podeFundir(p)) {
        const xs = AR.fundiveis(p);
        for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (AR.receitaFusao(xs[i], xs[j]) || xs.length <= 3 || p.campo.length >= 5) r.push({ k: 'fundir', a: xs[i].uid, b: xs[j].uid });
      }
      const troca=ofertaFraca(p);
      if(troca>=0)r.push({k:'renovar',n:troca});
      const negro=ofertaNegra(p);
      if(negro>=0)r.push({k:'negro',n:negro});
      for (let n = 0; n < G.mercado.length; n++) if (AR.podeMercado(p, n)) r.push({ k: 'mercado', n });
      if(p.mao.length>=2)r.push(...ofertasIA(p,2));
    }
    r.push({ k: 'passar' });
    return r;
  }

  /* ───────── pensar ─────────
   * Corrida com eliminação: todas as jogadas recebem alguns futuros; a pior metade sai; as que ficam recebem mais, até
   * acabar o tempo ou sobrar uma. É um gerador: cada passo é curto, e a mesa intercala com as animações. */
  const NIVEIS = {
    normal:null,
    dificil:{ms:120,prof:1,min:2,max:12},
    mestre:{ms:700,prof:2,min:3,max:72,adaptacao:.45},
    lendario:{ms:1100,prof:3,min:4,max:100,adaptacao:.8},
    imperador:{ms:1700,prof:4,min:5,max:150,adaptacao:1,risco:.13}
  };
  ia.NIVEIS = NIVEIS;
  ia.nivel = 'mestre';
  const PASSAR = { k: 'passar' };
  function* raciocinar(p, cfg) {
    const G = AR.estado(), i = p.i, rodada = G.rodada;
    const prof = Math.max(0, Math.floor(cfg.prof || 0));
    const leitura = cfg.adaptacao && globalThis.AR_MEMORIA?.ler(i);
    const modelo = leitura ? {...leitura,cpu:i,peso:cfg.adaptacao} : null;
    const semente = cfg.semente ?? Math.floor(Math.random() * 4294967296);
    let xs = jogadas(p).map(j => ({ j, n: 0, soma: 0 }));
    if (xs.length <= 1) return xs[0] ? xs[0].j : PASSAR;
    // Mesma distribuição oculta para todas as opções de uma amostra.
    // A primeira sempre testa a rodada atual, incluindo bloqueios e respostas.
    const provar = x => {
      const v = AR.simular(i, g => {
        if (!executar(g.jog[i], x.j)) return null;
        // Alterne a previsão personalizada com o adversário padrão para evitar vícios.
        const resposta=modelo && x.n%2===1 ? {...modelo} : null;
        imaginar(rodada,resposta);
        if (g.vencedor !== null) {
          if (g.vencedor === i) x.letais = (x.letais || 0) + 1;
          return g.vencedor === i ? 1.35 : -1.5;
        }
        const horizonte = x.n % (prof + 1);
        if (horizonte) imaginar(rodada + horizonte);
        return nota(i,modelo);
      }, semente + Math.imul(x.n, 0x9e3779b1));
      if (v === null) { x.morta = true; return; }
      x.n++; x.soma += v; x.q = (x.q || 0) + v * v;
    };
    const media = x => {
      const m=x.soma/x.n;
      // O Imperador desconta o risco de resultados muito instáveis quando está à frente.
      if(!cfg.risco || m<=0)return m;
      return m-cfg.risco*Math.sqrt(Math.max(0,x.q/x.n-m*m));
    };
    const prazo = { gasto: 0 };
    let alvo = cfg.min;
    while (true) {
      // Concluir cada amostra para todos evita favorecer as primeiras cartas.
      for (let n = xs[0].n; n < alvo; n++) {
        for (const x of xs) {
          if (x.morta) continue;
          const t0 = Date.now(); provar(x); prazo.gasto += Date.now() - t0; yield;
        }
        if (prazo.gasto >= cfg.ms) break;
      }
      xs = xs.filter(x => !x.morta && x.n);
      if (!xs.length) return PASSAR;
      xs.sort((a, b) => media(b) - media(a));
      const finais = xs.filter(x => x.n >= cfg.min && x.letais === x.n && x.j.k !== 'passar');
      if (finais.length) {
        // Entre vitórias equivalentes, prefira o dano já disponível.
        const direto = sequenciaFinal(p, p.mao.filter(c => danoDireto[c.id] && AR.podeJogar(p,c)));
        return (finais.find(x => direto && x.j.k === 'jogar' && x.j.c === direto)
          || finais.find(x => x.j.k === 'atacar') || finais[0]).j;
      }
      if (xs.length === 1 || prazo.gasto >= cfg.ms || alvo >= cfg.max) break;
      /* Fica a metade de cima, e quem estiver quase empatado com a melhor. */
      const corte = media(xs[0]) - .03;
      const meio = Math.max(2, Math.ceil(xs.length / 2));
      xs = xs.filter((x, k) => k < meio || (media(x) >= corte && k < meio + 3));
      alvo = Math.min(cfg.max, Math.ceil(alvo * 1.8) + 1);
    }
    /* Empate técnico: não gasta carta à toa. */
    const topo = xs[0], passe = xs.find(x => x.j.k === 'passar');
    if (passe && passe !== topo && media(topo) - media(passe) < .004) return passe.j;
    return topo.j;
  }
  ia.raciocinar = raciocinar;
  /* Faz uma ação na hora (sem dividir o tempo). nivel: ver NIVEIS. */
  /* Roma: carta Romanizada que não dá para jogar agora (ou não cabe) vira Influência e Província no Tesouro. */
  function vaiTesouro(p) {
    const G = AR.estado();
    if (!AR.tesouro || G.fase !== 'acao' || G.pilha.length || G.vez !== p.i) return false;
    const c = cartaTesouro(p);
    return !!c && AR.tesouro(p, c);
  }
  function cartaTesouro(p) { return p.mao.find(c => c.romanizada && !AR.podeJogar(p, c) && (p.mao.length >= 4 || AR.custo(p, c) > p.maxInf + 1 || ((c.d.tipo === 'segredo' || c.d.tipo === 'continua') && !AR.cabeReliquia(p, c)))); }
  ia.agir = (p, nivel = ia.nivel) => {
    const G = AR.estado();
    if (!G || G.vencedor !== null || G.vez !== p.i) return false;
    const cfg = typeof nivel === 'object' ? nivel : NIVEIS[nivel];
    if (!cfg) return instinto(p);
    if (golpeFinal(p)) return true;
    if (vaiTesouro(p)) return true;
    const it = raciocinar(p, cfg);
    let x = it.next();
    while (!x.done) x = it.next();
    return executar(p, x.value) || instinto(p);
  };
  ia.instinto = instinto;
  /* Pensa em fatias curtas e chama pronto(fn) com a ação decidida; cancelar() desiste. */
  ia.pensar = (p, nivel, pronto) => {
    const G = AR.estado();
    const cfg = NIVEIS[nivel];
    let vivo = true;
    const ctl = { cancelar: () => { vivo = false; } };
    if (!cfg || p.campo.some(x => x.d.venceAoAtacar)) { pronto(() => golpeFinal(p) || vaiTesouro(p) || instinto(p)); return ctl; }
    if (AR.tesouro && G.fase === 'acao' && !G.pilha.length && cartaTesouro(p)) { pronto(() => vaiTesouro(p) || instinto(p)); return ctl; }
    const it = raciocinar(p, cfg);
    const marca = G.log.length;
    const fatia = () => {
      if (!vivo || AR.estado() !== G || G.log.length !== marca) return;
      const t0 = Date.now();
      let x;
      do x = it.next(); while (!x.done && Date.now() - t0 < 10);
      if (x.done) pronto(() => executar(p, x.value) || instinto(p) || AR.passar(p));
      else setTimeout(fatia, 0);
    };
    fatia();
    return ctl;
  };
  return ia;
})();

