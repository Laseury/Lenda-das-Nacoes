/* Tailândia: um deck de combate centrado em Arun, seu único Herói. */
const thArun = 'a_th_arun';
const thEhArun = u => u?.d.heroi?.base === thArun;
const thCampeao = p => AR.aliados(p).find(thEhArun);
const thAliado = { quem: 'aliado' };
const thInimigo = { quem: 'inimigo' };
const thSobreviveu = (u, pares) => pares.some(x =>
  (x.a === u && x.b && !x.aMorre) || (x.b === u && !x.bMorre));
const thBuscar = p => AR.buscar(p, d => d.id === thArun);

AR_DECKS.th = {
  id: 'th', nome: 'Punhos do Sião', nacao: 'TH', lider: 'th', saga: 'oito_membros',
  pais: { nome: 'Tailândia', cor: '#7862b9' },
  resumo: 'Arun cresceu carregando sacos no cais do Chao Phraya. Perdeu sua estreia em Ayutthaya ao tentar vencer só na força. A mestra Mali o acolheu e ensinou a ouvir a própria esquina. Agora, no torneio das academias de Bangkok, cada combate que ele atravessa o aproxima do título que quer levar de volta ao cais.',
  regras: [
    '<b>Arun:</b> é o único Herói do deck. Sobreviva a combates com bloqueador para ganhar XP e evoluir.',
    '<b>Oito Membros:</b> cada combate contra uma unidade que Arun sobrevive conta para a Saga, tanto no ataque quanto na defesa.',
    '<b>Apoio da academia:</b> Thai Pad busca Arun. Guarde as curas e as proteções para mantê-lo em campo.',
  ],
  estrategia: {
    plano: 'Prepare o campo com os lutadores das academias. Traga Arun, force bloqueios favoráveis e mantenha-o de pé até conquistar o título.',
    passos: [
      ['Academia', 'Use o Aprendiz de Ayutthaya para segurar o campo. Se Arun não vier na mão, busque-o com o Treino no Thai Pad.'],
      ['Ringue', 'Escolha o bloqueador com Desafio. Guarde a Guarda Fechada e a Esquina do Ringue para quando Arun estiver ameaçado.'],
      ['Disputa do título', 'Depois de evoluir, use a assinatura para abrir caminho. Quatro combates sobrevividos completam a Saga.'],
    ],
    chave: [thArun, 'a_th_pad', 'a_th_guarda', 'a_th_esquina', 'a_th_assinatura'],
    cuidado: ['Atacar a Capital sem bloqueador não avança a Saga. Defenda com Arun quando a troca for favorável.', 'Curas não impedem um golpe fatal. Aumente a Vida dele ou use Barreira antes do combate.'],
  },
  herois: [thArun],
  cartas: [
    ['a_th_aprendiz', 3], ['a_th_esquina', 3], ['a_th_nakmuay', 3], ['a_th_parceira', 3],
    ['a_th_pad', 3], ['a_th_guarda', 3], ['a_th_chute', 3], ['a_th_ram', 3],
    ['a_th_veterano', 2], ['a_th_naga', 2], ['a_th_garuda', 2], ['a_th_joelhada', 2],
    ['a_th_cotovelo', 2], ['a_th_faixa', 2], ['a_th_academia', 2],
    [thArun, 1], ['a_th_ringue', 1],
  ],
};

AR_LIDERES.th = {
  id: 'th', nome: 'Mestra Mali', nacao: 'TH', icone: '🥋', carta: 'a_th_mali',
  poder: { nome: 'Conselho da Esquina', custo: 1, texto: 'Cure 2 de um aliado. Se for Arun, ele ganha +1/+0 nesta rodada.', alvo: thAliado,
    efeito: (p, alvo) => { AR.curar(alvo, 2); if (thEhArun(alvo)) AR.buff(alvo, 1, 0); } },
  poder2: { nome: 'Volte de Pé', custo: 2, texto: 'Cure 3 de um aliado e dê +1/+2 nesta rodada.', alvo: thAliado,
    efeito: (p, alvo) => { AR.curar(alvo, 3); AR.buff(alvo, 1, 2); } },
  ascensao: { texto: 'Complete 3 Capítulos da Saga.', evento: 'saga', alvo: 3 },
};

