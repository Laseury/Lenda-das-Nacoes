/* Austrália. Cada veio guarda a espécie da unidade que o formou. */
const auVeios = p => p.auVeios || (p.auVeios = []);
function auRetornar(p) {
  const veios = auVeios(p);
  if (!veios.length || p.campo.length >= AR_AJUSTES.campoMax) return null;
  const id = veios.shift();
  const u = AR.invocar(p, id);
  if (!u) veios.unshift(id);
  return u;
}
function auGastar(p) {
  return auVeios(p).shift();
}
/* Cada fonte prepara uma reanimação independente ao começar a rodada.
 * O jogador escolhe se e quando consome o Veio; a oportunidade expira na troca de rodada. */
function auPodeReanimar(p, fonte) {
  const r=AR.estado()?.rodada;
  const leito=fonte==='leito', galeria=fonte==='galeria';
  return !!r && (leito||galeria) && p[leito?'auLeitoPronto':'auGaleriaPronta']===r &&
    (leito ? AR.temLei(p,'au_leito') : p.continuas.some(c=>c.id==='a_au_galeria')) &&
    (p.auVeios?.length||0)>=(leito?1:2) && p.campo.length<AR_AJUSTES.campoMax;
}
function auAtivarReanimacao(p,fonte) {
  if(!auPodeReanimar(p,fonte))return false;
  const chave=fonte==='leito'?'auLeitoPronto':'auGaleriaPronta';
  const u=auRetornar(p);if(!u)return false;
  p[chave]=0;
  AR.log((fonte==='leito'?'Leito do Rio':'Galeria da Opala Viva')+' · '+u.d.nome+' foi reanimado por escolha do jogador.','saga');
  return true;
}

AR_DECKS.au = {
  id: 'au', nacao: 'AU', nome: 'O Vale das Opalas', lider: 'au', saga: 'vale_opalas',
  pais: { nome: 'Austrália', cor: '#28bba6' },
  resumo: 'No vale de Mirra, cada guardião deixa sua forma gravada em opala quando cai. A geóloga Lia segue sete rastros pela mata e pelo deserto para despertar a Sentinela da Aurora.',
  regras: [
    'Cada guardião derrotado deixa um Veio da sua espécie. O vale comporta até cinco Veios, na ordem em que surgiram.',
    'Lapidar consome o Veio mais antigo. Reanimar devolve a criatura daquele Veio ao campo com seus atributos de base. Se o campo estiver cheio, o Veio fica guardado.',
    'A Saga registra espécies diferentes mesmo com o vale cheio. Cada nova espécie registrada cura 2 da sua Capital e causa 1 de dano à Capital rival. Gastar Veios preserva as descobertas.',
  ],
  estrategia: {
    plano: 'Alterne espécies para avançar a Saga. O primeiro Veio da fila pode virar um bônus imediato ou devolver ao campo exatamente o guardião que caiu.',
    passos: [['Exploração', 'Comece com o Cucaburra ou o Diabo-espinhoso. Use o Mapa dos Veios para procurar uma espécie inédita.'],
      ['Travessia', 'Registre duas espécies para ativar o Leito do Rio. A cada nova rodada, escolha no núcleo quando reanimar. Bloqueie com o Vombate e deixe uma vaga livre.'],
      ['Aurora', 'A sexta espécie registrada desperta a Sentinela. Abra caminho para o ataque dela com o Clarão de Opala.']],
    chave: ['a_au_vombate','a_au_mapa','a_au_espiral','a_au_aurora'],
    cuidado: ['Com cinco Veios guardados, a próxima queda ainda registra a espécie, mas não cria outro Veio.'],
  },
  herois: [],
  cartas: [
    ['a_au_canguru',3], ['a_au_ornitorrinco',3], ['a_au_cucaburra',3], ['a_au_vombate',3],
    ['a_au_diabo',3], ['a_au_casuar',3], ['a_au_aguia',3], ['a_au_mapa',3],
    ['a_au_agua',3], ['a_au_clarao',3], ['a_au_espiral',3], ['a_au_raizes',3],
    ['a_au_lia',2], ['a_au_galeria',2],
  ],
};

