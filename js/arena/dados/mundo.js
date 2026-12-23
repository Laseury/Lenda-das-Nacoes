/* Lendas das Nações — Arena · O MUNDO: o que é de todos os decks.
 * Eventos Mundiais, a Peste e as cartas neutras do Mercado Mundial. */

/* ═════════════════════ Eventos Mundiais ═════════════════════ */
/* A partir da rodada 3 e a cada 3 rodadas, um Evento é revelado e vale para os dois até o próximo.
 * O efeito de cada um está no motor (js/arena/motor.js); aqui ficam o nome, o ícone e o texto. */
const AR_MUNDO = {
  tempestade: { id: 'tempestade', nome: 'Tempestade no Atlântico', icone: '⛈️', texto: 'Ninguém tem Elusivo e as Táticas custam 1 a mais.' },
  eclipse: { id: 'eclipse', nome: 'Eclipse', icone: '🌑', texto: 'Os dois compram até 3 cartas e devolvem 2 ao deck. Enquanto durar, é Noite.' },
  feira: { id: 'feira', nome: 'Grande Feira', icone: '🎪', texto: 'No começo de cada rodada, os dois compram 1 carta a mais. Cada jogador pode renovar uma oferta do Mercado gratuitamente por rodada.' },
  inverno: { id: 'inverno', nome: 'Inverno Rigoroso', icone: '❄️', texto: 'Todas as unidades têm -1 de Ataque. Com 0 de Ataque, continuam no campo e podem defender, mas não atacar.' },
  lua: { id: 'lua', nome: 'Lua de Sangue', icone: '🩸', texto: 'Todas as unidades têm Fúria: quem derruba em combate e sobrevive ganha +1/+1.' },
  ouro: { id: 'ouro', nome: 'Era de Ouro', icone: '👑', texto: 'Em vez da compra normal de cada rodada, escolha uma carta do seu deck para a mão.' },
  peste: { id: 'peste', nome: 'Peste', icone: '☠️', texto: 'Contágio: no começo de cada rodada, a unidade mais forte de cada jogador pega a Peste 🦠. A infectada sofre 1 de dano no fim da rodada e passa a Peste para quem lutar com ela. Qualquer cura a salva. Se uma infectada cair, a Capital do dono sofre 1 de dano.' },
  paz: { id: 'paz', nome: 'Paz Armada', icone: '🕊️', texto: 'Até 3 atacantes por combate. Cada defensor recebe 1 de Vida temporária durante o combate.' },
  ventos: { id: 'ventos', nome: 'Ventos de Guerra', icone: '🌪️', texto: 'Os dois primeiros atacantes recebem +1 de Ataque durante o combate.' },
  renascimento: { id: 'renascimento', nome: 'Renascimento', icone: '🌱', texto: 'Na 1ª vez em cada rodada que um aliado seu que não seja ficha cair, compre 1 carta.' },
  torneio: {id:'torneio',nome:'Torneio dos Campeões',icone:'⚔️',arte:'ce_th',texto:'Ao atacar sozinho, ganhe +2/+2 durante o combate. Se derrotar o defensor e sobreviver, compre 1 carta, uma vez por rodada.'},
  conhecimento: {id:'conhecimento',nome:'Era do Conhecimento',icone:'📚',arte:'ce_gr',texto:'Na compra da rodada, escolha 1 das 3 cartas do topo. As outras vão ao fundo do deck.'},
  revolta: {id:'revolta',nome:'Revolta dos Mortos',icone:'👻',arte:'ce_tr',texto:'Ao iniciar a rodada com espaço, cada jogador ressuscita uma unidade aleatória do cemitério com 1 de Vida. Ao cair de novo, ela é banida.'},
  reis: {id:'reis',nome:'Ascensão dos Reis',icone:'👑',arte:'ce_rm',texto:'Cada jogador pode usar o Poder do Líder duas vezes por rodada, pagando o custo de cada uso.'},
  convergencia: {id:'convergencia',nome:'Convergência das Nações',icone:'💫',arte:'ce_arena',texto:'Ao revelar, cada jogador escolhe uma entre três cartas de outras nações e recebe uma cópia na mão.'},
  despertar: {id:'despertar',nome:'Despertar das Lendas',icone:'🐉',arte:'ce_cn',texto:'Ao revelar, cada jogador busca uma unidade com Lenda no deck. Ela custa 2 a menos enquanto durar este evento.'},
  festival: { id: 'festival', nome: 'Festival das Nações', icone: '🎆', texto: 'Ao usar o Poder do Líder, compre 2 cartas e devolva 1 ao deck.' },
};
const AR_CLIMAS = { guerra: { icone: '🔥', nome: 'Guerra' }, vida: { icone: '🌿', nome: 'Vida' }, ruina: { icone: '🌑', nome: 'Ruína' } };
for (const [id, c] of Object.entries({ torneio:'guerra', conhecimento:'vida', revolta:'ruina', reis:'guerra', convergencia:'vida', despertar:'ruina', ventos: 'guerra', lua: 'guerra', paz: 'guerra', tempestade: 'guerra', feira: 'vida', ouro: 'vida', festival: 'vida', renascimento: 'vida', inverno: 'ruina', peste: 'ruina', eclipse: 'ruina' })) AR_MUNDO[id].clima = c;
for (const [rodada,raridade,ids] of [
  [3,'Comum',['ventos','paz','feira','renascimento','inverno']],
  [6,'Raro',['lua','festival','tempestade','torneio','conhecimento']],
  [9,'Épico',['ouro','peste','eclipse','revolta']],
  [12,'Lendário',['reis','convergencia','despertar']]
]) for(const id of ids) Object.assign(AR_MUNDO[id],{rodada,raridade});

