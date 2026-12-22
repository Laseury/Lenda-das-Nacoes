/* Expansão Coleções Nacionais — 20 cartas novas por nação.
 * Os efeitos comuns são combinados com os motores exclusivos das nações.
 * Irlanda: os nove personagens atuam como Táticas de apoio ao Campeão (não entram em campo). */
(() => {
  const nomes={
    br:'Guardiã do Cerrado|Curupira das Trilhas|Boto Encantado|Mestra da Roda|Arara de Fogo|Benzedeira do Sertão|Onça da Mata Atlântica|Pajé das Águas|Mutirão da Aldeia|Festa de São João|Canto da Jurema|Esquiva da Capoeira|Chuva de Verão|Chamado da Floresta|Trilha do Saci|Bênção da Iara|Roda de Samba|Floresta Viva|Mãe d’Água|Coroa da Amazônia',
    jp:'Aprendiz do Vento|Aspirante da Lua|Samurai da Lua|Arqueira do Templo|Ronin das Chuvas|Mestre do Iaijutsu|Guerreiro da Fortaleza|Guardião do Santuário|Voto do Dojo|Pergaminho da Lua|Caminho do Bushidō|Lâmina da Aurora|Passo do Vento|Defesa do Castelo|Emboscada nas Cerejeiras|Selo do Torii|Jardim Zen|Forja do Ferreiro|Yamato Takeru|Eclipse da Katana',
    es:'Cavaleira de Toledo|Bailarina da Alhambra|Trovador de Sevilha|Guardião de Córdoba|Pastor da Meseta|Cavaleiro da Mancha|Mestra do Compás|Lanceiro de Granada|Feira de Abril|Procissão das Lanternas|Desafio de Toledo|Passo Flamenco|Lâmina de Damasco|Eco das Castanholas|Sombra da Alhambra|Portão de Granada|Pátio das Laranjeiras|Praça de Sevilha|El Cid da Aurora|Baile das Estrelas',
    gr:'Hoplita de Delos|Oráculo de Delfos|Caçadora da Arcádia|Guardião de Creta|Sátiro do Bosque|Ninfa das Fontes|Cavaleiro da Tessália|Grifo de Corinto|Oferenda a Atena|Treino de Esparta|Peregrinação a Olímpia|Escudo de Ares|Flecha de Ártemis|Sopro de Zéfiro|Limiar do Labirinto|Presságio de Delfos|Bosque de Deméter|Colunas de Atenas|Belerofonte|Decreto dos Olímpicos',
    no:'Remador dos Fiordes|Völva das Neves|Caçador de Lobos|Escudeira de Freyja|Ferreiro de Runas|Berserker da Geada|Navegante do Mar Escuro|Guardião de Yggdrasil|Runas de Viagem|Chamado das Ondas|Banquete de Asgard|Escudo de Tyr|Machado da Tempestade|Runa de Proteção|Neblina dos Fiordes|Vigília de Heimdall|Pedra Rúnica|Salão de Jarl|Skadi da Montanha|Última Runa do Mar',
    pt:'Grumete das Açores|Cartógrafa de Sagres|Capitão do Tejo|Arqueiro de Lisboa|Vigia da Caravela|Mestre de Navegação|Corsária do Atlântico|Guardião do Cabo|Rota das Especiarias|Partida de Belém|Carta Náutica|Vento do Cabo|Resgate no Mar|Saudade do Porto|Bruma do Tejo|Farol dos Açores|Estaleiro de Lisboa|Porto das Descobertas|Gil Eanes|Horizonte sem Fim',
    pg:'Batedora de Gondwana|Caçador de Laurasia|Guardião de Rodínia|Oráculo das Eras|Fera de Pantalassa|Colosso do Basalto|Xamã dos Continentes|Serpente Primordial|Deriva Continental|Memória da Terra|Rito das Eras|Fratura Tectônica|Ventos Primevos|Renovação da Biosfera|Falha Profunda|Eco da Extinção|Placa Ancestral|Círculo Geológico|Titã do Primeiro Dia|Convergência Primordial',
    ie:'Conselho de Emer|Ensinamento de Láeg|Bênção de Brigid|Juramento de Ferdiad|Canto de Deirdre|Sabedoria de Cathbad|Coragem de Conall|Escudo de Aife|Rito do Vau|Treino das Colinas|Oração dos Sidhe|Giro da Lança|Salto de Ulster|Fúria do Cão|Geis da Lua|Névoa do Carvalho|Forja de Goibniu|Pedra de Emain|Espírito de Lugh|Voto de Cú Chulainn',
    cn:'Rato das Lanternas|Boi de Porcelana|Tigre de Jade|Coelho Lunar|Serpente do Rio|Cavalo das Nuvens|Cabra Celestial|Dragão de Pérola|Calendário Imperial|Ritual das Lanternas|Oferenda do Céu|Selo do Zodíaco|Flecha do Dragão|Brisa da Seda|Portão de Jade|Eclipse do Calendário|Pagode Celestial|Jardim dos Signos|Nezha, Terceiro Príncipe|Alinhamento dos Astros',
    ru:'Patrulheira da Taiga|Cossaco do Don|Lobo da Geada|Ferreiro de Novgorod|Guardiã da Nevasca|Urso Branco|Atirador do Ural|Gigante de Gelo|Longa Travessia|Fogueira Siberiana|Marcha da Taiga|Estilhaço Boreal|Lança de Cristal|Vento Polar|Armadilha de Neve|Sombra da Tundra|Muralha de Gelo|Farol de Arkhangelsk|Morozko|Inverno Interminável',
    oe:'Delegada de Fronteira|Batedor das Planícies|Pistoleira do Saloon|Ferreiro do Deserto|Caçadora de Cartazes|Cavaleiro da Poeira|Xerife do Canyon|Bandido da Serra|Novo Cartaz|Trilha do Ouro|Comitiva de Trem|Revólver da Lei|Duelo ao Sol|Cavalo de Fuga|Bangue-bangue|Emboscada no Canyon|Saloon da Fronteira|Posto do Xerife|Calamity Jane|Último Duelo',
    pe:'Pastora de Lhamas|Tecelã de Cusco|Mensageira Chasqui|Guardião dos Andes|Sacerdotisa do Sol|Guerreiro de Sacsayhuamán|Curandeira do Vale|Condor de Inti|Festival do Sol|Oferenda de Milho|Trilha Qhapaq Ñan|Lança Andina|Manto de Alpaca|Bênção de Quilla|Vigília do Templo|Presságio da Montanha|Terraços de Moray|Templo da Lua|Mama Quilla|Aurora do Pachakuti',
    th:'Aprendiz de Muay Thai|Protetora do Ringue|Nak Muay das Ruas|Mestre de Cotoveladas|Monge de Ayutthaya|Treinadora do Templo|Elefante de Cerimônia|Guardião de Bangkok|Ritual Wai Kru|Treino de Manoplas|Técnica do Tigre|Joelhada Ascendente|Cotovelada Giratória|Defesa do Lutador|Contra-ataque do Ringue|Esquiva da Serpente|Academia de Ayutthaya|Santuário do Campeão|Nai Khanom Tom|Oito Armas do Dragão',
    dr:'Acólito da Cripta|Vampira do Véu|Lobo dos Cárpatos|Criada do Castelo|Caçador Noturno|Nosferatu das Ruínas|Guardião do Túmulo|Cavaleira do Sangue|Rito da Meia-noite|Banquete Carmesim|Convocação dos Morcegos|Mordida Sombria|Véu da Noite|Sangue Antigo|Sombra da Cripta|Sino da Meia-noite|Torre dos Morcegos|Capela Abandonada|Dama de Bran|Eclipse Carmesim',
    rm:'Escudeiro do Lácio|Centurião das Dunas|Patrulheira da Via Ápia|Portador da Águia|Arqueira Auxiliar|Ferreiro de Cartago|Legionário da Fronteira|Pretor da Gália|Edito do Senado|Marcha da Legião|Tributo da Província|Formação Testudo|Gládio de Marte|Socorro das Águias|Emboscada da Fronteira|Portões de Roma|Fórum das Províncias|Aqueduto Imperial|Trajano|Triunfo de Roma',
    au:'Guardião do Eucalipto|Diabo da Rocha|Vigia do Recifes|Canguru das Areias|Quokka da Aurora|Ema das Estepes|Crocodilo do Estuário|Dingo da Tempestade|Trilha da Opala|Expedição do Outback|Canto do Sonhar|Garra da Rocha|Refúgio de Coral|Chuva do Deserto|Fenda da Opala|Sombra do Eucalipto|Veio de Cristal|Fonte do Billabong|Guardião da Opala Negra|Arco-íris de Cristais',
    ma:'Guia de Tânger|Mercadora de Fez|Batedor do Saara|Pastora do Atlas|Vigia da Casbá|Escolta Berbere|Ferreiro de Marrakech|Guardião do Desfiladeiro|Feira de Fez|Rota da Casbá|Passagem do Atlas|Chá de Hortelã|Vento do Oásis|Manto do Caravaneiro|Emboscada das Dunas|Vigília da Caravana|Armazém de Safi|Mercado de Tânger|Ibn Battuta|Grande Rota do Sal',
    mn:'Arqueira das Estepes|Batedor a Cavalo|Pastor de Altai|Cavaleiro do Vento|Portadora do Estandarte|Corcel da Tempestade|Lanceiro do Khan|Guardião de Karakorum|Marcha dos Clãs|Rito das Estepes|Tática da Horda|Flecha de Tendão|Galope do Trovão|Recuo Fingido|Armadilha do Vale|Tempestade de Flechas|Acampamento Nômade|Estábulo Imperial|Subotai|Carga dos Dez Mil',
    eg:'Barqueiro do Nilo|Sacerdotisa de Ísis|Vigia de Karnak|Escriba de Luxor|Guardião de Tebas|Crocodilo de Sobek|Sentinela do Duat|Anúbis das Areias|Cheia de Assuã|Rito de Ísis|Julgamento da Pena|Luz de Rá|Proteção de Hórus|Areias de Seth|Sarcófago Selado|Vigília das Pirâmides|Templo de Karnak|Obelisco Solar|Hatshepsut|Barca da Eternidade',
    kr:'Calígrafa do Vento|Guardião de Gyeongbokgung|Fênix de Joseon|Mestra de Talismãs|Tigre da Lua|Arqueira do Pincel|Monge de Jade|Serpente de Nanquim|Selo do Fogo|Pincel das Águas|Pergaminho da Terra|Luz do Manuscrito|Vento Caligráfico|Sombra de Joseon|Talismã da Lua|Círculo de Tinta|Biblioteca Real Celeste|Jardim do Pincel|Rei Sejong|Mandato das Seis Tintas',
    nl:'Marinheira dos Diques|Engenheiro de Delft|Pescadora de Rotterdam|Capitã dos Canais|Sereia de Zeeland|Guardião do Moinho|Navio de Delft|Corsário de Amsterdã|Rede de Canais|Rota das Tulipas|Construir os Diques|Maré de Tempestade|Comporta de Emergência|Nevoeiro do Mar do Norte|Dique Oculto|Vigília do Porto|Moinho de Kinderdijk|Cais de Rotterdam|Michiel de Ruyter|Grande Cheia',
    mx:'Oferente de Copal|Guardiã da Milpa|Guerreiro do Coiote|Curandeira de Xochimilco|Alebrije do Sol|Sacerdote do Centeotl|Cavaleiro da Caveira|Jaguar de Obsidiana|Oferenda de Cempasúchil|Ritual da Milpa|Canto dos Antepassados|Lâmina de Obsidiana|Luz do Altar|Promessa de Mictlán|Véu dos Mortos|Caminho das Velas|Altar de Oferendas|Jardim de Xochimilco|Xólotl|Ponte de Mictlán',
    bs:'Vigia do Mastro|Mergulhadora de Pérolas|Marujo da Enseada|Navegadora das Estrelas|Corsário do Recife|Mestre dos Canhões|Capitã das Ilhas|Guardião do Galeão|Rota do Contrabando|Leilão de Nassau|Partilha do Saque|Tiro de Proa|Manobra da Vela|Remendo no Casco|Armadilha no Convés|Banco de Areia|Estaleiro dos Piratas|Cofre de Ouro|Benjamin Hornigold|Tesouro da República',
    in:'Acólito da Aurora|Tecelã da Seda|Guardião dos Mantras|Dançarina das Flores|Peregrina das Águas|Domador de Elefantes|Escudeiro de Jade|Protetor do Lótus|Óleo das Lamparinas|Rota dos Peregrinos|Ritual das Flores|Chama Purificadora|Cântico da Harmonia|Escudo Solar|Incenso Velado|Juramento da Lua|Jardim de Lótus|Templo dos Votos|Maharani da Aurora|Mandala da Harmonia',
    ca:'Batedora Boreal|Caiaque do Lago|Lince da Geada|Guarda Florestal|Herbalista do Pinhal|Caribu das Estepes|Alpinista das Neves|Gigante da Geleira|Novo Acampamento|Mapa das Trilhas|Provisões do Norte|Rajada do Gelo|Força do Pinhal|Manto Invernal|Sinal na Neve|Refúgio entre Pinheiros|Posto da Fronteira|Observatório da Aurora|Capitã do Ártico|Horizonte Boreal',
    ng:'Batedor do Bosque|Joalheira de Bronze|Guerreiro das Máscaras|Lanceiro da Guarda|Escudeira Real|Tamborileiro de Vigília|Emissária Ancestral|Guardião do Reino|Luz do Sol|Amuleto de Bronze|Fonte dos Espíritos|Dardo Reluzente|Máscara da Aurora|Círculo Protetor|Ira dos Ancestrais|Emboscada do Bosque|Santuário de Bronze|Altar Celestial|General Amara|Leopardo Ancestral',
  id:'Batedor da Costa|Pescadora do Porto|Guerreiro do Bambu|Acólita do Templo|Defensor da Fortaleza|Navegador das Monções|Espírito do Coral|Capitã das Ilhas|Rajada dos Ventos|Mercadoria Dourada|Águas Curativas|Projétil Vulcânico|Talismã de Pedra|Barreira do Recife|Tempestade Tropical|Emboscada da Selva|Farol do Porto|Santuário Insular|Almirante Ratna|Serpente dos Mares',
  vn:'Vigia do Arrozal|Arqueira de Bambu|Lanceiro do Planalto|Remador da Névoa|Batedor dos Juncos|Guardião de Jade|Capitã das Lanternas|Tigre do Delta|Bandeira da Aldeia|Rota do Rio|Chamado da Colina|Flecha de Jade|Avanço dos Lanceiros|Escudo de Bambu|Espreita da Selva|Ponte dos Juncos|Torre do Dragão|Pavilhão das Bandeiras|Rainha do Delta|Juramento do Dragão'
  };
  const forte=p=>maisForte(AR.aliados(p)), rival=p=>maisForte(AR.inimigos(p).filter(u=>!u.d.peste)), dono=u=>AR.dono(u);
  const amigos=p=>AR.aliados(p), ferir=(p,n)=>{const a=rival(p);if(a)AR.dano(a,n);}, fortalecer=(p,a,v)=>{const u=forte(p);if(u)AR.buff(u,a,v,false);};
  const cura=(p,n)=>AR.curarCapital(p,n), compra=p=>{if(p.deck.length>2)AR.comprar(p,1);};
  const efeito={
    br:['Dê +1/+0 aos aliados nesta rodada.',p=>amigos(p).forEach(u=>AR.buff(u,1,0)),'ginga'],
    jp:['Busque uma evolução no deck.',p=>AR.buscar(p,d=>!!d.evolui),'honra'],
    es:['Dê Golpe Rápido ao aliado mais forte nesta rodada.',p=>{const a=forte(p);if(a)AR.darKw(a,'rapido');},'rapido'],
    gr:['Dê Desafio ao aliado mais forte nesta rodada.',p=>{const a=forte(p);if(a)AR.darKw(a,'desafio');},'desafio'],
    no:['Agite 1.',p=>AR.agitar(p,1),'robusto'],
    pt:['Cure a Capital em até 3, conforme a Saudade (mínimo 1).',p=>cura(p,Math.min(3,1+(p.saudade||0))),'vigia'],
    pg:['Compre 1 carta se houver pelo menos 1 Era vivida.',p=>{if(p.erasN)compra(p);},'robusto'],
    ie:['Dê +1/+1 permanente ao Campeão.',p=>{const a=AR.campeao(p);if(a)AR.buff(a,1,1,false);},'desafio'],
    cn:['Avance um ano do Zodíaco.',p=>AR.avancarAno(p),'vigia'],
    ru:['Aplique 1 de Gelo ao inimigo mais forte.',p=>{const a=rival(p);if(a)AR.gelar(p,a,1);},'robusto'],
    oe:['Marque o inimigo mais forte como Procurado.',p=>{const a=rival(p);if(a)AR.darKw(a,'procurado',false);},'rapido'],
    pe:['Acelere o Sol em 1.',p=>AR.acelerarSol(p,1),'vigia'],
    th:['Dê +2/+1 ao aliado mais forte nesta rodada.',p=>{const a=forte(p);if(a)AR.buff(a,2,1);},'rapido'],
    dr:['Se for noite, ganhe 1 Sangue. De dia, cure 1 de sua Capital.',p=>AR.noite()?AR.ganharSangue(p,1):cura(p,1),'vampiro'],
    rm:['Dê Desafio ao aliado mais forte nesta rodada.',p=>{const a=forte(p);if(a)AR.darKw(a,'desafio');},'desafio'],
    au:['Busque um guardião de Opala ainda não registrado.',p=>auBuscar(p),'vigia'],
    ma:['Avance todas as caravanas aliadas.',p=>maComboios(p).forEach(maAvancar),'vigia'],
    mn:['Dê +2/+0 ao aliado mais forte nesta rodada.',p=>{const a=forte(p);if(a)AR.buff(a,2,0);},'rapido'],
    eg:['Cure 3 de sua Capital.',p=>cura(p,3),'robusto'],
    kr:['Componha um símbolo do elemento Fogo.',p=>Horizontes.escrita(p,'F'),'vigia'],
    nl:['Aumente a maré compartilhada em 1.',p=>Horizontes.mare(1),'vigia'],
    mx:['Reduza a Dívida em 1.',p=>Horizontes.divida(p,-1),'drenar'],
    bs:['Receba uma Moeda de Ouro.',p=>Piratas.ouro(p),'saquear'],
    in:['Cure 2 da Capital.',p=>cura(p,2),'vigia'],
    ca:['Adiante uma viagem em uma rodada.',p=>NovasRotas.adiantar(p),'vigia'],
    vn:['Dê +1/+0 aos aliados nesta rodada.',p=>amigos(p).forEach(u=>AR.buff(u,1,0)),'vigia'],
    ng:['Dê +1/+1 ao portador de máscara selecionado ou outro portador.',Dominios.fortalecer,'vigia'],
    id:['Dê +1/+1 ao ocupante da ilha selecionada ou de outra ilha.',Dominios.fortalecer,'vigia']
  };
  for(const [id,lista] of Object.entries(nomes)){
    const D=AR_DECKS[id], base=lista.split('|'),[txt,especial,kw]=efeito[id], nacao=D.nacao;
    if(base.length!==20)throw Error('Expansão incompleta '+id);
    const icone=AR_LIDERES[D.lider].icone;
    const registro=(i,custo,raridade)=>({id:'a_'+id+'_sup_'+(i+1),nome:base[i],nacao,custo,icone,raridade,suporte:true,arte:'a_'+id+'_sup_'+(i+1)});
    const unidades=[
      [1,2,1,[kw],'',null],[2,2,2,[],'Grito de Guerra: '+txt,especial],
      [2,3,2,['vigia'],'',null],[3,3,3,[kw],'Grito de Guerra: cure 1 da Capital.',p=>cura(p,1)],
      [3,3,4,[],'Grito de Guerra: '+txt,especial],[4,4,4,['robusto'],'',null],
      [4,4,3,[kw],'Grito de Guerra: cause 1 de dano ao inimigo mais forte.',p=>ferir(p,1)],
      [5,5,5,['esmagar'],'Grito de Guerra: compre 1 carta.',compra],
      [7,6,6,['lenda',kw],'Grito de Guerra: '+txt+' Dê +1/+1 permanente ao aliado mais forte.',p=>{especial(p);fortalecer(p,1,1);}]
    ];
    for(let j=0;j<9;j++){
      const i=j===8?18:j,[c,atk,vida,kws,texto,efeitoU]=unidades[j],d=registro(i,c,j===8?'lendaria':j>=6?'epica':j>=3?'rara':'comum');
      if(id==='ie'){
        const n=j===8?3:1+Math.floor(j/3),v=j%3===2?2:1;
        arTatica({...d,custo:j===8?5:1+Math.floor(j/2),velocidade:j%2?'rapida':'lenta',texto:'Seu Campeão ganha +'+n+'/+'+v+' permanente.'+(j===8?' Cure 3 da Capital.':''),efeito:u=>{const p=dono(u);const a=AR.campeao(p);if(a)AR.buff(a,n,v,false);if(j===8)cura(p,3);}});
        continue;
      }
      const extra={};
      if(id==='cn')extra.signo=['rato','boi','tigre','coelho','serpente','cavalo','cabra','dragao','macaco'][j];
      if(id==='kr')extra.simbolo='FVATLSFVA'[j];
      if(id==='nl')extra.aquatico=j%2===1;
      if(id==='in'&&j<8){extra.consagracao=p=>j%2?cura(p,2):ferir(p,1);extra.texto=(texto?texto+' ':'')+'Consagração: '+(j%2?'cure 2 da Capital.':'cause 1 ao inimigo mais forte.');}
      if(id==='ca'){extra.aoRetornar=u=>AR.buff(u,1,0,false);extra.texto=(texto?texto+' ':'')+'Ao retornar de viagem, +1/+0 permanente.';}
      if(id==='vn'){extra.papel=['vanguarda','flanco','retaguarda'][j%3];extra.texto=NovasRotas.papeis[extra.papel]+'. '+texto;}
      // Capitã das Ilhas e Guardião do Galeão: saque por dano excedente.
      if(id==='bs'&&j===6)Object.assign(extra,{kw:['saquear','esmagar'],atk:5});
      if(id==='bs'&&j===7)extra.kw=['saquear','esmagar'];
      if(id==='dr'&&j%2===0)extra.kw=[...new Set([...kws,'servo'].filter(x=>x!=='vampiro'))];
      if(id==='jp'&&j===1)Object.assign(extra,{evolui:['a_jp_sup_1'],custoDireto:4});
      if(id==='jp'&&j===2)Object.assign(extra,{evolui:['a_jp_sup_2'],custoDireto:5});
      arUnidade({...d,atk:atk+(id==='bs'?2:id==='ng'&&j<8?1:0),vida:vida+(id==='bs'?1:id==='id'&&j>=3&&j<8?-1:0),kw:kws,texto,...(efeitoU?{grito:u=>efeitoU(dono(u))}:{}),...extra});
    }
    const t=(i,c,vel,r,txt,fn,alvo,extra={})=>arTatica({...registro(i,c,r),velocidade:vel,texto:txt,efeito:(u,a)=>fn(dono(u),a,u),alvo,...extra});
    t(8,2,'lenta','comum',txt,especial);
    t(9,3,'lenta','rara','Compre 2 cartas.',p=>AR.comprar(p,2));
    t(10,3,'lenta','rara',txt+' Cure 2 da Capital.',p=>{especial(p);cura(p,2);});
    t(11,2,'rapida','comum','Cause 2 de dano a um inimigo.',(p,a,u)=>AR.dano(a,2,u),{quem:'inimigo'},{danoSuporte:2});
    t(12,2,'rapida','rara','Dê +2/+2 a um aliado nesta rodada.',(p,a)=>AR.buff(a,2,2),{quem:'aliado'});
    t(13,1,'rapida','comum','Dê Barreira a um aliado nesta rodada.',(p,a)=>AR.darKw(a,'barreira'),{quem:'aliado'});
    arSegredo({...registro(14,2,'rara'),gatilho:'ataque',texto:'Quando o rival atacar, atordoe o atacante mais forte.',efeito:()=>{const a=maisForte(AR.estado().combate.pares.map(x=>x.a));if(a)AR.atordoar(a);}});
    arSegredo({...registro(15,2,'epica'),gatilho:'morte',texto:'Quando um aliado morrer, cure 2 da Capital e execute: '+txt,efeito:p=>{cura(p,2);especial(p);}});
    arContinua({...registro(16,3,'rara'),texto:'Unidades aliadas têm +1 de Vida.',auraVida:()=>1});
    arContinua({...registro(17,4,'epica'),texto:'No início da rodada, '+txt.charAt(0).toLowerCase()+txt.slice(1),ouvir:(c,p,t)=>{if(t==='rodada')especial(p);}});
    t(19,6,'lenta','lendaria','Cure 3 da Capital, compre 1 carta e execute: '+txt,p=>{cura(p,3);compra(p);especial(p);});
  }
})();

