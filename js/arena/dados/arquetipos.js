/* Revisão das janelas estratégicas. Somente cartas, poderes e recompensas
 * com texto/atributos públicos: nenhum bônus de estatísticas oculto por nação. */
const AR_ARQUETIPOS=Object.freeze({
 br:'aggro',mn:'aggro',bs:'aggro',mx:'aggro',oe:'aggro',ng:'aggro',
 jp:'midrange',th:'midrange',dr:'midrange',au:'midrange',ma:'midrange',nl:'midrange',in:'midrange',vn:'midrange',id:'midrange',
 es:'combo-controle',gr:'combo-controle',no:'combo-controle',pt:'combo-controle',pg:'combo-controle',ie:'combo-controle',cn:'combo-controle',ru:'combo-controle',pe:'combo-controle',rm:'combo-controle',eg:'combo-controle',kr:'combo-controle',ca:'combo-controle'
});
(()=>{
 const cartas={
  // AGGRO — conservar unidades baratas e deslocar o valor para pressão inicial.
  a_br_baiana:{custo:2},a_br_maracana:{custo:3},a_br_puxador:{atk:2},a_br_mapinguari:{atk:6,vida:6},a_br_desfile:{custo:6},a_br_zumbi:{atk:4,vida:4},
  a_mn_8:{custo:2},a_mn_9:{custo:4},a_mn_10:{custo:4},a_mn_11:{custo:3},a_mn_12:{custo:3},a_mn_6:{custo:5},
  a_bs_contrabandista:{atk:2,vida:2},a_bs_bandeira:{custo:1},a_bs_mapa:{custo:1},a_bs_codigo:{custo:2},a_bs_motim:{custo:2},a_bs_bau:{custo:1},a_bs_vane:{custo:3,atk:4,vida:2},a_bs_canhoneiro:{custo:3,atk:3,vida:3},a_bs_sup_7:{custo:3,atk:4,vida:2},
  a_mx_9:{custo:1},a_mx_12:{custo:1},a_mx_13:{custo:2},a_mx_10:{custo:4},a_mx_3:{atk:4,vida:3},a_mx_2:{atk:3,vida:2},a_mx_15:{custo:0},
  a_oe_vaqueiro:{atk:2,vida:1},a_oe_pianista:{atk:2,vida:2},a_oe_ajudante:{atk:3,vida:1},a_oe_duelo:{custo:2},a_oe_saloon:{custo:1},
  a_ng_0:{atk:2,vida:1},a_ng_12:{custo:4},a_ng_17:{custo:8,atk:7,vida:7},

  // MIDRANGE — eficiência nas sinergias de custo 3–5 e proteção dos investimentos.
  a_jp_aspespada:{atk:2,vida:2},a_jp_samespada:{atk:4,vida:3},a_jp_sensei:{custo:3,atk:3,vida:4},a_jp_xogum:{custo:5,custoDireto:7,atk:5,vida:5},a_jp_samarco:{atk:4,vida:3},a_jp_samlanca:{atk:4,vida:3},
  a_th_ringue:{custo:2},a_th_academia:{custo:1},a_th_ram:{custo:1},a_th_veterano:{atk:3,vida:3},
  a_dr_lobo:{atk:4,vida:2},a_dr_castelo:{custo:4},a_dr_lua:{custo:2},a_dr_ritual:{custo:3},a_dr_nosferatu:{vida:6},
  a_au_espiral:{custo:3},a_au_galeria:{custo:4},a_au_clarao:{custo:2},a_au_lia:{atk:3,vida:3},a_au_aguia:{atk:5,vida:3},
  a_ma_caravana:{atk:1,vida:3},a_ma_atalho:{custo:1},a_ma_sal:{custo:1},a_ma_tapete:{custo:2},a_ma_chaleira:{custo:1},
  a_nl_4:{atk:4,vida:3},a_nl_12:{custo:3},a_nl_13:{custo:1},a_nl_6:{custo:3,atk:3,vida:3},a_nl_7:{custo:6,atk:6,vida:6},
  a_in_11:{custo:5},a_in_17:{custo:6},a_in_5:{atk:5,vida:5},
  a_vn_4:{atk:4,vida:2},a_vn_5:{atk:5,vida:3},a_vn_13:{custo:2},a_vn_2:{atk:3,vida:4},
  a_id_5:{atk:3,vida:4},a_id_7:{atk:3,vida:4},a_id_8:{custo:2},a_id_13:{custo:4},a_id_14:{custo:2},a_id_15:{custo:5},a_id_11:{custo:4},

  // COMBO/CONTROLE — preparação defensiva e finalização, sem acelerar atributos da abertura.
  a_es_cantaor:{atk:2,vida:4},a_es_cid:{vida:6},a_es_solea:{custo:1},
  a_gr_ambrosia:{custo:3},a_gr_troia:{custo:4},a_gr_ciclope:{atk:5},
  a_no_pescador:{atk:1,vida:2},a_no_rede:{custo:4},a_no_naufragio:{custo:4},
  a_pt_cartografo:{custo:2},a_pt_nevoeiro:{custo:3},a_pt_galeao:{custo:6},a_pt_adamastor:{custo:4},a_pt_fado:{custo:3},
  a_pg_harmonia:{custo:2},a_pg_mamute:{atk:4,vida:6},a_pg_leviata:{atk:6},a_pg_guardiao:{custo:6},a_pg_fossil:{custo:3},a_pg_ciclo:{custo:4},
  a_ie_treino:{custo:2},a_ie_torque:{custo:2},a_ie_vau:{custo:5},
  a_cn_galo:{vida:4},a_cn_cavalo:{atk:2,vida:3},a_cn_templo:{custo:5},a_cn_dragao:{atk:4,vida:5},
  a_ru_koschei:{atk:5,vida:5},a_ru_passaro:{atk:5,vida:4},a_ru_ilya:{atk:5},a_ru_marcha:{custo:2},a_ru_nevasca:{custo:3},
  a_pe_muralha:{vida:6},a_pe_intiraymi:{custo:4},a_pe_viracocha:{vida:6},
  a_rm_saque:{custo:3},a_rm_forum:{custo:2},a_rm_senado:{custo:3},a_rm_arco:{custo:4},a_rm_triunfo:{custo:3},a_rm_pretoriano:{atk:5},a_rm_consul:{custo:5,vida:6},a_rm_aquilifero:{atk:4,vida:2},a_rm_coliseu:{custo:3},a_rm_adriano:{custo:2},
  a_eg_7:{custo:6},a_eg_12:{custo:6},a_eg_13:{custo:5},a_eg_10:{custo:6},a_eg_11:{custo:4},
  a_kr_5:{atk:5,vida:7},a_kr_6:{custo:4,atk:4,vida:4},a_kr_10:{custo:2},a_kr_12:{custo:3},
  a_ca_5:{atk:4,vida:4},a_ca_16:{vida:8},a_ca_15:{custo:1},a_ca_13:{custo:2}
 };
 for(const [id,attrs] of Object.entries(cartas)){if(!AR_CARTAS[id])throw Error('Ajuste de arquétipo sem carta: '+id);Object.assign(AR_CARTAS[id],attrs);}
 const poderes={
  no:[2,3],pt:[2,2],pg:[2,2],nl:[1,2],in:[1,1],jp:[1,1],bs:[0,0],cn:[1,3]
 };
 for(const [id,[base,asc]] of Object.entries(poderes)){AR_LIDERES[id].poder.custo=base;AR_LIDERES[id].poder2.custo=asc;}
 // Recrutas e saque: a bandeira acelera a investida nas primeiras cinco
 // rodadas; depois ainda concede Saquear, sem aumentar o ataque.
 const bandeira=AR_CARTAS.a_bs_bandeira;
 bandeira.texto='Conceda Saquear a seus aliados nesta rodada. Até a rodada 5, também recebem +1 de Ataque nesta rodada.';
 bandeira.efeito=u=>{const p=AR.dono(u);for(const a of AR.aliados(p)){AR.darKw(a,'saquear');if(AR.estado().rodada<=5)AR.buff(a,1,0);}};
 const carnaval=AR_SAGAS.carnaval;
 carnaval.climaxTexto="Invoque 3 Passistas. Até a rodada 6, aliados ganham +2/+2 permanente e cure 5 da Capital; depois, +1/+1 permanente e cure 2.";
 carnaval.climax=p=>{const cedo=AR.estado().rodada<=6;for(let i=0;i<3;i++)AR.invocar(p,"a_br_passista");for(const u of AR.aliados(p))AR.buff(u,cedo?2:1,cedo?2:1,false);AR.curarCapital(p,cedo?5:2);};
 const virada=AR_CARTAS.a_br_virada;
 virada.texto="Aliados ganham +1/+1 nesta rodada (+2/+1 até a rodada 5).";
 virada.efeito=u=>AR.aliados(AR.dono(u)).forEach(a=>AR.buff(a,AR.estado().rodada<=5?2:1,1));
 const baiana=AR_CARTAS.a_br_baiana;
 baiana.texto='Grito de Guerra: cure 2 da sua Capital.';
 baiana.grito=u=>AR.curarCapital(AR.dono(u),2);
 // O Triunfo é a recompensa do controle romano, não um bônus inicial.
 const triunfo=AR_SAGAS.imperio;
 triunfo.climaxTexto='As 2 últimas unidades capturadas entram de graça (Romanizadas). Cause dano à Capital rival igual à metade das Províncias +1 por Espólio +2.';
 const triunfoAntigo=triunfo.climax;
 triunfo.climax=p=>{triunfoAntigo(p);if(AR.estado().vencedor===null)AR.danoCapital(AR.oponente(p),2);};
 const cheia=AR_CARTAS.a_eg_7;
 cheia.texto='Cause 3 de dano a cada inimigo.';
 cheia.efeito=u=>[...AR.inimigos(AR.dono(u))].forEach(a=>AR.dano(a,3,null));
 // Controle português: Saudade continua sendo conquistada, mas não gera
 // atacante de custo 2 sem limite de poder no fim do duelo.
 const fadista=AR_CARTAS.a_pt_fadista;
 fadista.atkExtra=(u,p)=>Math.min(3,Math.floor((p.saudade||0)/2));
 fadista.texto='Ganha +1 de Ataque para cada 2 de Saudade (máximo +3).';
 // Valor indiano: o Guerreiro recompensa os dois primeiros Votos feitos
 // enquanto está em campo; cada cópia possui seu contador próprio.
 const guerreiro=AR_CARTAS.a_in_3;
 guerreiro.aoOfertar=u=>{if((u.votosGuerreiro||0)>=2)return;u.votosGuerreiro=(u.votosGuerreiro||0)+1;AR.buff(u,1,1,false);};
 guerreiro.texto='Ao realizar uma Oferenda, +1/+1 permanente (até 2 vezes por Guerreiro).';
 const ritual=AR_CARTAS.a_in_17;
 ritual.texto='Cure 3 da Capital; aliados ganham +1/+2 permanente.';
 ritual.efeito=u=>{const p=AR.dono(u);AR.curarCapital(p,3);p.campo.forEach(a=>AR.buff(a,1,2,false));};
 // A ascensão do Japão recompensa os combates decisivos do meio do jogo,
 // mas não gera crescimento permanente gratuito em todas as rodadas tardias.
 const caminho=AR_LIDERES.jp.poder2;
 caminho.texto='Um aliado ganha +1/+1 e Desafio nesta rodada. Da rodada 4 à 7, o +1/+1 é permanente.';
 caminho.efeito=(p,u)=>{AR.buff(u,1,1,!(AR.estado().rodada>=4&&AR.estado().rodada<=7));AR.darKw(u,'desafio');};
 const danca=AR_CARTAS.a_ng_14;
 danca.texto='Dê +1/+1 aos portadores de máscara nesta rodada (+2/+1 até a rodada 5).';
 danca.efeito=u=>AR.dono(u).campo.filter(a=>Dominios.vinculo(a)).forEach(a=>AR.buff(a,AR.estado().rodada<=5?2:1,1));
 const lanternas=AR_CARTAS.a_vn_11;
 lanternas.texto="Aliados ganham +1/+1 nesta rodada (+2/+1 da rodada 4 até a 7).";
 lanternas.efeito=u=>{const n=NovasRotas.vidaFormacao()?2:1;AR.aliados(AR.dono(u)).forEach(a=>AR.buff(a,n,1));};
 const marcha=AR_CARTAS.a_ru_marcha;
 marcha.texto='Seus aliados ganham +1/+1 nesta rodada (+2/+1 a partir da rodada 7).';
 marcha.efeito=u=>AR.aliados(AR.dono(u)).forEach(a=>AR.buff(a,AR.estado().rodada>=7?2:1,1));
 // Ajustes de composição: substituições explícitas de cartas nacionais já
 // existentes, sem criar cartas ou burlar o limite de 40/3 cópias.
 const trocas={
  bs:[['a_bs_bau',-2],['a_bs_rum',-2],['a_bs_sup_2',2],['a_bs_sup_3',2],['a_bs_porto',-2],['a_bs_sup_5',2]],
  mx:[['a_mx_8',-2],['a_mx_10',-2],['a_mx_sup_2',2],['a_mx_sup_3',2]],
  oe:[['a_oe_ouro',-2],['a_oe_sup_3',2]],
  jp:[['a_jp_yamabushi',-1],['a_jp_katana',-1],['a_jp_sup_2',2]],
  dr:[['a_dr_morcego',-2],['a_dr_cripta',-1],['a_dr_ritual',-1],['a_dr_sup_3',2],['a_dr_sup_5',2]],
  ng:[['a_ng_13',-2],['a_ng_15',-1],['a_ng_sup_2',2],['a_ng_sup_5',1]],
  vn:[['a_vn_10',-2],['a_vn_sup_3',2],['a_vn_8',-1],['a_vn_13',-1],['a_vn_14',-1],['a_vn_sup_4',2],['a_vn_sup_8',1]],
  nl:[['a_nl_11',-2],['a_nl_sup_6',2]],
  rm:[['a_rm_forum',-1],['a_rm_testudo',-1],['a_rm_saque',-1],['a_rm_sup_7',2],['a_rm_sup_8',1]]
 };
 for(const [id,lista] of Object.entries(trocas)){
  const d=AR_DECKS[id],mapa=new Map(d.cartas);
  for(const [c,n] of lista){if(!AR_CARTAS[c]||AR_CARTAS[c].nacao!==d.nacao)throw Error('Carta para troca inválida: '+c);const q=(mapa.get(c)||0)+n;if(q<0||q>3)throw Error('Quantidade inválida: '+c);if(q===0)mapa.delete(c);else mapa.set(c,q);}
  d.cartas=[...mapa];if(d.cartas.reduce((s,[,n])=>s+n,0)!==40)throw Error('Lista desequilibrada: '+id);
 }
 const arco=AR_CARTAS.a_rm_arco;
 arco.texto='Contínua. Seus aliados têm +1 de Ataque para cada 2 Espólios em jogo e +1 para cada 3 Províncias.';
 arco.auraAtk=(u,p)=>u.dono===p.i?Math.floor(AR.espolios(p)/2)+Math.floor(AR.provincias(p)/3):0;
 for(const [id,classe] of Object.entries(AR_ARQUETIPOS)){const d=AR_DECKS[id];if(!d)throw Error('Nação sem arquétipo: '+id);d.arquetipo=classe;}
})();