/* ═════════════════════ A Peste ═════════════════════ */
arUnidade({ id: 'a_peste', nome: 'A Peste', nacao: 'GL', custo: 0, atk: 0, vida: 0, icone: '☠️', arte: 'a_peste', ficha: true, peste: true,
  texto: 'Imóvel: não ataca, não bloqueia nem ocupa espaço. Quando você invoca uma unidade, ela sofre 1 de dano; suas Táticas custam 1 a mais. Some quando você gasta 5 de Influência ou quando a Vida dela zera.' });

/* ═════════════════════ Mercado Mundial ═════════════════════ */
/* Cartas neutras à venda a cada rodada (3 por vez, 1 compra por jogador por rodada). Toda carta com mercado: true entra no sorteio. */
arUnidade({ id: 'a_gl_mensageiro', nome: 'Mensageiro do Deserto', nacao: 'GL', custo: 1, atk: 1, vida: 1, kw: ['elusivo'], icone: '🐪', arte: 'a_gl_mensageiro', mercado: true,
  texto: 'Grito de Guerra: compre 1 carta.', grito: AR_F.comprar(1) });
arUnidade({ id: 'a_gl_mercenario', nome: 'Mercenário de Fronteira', nacao: 'GL', custo: 2, atk: 3, vida: 2, icone: '⚔️', arte: 'a_gl_mercenario', mercado: true });
arUnidade({ id: 'a_gl_curandeira', nome: 'Curandeira Nômade', nacao: 'GL', custo: 2, atk: 1, vida: 4, icone: '🌿', arte: 'a_gl_curandeira', mercado: true,
  texto: 'Grito de Guerra: cure 3 da sua Capital.', grito: u => AR.curarCapital(AR.dono(u), 3) });