AR_SAGAS.oito_membros = {
  id: 'oito_membros', arte: 'sg_oito_membros', nome: 'A Arte dos Oito Membros', icone: '🥊', nacao: 'TH',
  resumo: 'Arun se torna campeão ao sobreviver a quatro combates contra unidades.',
  marcos: [
    { id: 'estreia', limiar: 1, nome: 'Estreia em Ayutthaya', icone: '👊', texto: 'Arun sobreviveu a 1 combate contra unidade.', virada: p => AR.comprar(p, 1) },
    { id: 'academias', limiar: 2, nome: 'Encontro das Academias', icone: '🥋', texto: 'Arun sobreviveu a 2 combates contra unidades.', virada: p => AR.curarCapital(p, 2) },
    { id: 'semifinal', limiar: 3, nome: 'Semifinal de Bangkok', icone: '🔔', texto: 'Arun sobreviveu a 3 combates contra unidades.', virada: p => AR.curar(thCampeao(p), 3) },
    { id: 'titulo', limiar: 4, nome: 'Título do Sião', icone: '🏆', texto: 'Arun sobreviveu a 4 combates contra unidades.' },
  ],
  climaxNome: 'Campeão do Sião',
  climaxTexto: 'Cure todo o dano de Arun. Ele ganha +2/+2 e Esmagar de forma permanente.',
  ouvir(p, tipo, d) {
    if (tipo !== 'combate') return;
    const arun = thCampeao(p);
    if (!arun || !thSobreviveu(arun, d.pares)) return;
    p.thCombates = (p.thCombates || 0) + 1;
    for (const marco of this.marcos) if (p.thCombates >= marco.limiar) AR.marco(p, marco.id);
  },
  climax(p) {
    const arun = thCampeao(p);
    AR.curar(arun, arun?.dano || 0);
    AR.buff(arun, 2, 2, false);
    AR.darKw(arun, 'esmagar', false);
  },
};

arUnidade({ id: 'a_th_aprendiz', arte: 'a_th_aprendiz', nome: 'Aprendiz de Ayutthaya', nacao: 'TH', custo: 1, atk: 2, vida: 4, icone: '🥋', kw: ['vigia'] });
arUnidade({ id: 'a_th_esquina', arte: 'a_th_esquina', nome: 'Assistente de Esquina', nacao: 'TH', custo: 1, atk: 2, vida: 2, icone: '🧊',
  texto: 'Grito de Guerra: cure 2 de um aliado. Se for Arun, ele recebe +0/+1 nesta rodada.',
  alvo: { quem: 'aliado', outro: true, opcional: true },
  grito: (u, alvo) => { AR.curar(alvo, 2); if (thEhArun(alvo)) AR.buff(alvo, 0, 1); } });
arUnidade({ id: 'a_th_nakmuay', arte: 'a_th_nakmuay', nome: 'Nak Muay de Bangkok', nacao: 'TH', custo: 2, atk: 3, vida: 2, icone: '👊', kw: ['desafio'] });
arUnidade({ id: 'a_th_parceira', arte: 'a_th_parceira', nome: 'Parceira de Treino de Chiang Mai', nacao: 'TH', custo: 2, atk: 3, vida: 4, icone: '🥋',
  texto: 'Grito de Guerra: Arun ganha +1/+1 nesta rodada. Se ele não estiver em campo, compre 1 carta.',
  grito: u => { const p = AR.dono(u), arun = thCampeao(p); if (arun) AR.buff(arun, 1, 1); else AR.comprar(p, 1); } });
arUnidade({ id: 'a_th_veterano', arte: 'a_th_veterano', nome: 'Veterano de Korat', nacao: 'TH', custo: 3, atk: 4, vida: 5, icone: '🥊', kw: ['vigia'],
  texto: 'Grito de Guerra: dê Barreira a Arun nesta rodada.', grito: u => AR.darKw(thCampeao(AR.dono(u)), 'barreira') });
