/* A carga pertence à unidade. Cada etapa vale mais, mas expõe a caravana por outra rodada. */
const maRota = 'a_ma_caravana';
const maComboios = p => AR.aliados(p).filter(u => u.d.id === maRota);
function maAvancar(u) {
  if (!u || !AR.noCampo(u) || u.etapas >= 3) return;
  u.etapas = (u.etapas || 0) + 1;
  AR.log(u.d.nome + ' de ' + AR.dono(u).nome + ' chegou à parada ' + u.etapas + '/3.', 'saga');
}
function maEntregar(p,u) {
  const n = u.etapas || 0;
  if (!n) return;
  u.etapas = 0;
  p.entregasAtlas = (p.entregasAtlas || 0) + 1;
  AR.log(p.nome + ' descarregou na parada ' + n + ': ganha ' + n + ' de Influência' + (n >= 2 ? ', compra uma carta' : '') + (n === 3 ? ' e fortalece a escolta em +1/+1' : '') + '.', 'saga');
  p.inf += n;
  if (n >= 2) AR.comprar(p,1);
  if (n === 3) for (const a of AR.aliados(p)) AR.buff(a,1,1,false);
  for (const m of AR_SAGAS.rota_atlas.marcos) if (p.entregasAtlas >= m.limiar) AR.marco(p,m.id);
}
const maAlvo = {quem:'aliado', filtro:u=>u.d.id === maRota && u.etapas > 0};
const maPoder = {nome:'Fechar negócio', custo:0, alvo:maAlvo, texto:'Descarregue uma caravana. Ganhe Influência igual às etapas, compre 1 carta a partir da segunda e dê +1/+1 aos aliados na terceira.', efeito:maEntregar};
AR_LIDERES.ma = {id:'ma',nacao:'MA',nome:'Salma do Atlas',icone:'🧭',carta:'a_ma_salma',poder:maPoder,
  poder2:{...maPoder,nome:'Feira de Marrakech',texto:maPoder.texto+' Cure também 2 da Capital.',efeito:(p,u)=>{maEntregar(p,u);AR.curarCapital(p,2);}},
  ascensao:{evento:'saga',alvo:3,texto:'Complete 3 capítulos.'}};
AR_SAGAS.rota_atlas = {id:'rota_atlas',nome:'A Rota do Atlas',icone:'🐪',nacao:'MA',arte:'sg_rota_atlas',
  resumo:'Faça quatro entregas para reunir a Grande Feira.',marcos:['Oásis','Desfiladeiro','Portões da cidade','Grande Feira'].map((nome,i)=>({id:'atlas'+i,nome,icone:'🐪',limiar:i+1,texto:'Faça '+(i+1)+' entrega(s).',leiTexto:i===3?'Abra a Grande Feira.':'Cure 2 da Capital.',virada:i===3?undefined:p=>AR.curarCapital(p,2)})),
  climaxNome:'Grande Feira',climaxTexto:'Compre 2 cartas e dê +2/+2 permanente aos aliados.',climax:p=>{AR.comprar(p,2);for(const u of AR.aliados(p)) AR.buff(u,2,2,false);}};
AR_DECKS.ma = {inicial:['a_ma_bussola'],id:'ma',nacao:'MA',nome:'A Caravana do Atlas',lider:'ma',saga:'rota_atlas',pais:{nome:'Marrocos',cor:'#be6540'},herois:[],
  resumo:'Salma conduz a caravana de sal até Marrakech. Cada parada aumenta a recompensa, mas uma caravana derrotada perde toda a carga.',
  regras:['A caravana parte com uma etapa. Avança no início da rodada até a terceira parada. Seu progresso aparece no tabuleiro.','Use o Poder de Salma para descarregar. A caravana continua em campo e volta à etapa zero. Se cair, perde a carga.'],
  estrategia:{plano:'Proteja o comboio e escolha quando descarregar.',passos:[['Partida','Busque o comboio com a Bússola.'],['Travessia','Use a escolta para bloquear enquanto o comboio avança.'],['Entrega','Descarregue cedo por Influência ou espere a terceira parada pelo bônus de campo.']],chave:[maRota,'a_ma_bussola','a_ma_chaleira'],cuidado:['A carga desaparece quando o comboio cai.']},
  cartas:[['a_ma_batedora',3],['a_ma_camelo',2],['a_ma_escolta',2],['a_ma_balanca',3],['a_ma_mula',2],['a_ma_guia',3],[maRota,3],
  ['a_ma_bussola',3],['a_ma_cha',3],['a_ma_vento',3],['a_ma_atalho',3],['a_ma_sal',3],['a_ma_tapete',3],['a_ma_emboscada',2],['a_ma_chaleira',2]]};