arUnidade({ id: 'a_gl_corsario', nome: 'Corsário', nacao: 'GL', custo: 3, atk: 3, vida: 2, kw: ['elusivo'], icone: '🏴‍☠️', arte: 'a_gl_corsario', mercado: true });
arUnidade({ id: 'a_gl_guarda', nome: 'Guarda da Caravana', nacao: 'GL', custo: 3, atk: 2, vida: 5, kw: ['robusto'], icone: '🛡️', arte: 'a_gl_guarda', mercado: true });
arUnidade({ id: 'a_gl_gladiador', nome: 'Gladiador Errante', nacao: 'GL', custo: 4, atk: 4, vida: 4, kw: ['furia'], icone: '🗡️', arte: 'a_gl_gladiador', mercado: true });
arUnidade({ id: 'a_gl_dragao', nome: 'Dragão da Rota da Seda', nacao: 'GL', custo: 6, atk: 6, vida: 6, kw: ['esmagar'], icone: '🐲', arte: 'a_gl_dragao', mercado: true });
arTatica({ id: 'a_gl_polvora', nome: 'Pólvora', nacao: 'GL', custo: 2, velocidade: 'rapida', icone: '💣', arte: 'a_gl_polvora', mercado: true,
  texto: 'Cause 2 de dano a um inimigo.', alvo: { quem: 'inimigo' }, efeito: AR_F.danoAlvo(2) });
arTatica({ id: 'a_gl_balsamo', nome: 'Bálsamo', nacao: 'GL', custo: 1, velocidade: 'instantanea', icone: '🫙', arte: 'a_gl_balsamo', mercado: true,
  texto: 'Um aliado cura todo o dano e ganha Barreira nesta rodada.', alvo: { quem: 'aliado' }, efeito: (u, alvo) => { AR.curar(alvo, 99); AR.darKw(alvo, 'barreira', true); } });
arTatica({ id: 'a_gl_chifre', nome: 'Chifre de Guerra', nacao: 'GL', custo: 3, velocidade: 'lenta', icone: '📯', arte: 'a_gl_chifre', mercado: true,
  texto: 'Seus aliados ganham +2/+0 nesta rodada.', efeito: u => { for (const a of AR.aliados(AR.dono(u))) AR.buff(a, 2, 0, true); } });
arTatica({ id: 'a_gl_rota', nome: 'Rota da Seda', nacao: 'GL', custo: 3, velocidade: 'lenta', icone: '🧵', arte: 'a_gl_rota', mercado: true,
  texto: 'Compre 2 cartas.', efeito: AR_F.comprar(2) });

// A raridade pesa no sorteio, sem modificar o custo para jogar a carta.
const AR_RARIDADES = [
  ['Comum',10,['mensageiro','mercenario','balsamo']],
  ['Rara',7,['curandeira','guarda','polvora']],
  ['Épica',5,['corsario','chifre']],
  ['Lendária',3,['gladiador','rota']],
  ['Mítica',1,['dragao']]
];
AR_RARIDADES.forEach(([nome,peso,ids],nivel)=>ids.forEach(id=>{
  Object.assign(AR_CARTAS['a_gl_'+id],{raridade:nome,peso,nivelMercado:nivel});
}));

// Contrabando: uma oferta rara, custo de Vida na compra e Influência ao jogar.
const AR_NEGRO=['a_gl_contrato','a_gl_sombrio','a_gl_conhecimento','a_gl_ruina'];
(()=>{
  const base=(i,nome,precoVida,custo,rodadaNegro,pesoNegro,icone)=>({id:AR_NEGRO[i],arte:AR_NEGRO[i],nacao:'GL',nome,icone,precoVida,custo,rodadaNegro,pesoNegro});
  arTatica({...base(0,'Contrato Proibido',3,3,8,4,'📜'),velocidade:'lenta',texto:'Compre 2 cartas.',efeito:AR_F.comprar(2)});
  arUnidade({...base(1,'Mercenário Sombrio',4,5,9,3,'⚔️'),atk:5,vida:4,texto:'Contratado no Mercado Negro.'});
  arTatica({...base(2,'Conhecimento Perdido',3,2,8,5,'📖'),velocidade:'lenta',texto:'Descubra uma tática da sua nação de custo até 4.',
    efeito:u=>AR.descobrir(AR.dono(u),d=>d.tipo==='tatica'&&d.custo<=4,'Escolha uma tática de custo até 4')});
  arTatica({...base(3,'Pacto da Ruína',6,4,11,1,'💀'),velocidade:'lenta',alvo:{quem:'inimigo',filtro:u=>!u.d.peste},
    texto:'Cause 5 de dano a uma unidade inimiga. Barreira e Robusto podem reduzir esse dano.',efeito:AR_F.danoAlvo(5)});
})();