arUnidade({ id: 'a_th_naga', arte: 'a_th_naga', nome: 'Naga do Mekong', nacao: 'TH', custo: 4, atk: 3, vida: 5, icone: '🐍', kw: ['robusto'],
  texto: 'Grito de Guerra: dê +0/+2 a um aliado nesta rodada.', alvo: { quem: 'aliado', outro: true, opcional: true }, grito: AR_F.buff(0, 2) });
arUnidade({ id: 'a_th_garuda', arte: 'a_th_garuda', nome: 'Garuda do Estandarte', nacao: 'TH', custo: 4, atk: 5, vida: 5, icone: '🦅', kw: ['vigia'],
  texto: 'Grito de Guerra: se Arun estiver em campo, ele ganha Esmagar nesta rodada. Caso contrário, busque Arun no deck.',
  grito: u => { const p = AR.dono(u), arun = thCampeao(p); if (arun) AR.darKw(arun, 'esmagar'); else thBuscar(p); } });
arUnidade({ id: 'a_th_mali', arte: 'a_th_mali', nome: 'Mestra Mali, Guardiã da Academia', nacao: 'TH', custo: 4, atk: 3, vida: 5, icone: '🥋', kw: ['lenda', 'vigia'],
  texto: 'Grito de Guerra: cure 3 de Arun e dê Barreira a ele nesta rodada.',
  grito: u => { const arun = thCampeao(AR.dono(u)); AR.curar(arun, 3); AR.darKw(arun, 'barreira'); } });

arTatica({ id: 'a_th_pad', arte: 'a_th_pad', nome: 'Treino no Thai Pad', nacao: 'TH', custo: 1, velocidade: 'lenta', icone: '🥊',
  texto: 'Busque Arun no deck. Se ele não estiver no deck, compre 1 carta.',
  efeito: u => { const p = AR.dono(u); if (!thBuscar(p)) AR.comprar(p, 1); } });
arTatica({ id: 'a_th_guarda', arte: 'a_th_guarda', nome: 'Guarda Fechada', nacao: 'TH', custo: 1, velocidade: 'rapida', icone: '🛡️',
  texto: 'Dê +0/+2 a um aliado nesta rodada. Se for Arun, dê Barreira também.', alvo: thAliado,
  efeito: (u, alvo) => { AR.buff(alvo, 0, 2); if (thEhArun(alvo)) AR.darKw(alvo, 'barreira'); } });
arTatica({ id: 'a_th_chute', arte: 'a_th_chute', nome: 'Chute Circular', nacao: 'TH', custo: 2, velocidade: 'rapida', icone: '🦵',
  texto: 'Cause 2 de dano a um inimigo.', alvo: thInimigo, efeito: AR_F.danoAlvo(2) });
arTatica({ id: 'a_th_ram', arte: 'a_th_ram', nome: 'Wai Kru Ram Muay', nacao: 'TH', custo: 1, velocidade: 'lenta', icone: '🙏',
  texto: 'Um aliado ganha +1/+1 permanente. Se for Arun, cure 2 dele.', alvo: thAliado,
  efeito: (u, alvo) => { AR.buff(alvo, 1, 1, false); if (thEhArun(alvo)) AR.curar(alvo, 2); } });
arTatica({ id: 'a_th_joelhada', arte: 'a_th_joelhada', nome: 'Joelhada no Clinche', nacao: 'TH', custo: 2, velocidade: 'lenta', icone: '🥊',
  texto: 'Cause 3 de dano a um inimigo. Se Arun estiver em campo, ele ganha +1/+0 nesta rodada.', alvo: thInimigo,
  efeito: (u, alvo) => { AR.dano(alvo, 3, u); AR.buff(thCampeao(AR.dono(u)), 1, 0); } });
