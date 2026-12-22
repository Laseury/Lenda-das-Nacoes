/* Balanceamento após 25.300 duelos do ciclo 2.
 * Só altera atributos visíveis de cartas (sem bônus ocultos por nação).
 * Os motores nacionais e a fórmula de evolução continuam intactos.
 */
(() => {
  const ajustes={
    // Bahamas 66,00%: reduzir a eficiência inicial sem mudar o valor do saque.
    a_bs_recruta:{vida:3},a_bs_contrabandista:{atk:2},a_bs_canhoneiro:{atk:5},a_bs_mapa:{custo:2},
    a_bs_sup_3:{atk:4},a_bs_sup_6:{atk:5},a_bs_sup_8:{atk:6},
    // Grécia 65,77%
    a_gr_hoplita:{vida:3},a_gr_espartano:{vida:3},a_gr_ambrosia:{custo:2},a_gr_hades:{custo:4},
    // Egito: 25,85% no torneio de variantes. Reforçar a defesa e restaurar a Barca a 4.
    a_eg_0:{vida:3},a_eg_1:{vida:3},a_eg_2:{vida:3},a_eg_3:{vida:5},
    a_eg_4:{vida:5},a_eg_5:{vida:6},a_eg_7:{custo:5},a_eg_8:{custo:2},
    a_eg_9:{custo:4},a_eg_10:{custo:4},a_eg_11:{custo:2},a_eg_12:{custo:5},
    // Incas 61,55% — manter Pachakuti, Sol e Panteão.
    a_pe_muralha:{vida:7},a_pe_intiraymi:{custo:5},a_pe_terracos:{custo:6},
    a_pe_quipu:{vida:2},a_pe_lhama:{vida:2},a_pe_apu:{vida:5},a_pe_illapa:{atk:5},a_pe_oferenda:{custo:5},
    // Portugal 60,32%, Transilvânia 60,18%
    a_pt_cartografo:{vida:2},a_pt_astrolabio:{custo:3},
    a_dr_szgany:{vida:2},a_dr_cocheiro:{vida:3},a_dr_errante:{vida:3},a_dr_cripta:{atk:3},a_dr_morcego:{vida:1},
    // Austrália: 64,49% no torneio de variantes.
    a_au_vombate:{vida:3},a_au_ornitorrinco:{vida:2},a_au_espiral:{custo:4},a_au_clarao:{custo:3},
    // Tailândia: 64,91% após Oferenda Tática. Preservar Arun e moderar o suporte.
    a_th_nakmuay:{vida:3},a_th_veterano:{custo:3},a_th_arun:{atk:5,vida:7},a_th_academia:{custo:2},a_th_cotovelo:{custo:2},
    a_th_esquina:{vida:3},a_th_parceira:{atk:3},a_th_naga:{custo:3,atk:4},a_th_garuda:{custo:3},
    a_th_arun2:{atk:6,vida:8},a_th_arun3:{atk:7,vida:9},a_th_faixa:{custo:2},a_th_chute:{custo:2},a_th_ringue:{custo:3},
    // Coreia do Sul: 32,67% após Oferenda Tática. Mais presença de campo para compor símbolos.
    a_kr_0:{vida:3},a_kr_1:{vida:4},a_kr_2:{custo:2},a_kr_4:{atk:3},a_kr_7:{custo:5},
    // Japão 28,23% — a forma direta ainda usa apenas seu ATK base; evolução mantém a soma.
    a_jp_lavrador:{atk:2,vida:3},a_jp_cacador:{vida:3},a_jp_pescador:{atk:2,vida:3},
    a_jp_aspespada:{vida:4,custoDireto:3},a_jp_asparco:{vida:3,custoDireto:3},a_jp_asplanca:{vida:4,custoDireto:3},
    a_jp_samespada:{custoDireto:4},a_jp_samarco:{custoDireto:4},a_jp_samlanca:{custoDireto:4},
    a_jp_xogum:{custoDireto:6},a_jp_sup_2:{custoDireto:3},a_jp_sup_3:{custoDireto:4},
    // Irlanda 20,86% — manter Cú Chulainn 0/1, único personagem e a ascensão da Gáe Bulg.
    a_ie_treino:{custo:1},a_ie_cathbad:{custo:1}
  };
  for(const [id,atributos] of Object.entries(ajustes)){
    if(!AR_CARTAS[id])throw Error('Carta de balanceamento inexistente: '+id);
    Object.assign(AR_CARTAS[id],atributos);
  }
})();