AR_LIDERES.au = {
  id:'au', nacao:'AU', nome:'Lia Vale', icone:'⛏️', carta:'a_au_lia',
  poder:{nome:'Ler a Pedra', custo:1, texto:'Um aliado ganha +1/+0 nesta rodada. Você pode lapidar 1 Veio para também dar +2/+2 permanente.', alvo:{quem:'aliado'},recurso:{tipo:'veio',custo:1,beneficio:'+2/+2 permanente'},
    efeito:(p,u,n)=>{ AR.buff(u,1,0); if (n===1&&auGastar(p)) AR.buff(u,2,2,false); }},
  ascensao:{texto:'Complete 3 capítulos da Saga.',evento:'saga',alvo:3},
  poder2:{nome:'Eco da Fauna',custo:2,texto:'Reanime o guardião do Veio mais antigo. Se ele voltar, cure 2 da Capital.',efeito:p=>{ if (auRetornar(p)) AR.curarCapital(p,2); }},
};
const auMarcos = [
  [1,'rastro','Primeiro Rastro','Compre 1 carta.',p=>AR.comprar(p,1)],
  [2,'leito','Leito do Rio','A cada nova rodada, prepare uma reanimação gratuita e manual do Veio mais antigo. Use no núcleo na sua vez, com a Pilha vazia e espaço no campo.'],
  [4,'galeria','Galeria Profunda','Compre 1 carta.',p=>AR.comprar(p,1)],
  [6,'aurora','Abertura do Vale','Desperte a Sentinela da Aurora.'],
];
AR_SAGAS.vale_opalas = {
  id:'vale_opalas',nacao:'AU',nome:'Memória do Vale',icone:'💎',arte:'sg_vale_opalas',
  resumo:'Registre seis das sete espécies de guardiões para despertar a Sentinela.',
  marcos:auMarcos.map(([limiar,id,nome,leiTexto,virada])=>({id,nome,icone:'💎',lei:id === 'leito' ? 'au_leito' : null,texto:'Registre '+limiar+' espécie(s) de guardião.',leiTexto,virada})),
  ouvir(p,tipo,d){
    if (tipo === 'rodada' && AR.temLei(p,'au_leito')) p.auLeitoPronto=AR.estado().rodada;
    if (tipo !== 'morte' || d.p !== p || !d.u.d.guardiaoOpala) return;
    const id=d.u.d.id, veios=auVeios(p);
    if (veios.length<5) { veios.push(id); AR.log(d.u.d.nome+' deixou um Veio de Opala.','saga'); }
    const especies=p.auEspecies || (p.auEspecies=[]);
    if (especies.includes(id)) return;
    especies.push(id);
    AR.curarCapital(p,2);
    AR.danoCapital(AR.oponente(p),1);
    for (const [limiar,marco] of auMarcos) if (especies.length>=limiar) AR.marco(p,marco);
  },
  climaxNome:'Sentinela da Aurora',climaxTexto:'Invoque a Sentinela 7/7 com Esmagar e Desafio. Se o campo estiver cheio, leve-a à mão.',
  climax(p){ if (!AR.invocar(p,'a_au_aurora')) AR.paraMao(p,'a_au_aurora'); },
};
function auUnidade(id,nome,custo,atk,vida,icone,kw,extra={}) {
  arUnidade({id,arte:id,nacao:'AU',nome,custo,atk,vida,icone,kw,...extra});
}
const auGuardioes = [
  ['a_au_canguru','Canguru da Escarpa',3,4,4,'🦘',['desafio']],
  ['a_au_ornitorrinco','Ornitorrinco do Remanso',2,3,3,'🌊',['elusivo']],
  ['a_au_cucaburra','Cucaburra da Alvorada',1,2,2,'🐦',['vigia']],
  ['a_au_vombate','Vombate da Galeria',2,3,4,'🪨',['robusto']],
  ['a_au_diabo','Diabo-espinhoso do Deserto',1,2,2,'🦎',['furia']],
  ['a_au_casuar','Casuar da Mata Úmida',3,4,3,'🪶',['rapido']],
  ['a_au_aguia','Águia-audaz do Vale',4,5,5,'🦅',['esmagar']],
];
for (const dados of auGuardioes) auUnidade(...dados,{guardiaoOpala:true,texto:'Guardião. Ao cair, deixa um Veio de Opala no vale australiano.'});
auUnidade('a_au_lia','Lia, Geóloga do Vale',3,2,4,'⛏️',['vigia'],{texto:'Grito de Guerra: busque no deck um guardião cuja espécie ainda não foi registrada.',grito:u=>auBuscar(AR.dono(u))});
auUnidade('a_au_aurora','Sentinela da Aurora',6,7,7,'🦅',['lenda','desafio','esmagar'],{ficha:true,texto:'Desperta quando o vale registra seis espécies diferentes.'});
function auBuscar(p) { return AR.buscar(p,d=>d.guardiaoOpala && !(p.auEspecies || []).includes(d.id)); }
function auTatica(id,nome,custo,velocidade,icone,texto,efeito,alvo) {
  arTatica({id,arte:id,nacao:'AU',nome,custo,velocidade,icone,texto,efeito,alvo});
}
auTatica('a_au_mapa','Mapa dos Veios',1,'lenta','🗺️','Busque no deck um guardião de espécie ainda não registrada. Se não encontrar, compre 1 carta.',
  u=>{const p=AR.dono(u); if (!auBuscar(p)) AR.comprar(p,1);});
auTatica('a_au_agua','Água da Caverna',1,'rapida','💧','Cure 3 de um aliado. Se houver um Veio, cure também 2 da Capital.',
  (u,a)=>{const p=AR.dono(u); AR.curar(a,3); if (auVeios(p).length) AR.curarCapital(p,2);},{quem:'aliado'});
auTatica('a_au_clarao','Clarão de Opala',2,'rapida','🌟','Cause 2 de dano a um inimigo. Você pode lapidar 1 Veio para causar 4.',
  (u,a,_,n)=>AR.dano(a,n===1&&auGastar(AR.dono(u))?4:2,u),{quem:'inimigo'});
AR_CARTAS.a_au_clarao.recurso={tipo:'veio',custo:1,beneficio:'causar 4 em vez de 2 de dano'};
auTatica('a_au_espiral','Espiral de Fragmentos',3,'lenta','🌀','Reanime o guardião do Veio mais antigo. Se ele voltar, ganha +1/+1 permanente.',
  u=>{const a=auRetornar(AR.dono(u)); if(a) AR.buff(a,1,1,false);});
auTatica('a_au_raizes','Raízes na Pedra',2,'rapida','🌿','Dê +1/+2 a um aliado nesta rodada. Se for um guardião, ele ganha Barreira também.',
  (u,a)=>{AR.buff(a,1,2);if(a.d.guardiaoOpala) AR.darKw(a,'barreira');},{quem:'aliado'});
arContinua({id:'a_au_galeria',arte:'sg_vale_opalas',nacao:'AU',nome:'Galeria da Opala Viva',custo:3,icone:'💎',
  texto:'A cada nova rodada, prepare uma reanimação gratuita no núcleo. Com pelo menos dois Veios, escolha reanimar o mais antigo na sua vez, com Pilha vazia e espaço no campo.',
  ouvir:(k,p,tipo)=>{if(tipo==='rodada') p.auGaleriaPronta=AR.estado().rodada;}});