function maUnidade(id,nome,custo,atk,vida,kw,extra={}) {arUnidade({id,arte:id,nome,nacao:'MA',icone:'🐪',custo,atk,vida,kw,...extra});}
const maBuscar=p=>AR.buscar(p,d=>d.id===maRota);
maUnidade(maRota,'Caravana de Sal',2,3,6,['vigia'],{texto:'Chega à primeira parada ao ser jogada. Avança uma etapa no início da rodada. Se cair, perde a carga.',grito:maAvancar,noInicio:maAvancar,ultimo:u=>AR.log('Caravana interceptada: perdeu '+(u.etapas||0)+' etapa(s) de carga.','saga')});
maUnidade('a_ma_batedora','Batedora do Oásis',1,2,3,['vigia']);
maUnidade('a_ma_camelo','Condutor de Dromedários',2,2,3,[],{texto:'Grito de Guerra: busque a Caravana de Sal.',grito:u=>maBuscar(AR.dono(u))});
maUnidade('a_ma_escolta','Cavaleira do Atlas',3,4,5,['desafio']);
maUnidade('a_ma_balanca','Mercador de Pedras',3,3,4,[],{texto:'Grito de Guerra: se houver uma caravana aliada, compre 1 carta.',grito:u=>{const p=AR.dono(u);if(maComboios(p).length) AR.comprar(p,1);}});
maUnidade('a_ma_mula','Mula das Encostas',2,3,4,['robusto']);
maUnidade('a_ma_guia','Porta-Estandarte do Passo',4,5,5,['vigia'],{texto:'Grito de Guerra: avance todas as caravanas aliadas.',grito:u=>maComboios(AR.dono(u)).forEach(maAvancar)});
maUnidade('a_ma_salma','Salma, Mestra das Rotas',4,4,5,['lenda'],{texto:'Grito de Guerra: busque uma caravana e avance as que já estão em campo.',grito:u=>{const p=AR.dono(u);maBuscar(p);maComboios(p).forEach(maAvancar);}});
function maTatica(id,nome,custo,velocidade,texto,efeito,alvo,arte=id){arTatica({id,nome,custo,velocidade,texto,efeito,alvo,arte,nacao:'MA',icone:'🧭'});}
maTatica('a_ma_bussola','Bússola de Prata',1,'lenta','Busque a Caravana de Sal. Se não houver nenhuma no deck, compre 1 carta.',u=>{const p=AR.dono(u);if(!maBuscar(p))AR.comprar(p,1);});
maTatica('a_ma_cha','Chá da Travessia',1,'rapida','Cure 3 de um aliado e dê +0/+1 permanente.',(u,a)=>{AR.curar(a,3);AR.buff(a,0,1,false);},{quem:'aliado'});
maTatica('a_ma_vento','Vento das Dunas',2,'rapida','Cause 3 de dano a um inimigo.',AR_F.danoAlvo(3),{quem:'inimigo'});
maTatica('a_ma_atalho','Atalho do Desfiladeiro',2,'lenta','Avance uma caravana e dê Barreira a ela nesta rodada.',(u,a)=>{maAvancar(a);AR.darKw(a,'barreira');},{quem:'aliado',filtro:u=>u.d.id===maRota},'ce_ma');
arContinua({id:'a_ma_sal',arte:'a_ma_sal',nome:'Sacos de Sal',custo:2,nacao:'MA',icone:'🧂',texto:'As caravanas aliadas têm +2 de Vida.',auraVida:u=>u.d.id===maRota?2:0});
arContinua({id:'a_ma_tapete',arte:'a_ma_tapete',nome:'Fardos de Tapetes',custo:3,nacao:'MA',icone:'🧶',texto:'Enquanto houver caravana aliada, suas unidades têm +1 de Ataque.',auraAtk:(u,p)=>maComboios(p).length?1:0});
arSegredo({id:'a_ma_emboscada',arte:'a_ma_emboscada',nome:'Emboscada no Oásis',custo:2,nacao:'MA',icone:'🌴',gatilho:'ataque',texto:'No ataque rival, atordoe o atacante mais forte.',efeito:()=>{const a=maisForte(AR.estado().combate.pares.map(x=>x.a));if(a)AR.atordoar(a);}});
arSegredo({id:'a_ma_chaleira',arte:'sg_rota_atlas',nome:'Reserva do Mercador',custo:1,nacao:'MA',icone:'🫖',gatilho:'morte',cond:(p,d)=>d.u.d.id===maRota,texto:'Quando sua caravana cair, compre 2 cartas.',efeito:p=>AR.comprar(p,2)});