arTatica({ id: 'a_th_cotovelo', arte: 'a_th_cotovelo', nome: 'Cotovelo de Encontro', nacao: 'TH', custo: 4, velocidade: 'rapida', icone: '💥',
  texto: 'Cause 3 de dano a um inimigo. Se Arun estiver ferido, cause 4 em vez disso.', alvo: thInimigo,
  efeito: (u, alvo) => AR.dano(alvo, thCampeao(AR.dono(u))?.dano > 0 ? 4 : 3, u) });
arTatica({ id: 'a_th_faixa', arte: 'a_th_faixa', nome: 'Mongkhon da Academia', nacao: 'TH', custo: 3, velocidade: 'lenta', icone: '🎗️',
  texto: 'Um aliado ganha +0/+2 permanente. Se for Arun, ele também ganha +1 de Ataque permanente.', alvo: thAliado,
  efeito: (u, alvo) => AR.buff(alvo, thEhArun(alvo) ? 1 : 0, 2, false) });
arContinua({ id: 'a_th_academia', arte: 'a_th_academia', nome: 'Academia do Chao Phraya', nacao: 'TH', custo: 3, icone: '🏠',
  texto: 'No início de cada rodada, cure 1 de Arun.',
  ouvir: (k, p, tipo) => { if (tipo === 'rodada') AR.curar(thCampeao(p), 1); } });
arContinua({ id: 'a_th_ringue', arte: 'a_th_ringue', nome: 'Ringue de Bangkok', nacao: 'TH', custo: 4, icone: '🔔',
  texto: 'Arun tem +1 de Ataque. Quando ele sobrevive a um combate contra uma unidade, cure 1 da sua Capital.',
  auraAtk: u => thEhArun(u) ? 1 : 0,
  ouvir: (k, p, tipo, d) => { const arun = thCampeao(p); if (tipo === 'combate' && arun && thSobreviveu(arun, d.pares)) AR.curarCapital(p, 1); } });

function thContraGolpe(u, tipo, d) {
  if (tipo !== 'combate') return;
  const ferido = d.pares.some(x => (x.a === u && x.aFerido) || (x.b === u && x.bFerido));
  if (ferido && thSobreviveu(u, d.pares)) AR.buff(u, 1, 0, false);
}
const thTextoArun = 'Se estiver ferido ao sobreviver a um combate contra uma unidade, ganha +1 de Ataque permanente.';
arUnidade({ id: thArun, arte: 'a_th_arun', nome: 'Arun, Punho do Chao Phraya', nacao: 'TH', custo: 3, atk: 4, vida: 6, icone: '🥊', kw: ['desafio', 'robusto'],
  texto: thTextoArun, ouvir: thContraGolpe });
arUnidade({ id: 'a_th_arun2', arte: 'a_th_arun2', nome: 'Arun, Finalista de Bangkok', nacao: 'TH', custo: 3, atk: 5, vida: 6, icone: '🔔', kw: ['desafio', 'robusto'],
  texto: thTextoArun, ouvir: thContraGolpe });
arUnidade({ id: 'a_th_arun3', arte: 'a_th_arun3', nome: 'Arun, Campeão do Sião', nacao: 'TH', custo: 3, atk: 6, vida: 7, icone: '🏆', kw: ['desafio', 'esmagar', 'robusto'],
  texto: thTextoArun, ouvir: thContraGolpe });
assinar({ id: 'a_th_assinatura', arte: 'a_th_assinatura', nome: 'Último Gongo', nacao: 'TH', custo: 3, velocidade: 'rapida', icone: '💥',
  texto: 'Cause 3 de dano a um inimigo. Se Arun estiver em campo, em vez disso cause dano igual ao Ataque dele (máx. 7) e cure 2 de Arun.',
  alvo: thInimigo, efeito: (u, alvo) => {
    const arun = thCampeao(AR.dono(u));
    AR.dano(alvo, arun ? Math.min(7, AR.atk(arun)) : 3, arun || u);
    AR.curar(arun, 2);
  } });
arHeroi({ niveis: [thArun, 'a_th_arun2', 'a_th_arun3'], assinatura: 'a_th_assinatura', missao: 'sobreviver' });
