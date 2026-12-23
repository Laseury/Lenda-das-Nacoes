/* Academia das Nações. Objetivos de treino observam ações reais, sem alterar regras do motor. */
const AR_TUTORIAL = (()=>{
  const nuc='#ar-nucleo-0 button, #ar-luta [data-nucleo="0"]', mao='#ar-mao-eu .pode', lider='#ar-lider-eu .ar-poder';
  const saga=p=>p.saga?.feitos.size||0;
  /* Escolhas de abertura pedagógicas. Todas as cartas já pertencem à lista original;
     o motor apenas as coloca no topo do deck no modo de treino local. */
  const aberturas={br:'sambista capoeirista ritmista acai',jp:'lavrador aspespada kamae dojo',es:'palmero guitarrista solea buleria',gr:'mensageiro hoplita ambrosia lanca',no:'pescador skald hidromel redemoinho',pt:'grumete cartografo fadista fado',pg:'trilobita nomade harmonia elementos',ie:'treino carro couro cathbad',cn:'rato coelho fogos roda',ru:'campones lobo vento samovar',oe:'vaqueiro pistoleiro cartaz duelo',pe:'lhama chasqui intihuatana quipu',th:'pad aprendiz guarda chute',dr:'morcego szgany sede lua',rm:'hastatus legionario pilum testudo',au:'cucaburra diabo vombate galeria',ma:'batedora caravana cha atalho',mn:'0 1 2 8',eg:'0 1 2 8',kr:'0 1 8 11',nl:'1 0 10 8',mx:'0 5 8 9',bs:'recruta bucaneiro canhoes bandeira',in:'0 1 2 8',ca:'0 1 3 8',vn:'0 1 2 14',ng:'0 1 2 10',id:'0 1 2 8'};
  function maoInicial(id){return (aberturas[id]||'').split(' ').filter(Boolean).map(k=>'a_'+id+'_'+k).filter(k=>AR_DECKS[id].cartas.some(([c])=>c===k));}
  // Um treino tem cenas independentes, mas todas as jogadas são feitas no motor real.
  // A cena inicial conserva a mão original; as seguintes montam posições de estudo.
  const etapa=(titulo,dica,config,ok,roteiro,foco=nuc)=>({titulo,dica,config,ok,roteiro,foco});
  const carta=(id)=>'a_'+id;
  const joga=(id,alvo=null,op={})=>['jogar',carta(id),alvo,op];
  const poder=(alvo=null,op={})=>['poder',alvo,op];
  const ataque=(...is)=>['atacar',is];
  const acao=(k,i=null)=>['nacao',k,i];
  const pwr=(p,g,e)=>e.has('poder');
  const tetoCapital=g=>g.academiaCapital??30;
  const m=(t,d,c,o,r,f)=>etapa(t,d,c,o,r,f);
  // As instruções incluem o motivo estratégico, além de indicar a ação concreta.
  const aulas={
    br:[m('Ginga em conjunto','Selecione os dois Sambistas e confirme o ataque. Ginga recompensa atacar em grupo: compare com atacar sozinho.',{campo:['br_sambista','br_sambista']},(p,g,e)=>e.has('bando'),[ataque(0,1)],'#ar-fila-eu, #ar-ok')],
    jp:[m('Evoluir em vez de invocar','O Lavrador já esteve em campo uma rodada. Selecione o Aspirante da Espada e escolha Evoluir sobre ele. A evolução soma o ataque anterior ao novo; jogar direto não soma.',{campo:['jp_lavrador'],mao:['jp_aspespada']},(p,g,e)=>e.has('evolucao'),[joga('jp_aspespada','a0')],mao),
      m('Proteja seu investimento','Use Lição do Mestre no Aspirante. O Desafio deixa você escolher um bloqueador favorável; o bônus dura somente esta rodada.',{campo:['jp_aspespada']},pwr,[poder('a0')],lider)],
    es:[m('Toque dois Palos diferentes','Jogue Soleá e Bulería (no Palmero). Aguarde a resolução de cada uma: Palos distintos liberam Leis permanentes da Saga.',{campo:['es_palmero'],mao:['es_solea','es_buleria']},p=>saga(p)>=2,[joga('es_solea'),joga('es_buleria','a0')],mao)],
    gr:[m('O Trabalho de Cérbero','Um Hoplita caiu anteriormente. Jogue Descida ao Hades: reviver um aliado cumpre o Trabalho de Cérbero. Outros Trabalhos vêm de combates.',{mao:['gr_hades'],ajuste:p=>p.mortos=['a_gr_hoplita']},p=>p.saga.feitos.has('cerbero'),[joga('gr_hades')],mao)],
    no:[m('Agite antes de mobilizar','Use Rede de Ran. Agitar fortalece o Tentáculo mesmo longe do campo; depois invoque o Pescador para trazê-lo.',{mao:['no_pescador']},(p,g,e)=>p.agitado>0&&p.campo.some(u=>u.d.tentaculo),[poder(),joga('no_pescador')],lider),
      m('Dano que cresce com a maré','Com o Tentáculo já fortalecido, jogue Onda contra o inimigo. Observe que o dano depende do Ataque do Tentáculo.',{campo:['no_pescador'],mao:['no_onda'],ajuste:p=>AR.agitar(p,3)},(p,g,e)=>e.has('resolve:a_no_onda'),[joga('no_onda','i0')],mao)],
    pt:[m('Descobrir não é comprar','Jogue Cartógrafo e escolha uma das três Táticas oferecidas. Observe a Saga avançar depois da escolha; procure cartas que atendam sua estratégia.',{mao:['pt_cartografo']},p=>saga(p)>0&&!AR.estado().pendente,[joga('pt_cartografo'),['descobrir']],mao),
      m('Saudade e crescimento','Use Verso Épico no Fadista. O bônus é permanente; mantenha a unidade para explorar a Saudade nas próximas rodadas.',{campo:['pt_fadista']},pwr,[poder('a0')],lider)],
    pg:[m('Escolha a Era','Jogue Tremor e escolha um dos Eventos exibidos. O Clima muda os efeitos de Eco. Termine a rodada sob a Era escolhida.',{mao:['pg_tremor'],campo:['pg_trilobita']},p=>p.erasN>0,[joga('pg_tremor'),['evento'],['rodada']],mao)],
    ie:[m('Arme o campeão','Jogue Gáe Bulg para equipar Cú Chulainn. A lança acompanha os ataques; proteja o campeão com reforços, não com um exército.',{mao:['ie_gaebulg']},(p,g,e)=>e.has('equipar'),[joga('ie_gaebulg')],mao),
      m('Investida sem estandarte','O campeão já recebeu reforços de Ataque. Mesmo com o Estandarte do rival, selecione o campeão e confirme a investida. A primeira custa 5; as seguintes ficam mais caras.',{estandarte:1,ajuste:p=>p.campo[0].permAtk=3},(p,g,e)=>e.has('combate')&&p.investidas>0,[ataque(0)],'#ar-fila-eu, #ar-ok')],
    cn:[m('Bênção do ano do Rato','O ano atual é Rato. Selecione o Rato de Jade no campo e ative a Bênção (escolha um alvo se pedido). A mesma unidade só recebe uma Bênção por ano.',{campo:['cn_rato','cn_coelho'],ajuste:(p,g)=>AR.mudarAno('rato',p)},(p,g,e)=>e.has('bencao'),[['bencao',0]],'#ar-fila-eu')],
    ru:[m('Escolha quem congelar','Use Sopro do Norte no inimigo. O Gelo reduz Vida e pode impedir o combate; escolha a ameaça, não necessariamente o menor alvo.',{campo:['ru_lobo']},p=>p.frio>0,[poder('i0')],lider),m('Crie um Estilhaço','O inimigo está a apenas 2 de Vida. Use Sopro do Norte nele: ao cair pelo Gelo, ele se torna um Estilhaço na mão do rival. O Estilhaço fere o próximo personagem que o rival jogar ou a Capital se ativado diretamente.',{inimigos:['br_sambista'],ajuste:(p,g)=>{const u=g.jog[1].campo[0];u.dano=Math.max(0,AR.vida(u)-2);}},(p,g)=>g.jog[1].mao.some(c=>c.d.estilhaco),[poder('i0')],lider)],
    oe:[m('Caçada ao procurado','Marque o inimigo com Cartaz do Xerife; depois jogue Saque nele. O bônus de dano e a recompensa fazem a caçada valer mais.',{mao:['oe_saque'],inimigos:['br_sambista']},(p,g,e)=>e.has('recompensa')||p.ouro>0,[poder('i0'),joga('oe_saque','i0')],lider)],
    pe:[m('Acelere até o Panteão','O Sol está em 1. Use Amarrar o Sol para chegar a zero e transformar as cartas no Panteão. Não é necessário esperar uma rodada.',{ajuste:p=>p.sol=1},p=>AR.eraDosDeuses(p),[poder()],lider)],
    th:[m('Os Oito Membros','Arun está pronto e há um bloqueador fraco. Ataque com ele e sobreviva ao combate. A Saga conta combates sobrevividos com bloqueador; proteger Arun é mais importante que atacar a Capital.',{campo:['th_arun'],inimigos:['br_sambista']},p=>saga(p)>0,[ataque(0)],'#ar-fila-eu, #ar-ok')],
    dr:[m('Desperte os vampiros','Use Crepúsculo para passar de Dia a Noite. Então ataque com o vampiro. À Noite os vampiros podem lutar e coletar Sangue.',{campo:['dr_morcego'],inimigos:[],ajuste:(p,g)=>g.noite=false},p=>p.sangue>0,[poder(),ataque(0)],lider)],
    rm:[m('Conquiste uma província','Ataque com seu Legionário contra o bloqueador fraco. Se o Romano sobreviver e o inimigo cair, a carta capturada entra na mão.',{campo:['rm_legionario'],inimigos:['br_sambista']},p=>AR.provincias(p)>0,[ataque(0)],'#ar-fila-eu, #ar-ok')],
    au:[m('Registre uma nova espécie','Ataque com a Cucaburra contra o bloqueador forte. Ao cair, ela deixa um Veio no cofre. Essa perda pode preparar uma reanimação futura; registrar duas espécies libera o Leito do Rio.',{campo:['au_cucaburra'],inimigos:['br_zumbi']},p=>p.auEspecies?.includes('a_au_cucaburra')&&p.auVeios?.length>0,[ataque(0)],'#ar-fila-eu, #ar-ok'),m('Proteja ou gaste o Veio','Há três Veios guardados. Use Clarão de Opala no inimigo e escolha NÃO lapidar: cause 2 sem perder sua reserva de reanimações.',{mao:['au_clarao'],ajuste:p=>p.auVeios=['a_au_cucaburra','a_au_vombate','a_au_diabo']},(p,g,e)=>e.has('resolve:a_au_clarao')&&p.auVeios.length===3,[joga('au_clarao','i0',{recurso:0})],mao),
      m('Lapide para fortalecer','Use Ler a Pedra no guardião aliado e escolha lapidar 1 Veio. O ganho permanente de +2/+2 custa a chance de reanimar aquela espécie.',{campo:['au_cucaburra'],ajuste:p=>p.auVeios=['a_au_cucaburra','a_au_vombate']},(p,g,e)=>p.auVeios.length===1&&e.has('poder'),[poder('a0',{recurso:1})],lider),
      m('Reanime pelo núcleo','Duas espécies já foram registradas. Abra Cofre dos Veios: use a Galeria primeiro (exige dois Veios), depois o Leito do Rio. Cada fonte reanima uma vez nesta rodada, sem gastar Influência.',{continuas:['au_galeria'],ajuste:(p,g)=>{p.auEspecies=['a_au_cucaburra','a_au_vombate'];p.auVeios=['a_au_cucaburra','a_au_vombate','a_au_diabo'];p.saga.leis.add('au_leito');p.auLeitoPronto=p.auGaleriaPronta=g.rodada;}},(p,g,e)=>e.has('opala:galeria')&&e.has('opala:leito'),[acao('opala-galeria'),acao('opala-leito')])],
    ma:[m('Escolha a hora de descarregar','A Caravana está na segunda etapa. Jogue Atalho nela para avançar à terceira, então use Fechar negócio. Entregar na terceira etapa dá o melhor prêmio, mas esperar demais pode perder a carga.',{campo:['ma_caravana','ma_batedora'],mao:['ma_atalho'],ajuste:p=>p.campo[0].etapas=2},p=>p.entregasAtlas>0&&p.campo[1]?.permAtk>0,[joga('ma_atalho','a0'),poder('a0')],mao)],
    mn:[m('Cavalaria em grupo','Use Galope no cavaleiro mais forte para dar Esmagar. Selecione os dois cavaleiros e confirme o ataque; cada participante ajuda a Saga.',{campo:['mn_0','mn_1']},(p,g,e)=>e.has('poder')&&e.has('bando')&&p.cavaleiros>0,[poder('a1'),ataque(0,1)],lider)],
    eg:[m('Defenda até a Aurora','Estamos na rodada 9. Seus soldados não podem atacar ainda. O rival iniciou um ataque: escolha seu soldado como bloqueador e confirme. Depois passe até a rodada 10.',{rodada:9,campo:['eg_1'],inimigos:['br_sambista'],ajuste:(p,g)=>{g.vez=g.estandarte=1;AR.atacar(g.jog[1],[g.jog[1].campo[0]]);}},(p,g,e)=>e.has('defesa')&&g.rodada>=10,[['bloquear'],['rodada']],'#ar-fila-eu, #ar-ok'),
      m('A Décima Aurora','Agora é a rodada 10. Ataque com o soldado: o deck já pode atacar. A Barca Solar também foi liberada; use-a para causar 7 à Capital rival.',{rodada:10,campo:['eg_1'],mao:['eg_10'],inimigos:[]},(p,g,e)=>e.has('combate')&&e.has('resolve:a_eg_10'),[ataque(0),joga('eg_10')],mao)],
    kr:[m('Escolha sua tinta','A escrita está vazia. Abra o Alfabeto Celestial, selecione a terceira casa e a tinta A; use Pincel Real. As duas primeiras casas permanecem vazias. O poder nunca substitui uma letra já escrita.',{},(p,g,e)=>p.tracos==='--A'&&e.has('poder'),[acao('casa-2'),acao('A'),poder()],nuc),m('Componha FFF e ative','Você tem FF. Jogue uma carta Fogo para acrescentar o terceiro símbolo. As três letras ficam reservadas. Abra o Alfabeto Celestial, clique em Compor Escritura e depois em Ativar para pagar o custo e conjurar o Cometa Rubro.',{mao:['kr_0'],ajuste:p=>p.tracos='FF'},(p,g,e)=>e.has('escrituraAtivada'),[joga('kr_0'),acao('compor-escritura'),['escritura']],nuc),m('Corrija uma receita','FFA não é uma receita. Jogue Retificação Celestial, escolha a terceira casa e a tinta F. FFF fica reservada. Componha e ative o Cometa Rubro no Alfabeto Celestial.',{mao:['kr_28'],ajuste:p=>p.tracos='FFA'},(p,g,e)=>e.has('escrituraAtivada'),[joga('kr_28',null,{recurso:13}),acao('compor-escritura'),['escritura']],mao),m('Reserve seu futuro','A receita LAV já está completa. As letras ficam guardadas enquanto você espera; nenhuma magia surge sozinha. Agora componha o Farol das Estrelas gratuitamente, depois ative para comprar duas cartas e curar a Capital.',{ajuste:p=>{p.tracos='LAV';p.capital-=3;}},(p,g,e)=>e.has('acao:compor-escritura')&&e.has('escrituraAtivada'),[acao('compor-escritura'),['escritura']],nuc)],
    nl:[m('Controle as comportas','Na maré 2, confira se o núcleo mostra a direção Subir (clique para alternar se mostrar Baixar). Use o poder das Comportas. Depois da resolução a maré deve estar em 3. Na cheia, unidades terrestres sofrem restrições; seus Anfíbios prosperam.',{campo:['nl_1'],ajuste:(p,g)=>{g.mare=2;p.baixar=false;}},(p,g,e)=>g.mare===3&&e.has('poder'),[poder()],nuc)],
    mx:[m('Crédito e quitação','Você tem 1 Influência. Jogue a unidade com Crédito 2: a diferença vira Dívida Espiritual. Depois use a ação Quitar no núcleo, pagando 1 Influência (na rodada seguinte se necessário).', {mao:['mx_1'],inf:1},(p,g,e)=>e.has('contraiu')&&e.has('acao:quitar'),[joga('mx_1'),['rodada'],acao('quitar')],mao),
      m('Ritual de sacrifício','Há dívida 3 e um aliado com Último Suspiro. Abra Dívida Espiritual e faça um Ritual com o aliado. Sacrificar pode quitar mais dívida, mas custa presença de campo.',{campo:['mx_0'],ajuste:p=>p.divida=3},(p,g,e)=>e.has('acao:ritual')&&e.has('quitouDivida')&&p.campo.length===0,[acao('ritual',0)])],
    bs:[m('Aprenda a poupar ouro','Use Moedas de Ouro para ganhar uma moeda; depois jogue Canhões e selecione 0 moedas. Assim você causa 3 de dano e conserva o ouro.',{mao:['bs_canhoes'],ajuste:p=>p.moedas=2},(p,g,e)=>e.has('poder')&&e.has('resolve:a_bs_canhoes')&&p.moedas===3,[poder(),joga('bs_canhoes','i0',{recurso:0})],lider),
      m('Gaste quando o alvo vale a pena','O Navio permite gastar de 0 a 5 moedas. Jogue-o, escolha um inimigo e invista 3 moedas para causar 3 de dano. Reserve ouro para Anne, Canhões, Motim e os demais efeitos opcionais.',{mao:['bs_navio'],ajuste:p=>p.moedas=4},(p,g,e)=>e.has('carta:a_bs_navio')&&p.moedas===1,[joga('bs_navio','i0',{recurso:3})],mao),
      m('Invista em tripulantes','Jogue Contrabandista escolhendo 1 moeda para comprar uma carta. Depois jogue Anne escolhendo 1 moeda para fortalecê-la permanentemente. Não é obrigatório gastar nos dois; neste exercício pratique os dois investimentos.',{mao:['bs_contrabandista','bs_anne'],ajuste:p=>p.moedas=3},(p,g,e)=>e.has('carta:a_bs_contrabandista')&&e.has('carta:a_bs_anne')&&p.moedas===1,[joga('bs_contrabandista',null,{recurso:1}),joga('bs_anne',null,{recurso:1})],mao),
      m('Ouro para sobreviver','Sua Capital foi ferida. Jogue Amaldiçoado pagando 2 moedas para curar 4. Em seguida use Motim, pagando as 2 restantes para atordoar e causar dano ao inimigo.',{mao:['bs_amaldicoado','bs_motim'],ajuste:p=>{p.moedas=4;p.capital-=6;}},(p,g,e)=>e.has('carta:a_bs_amaldicoado')&&e.has('resolve:a_bs_motim')&&p.moedas===0,[joga('bs_amaldicoado',null,{recurso:2}),joga('bs_motim','i0',{recurso:2})],mao)],
    in:[m('Consagre uma carta','Abra o núcleo e faça Oferenda Tática com a carta de Consagração da mão. Escolha a recompensa Renovação: além de comprar, a Consagração cura a Capital. A carta oferecida sai do jogo.',{mao:['in_0'],ajuste:p=>p.capital-=5},(p,g,e)=>e.has('consagracao'),[['oferta','a_in_0','renovacao']])],
    ca:[m('Uma expedição à Floresta','Abra Mapa das Expedições e envie a unidade à Floresta. Ela deixa o campo e retorna com bônus permanente na próxima rodada. Passe até vê-la de volta.',{campo:['ca_0']},(p,g,e)=>p.viagens>0&&e.has('acao:exp-floresta'),[acao('exp-floresta',0),['rodada']])],
    vn:[m('A ordem da formação','Selecione as três unidades na sequência Vanguarda → Flanco → Retaguarda e confirme. A ordem é essencial: Vanguarda ganha Vida, Flanco Golpe Rápido e Retaguarda Esmagar.',{campo:['vn_0','vn_1','vn_2']},p=>p.formacoes>0,[ataque(0,1,2)],'#ar-fila-eu, #ar-ok')],
    ng:[m('Máscara Solar','Abra o Altar das Máscaras, atribua a Solar ao aliado e depois ataque com o portador. O bônus Solar só atua no ataque; Guardiã protege e Mensageira recompensa acertar a Capital.',{campo:['ng_0']},(p,g,e)=>p.efeitosDominio>0&&e.has('acao:dom-atribuir-solar'),[acao('dom-atribuir-solar',0),ataque(0)])],
    id:[m('Ocupe a Ilha do Comércio','Abra o Mapa das Ilhas, atribua Comércio ao aliado por 1 Influência e mantenha-o vivo até a próxima rodada. A ilha gera Influência enquanto ocupada.',{campo:['id_1']},(p,g,e)=>p.efeitosDominio>0&&e.has('acao:dom-atribuir-comercio'),[acao('dom-atribuir-comercio',0),['rodada']])]
  };
  // Todas as fontes preparadas (incluindo relíquias de suporte e evoluções),
  // uma cena por fonte, sem depender de encontrar uma carta específica no deck.
  function aulaManual(id,d){
    const n=d.id.split('_').slice(1).join('_'), c={campo:[],continuas:[],inimigos:['br_sambista','br_capoeirista']};
    if(d.tipo==='unidade')c.campo.push(n);else c.continuas.push(n);
    const base=maoInicial(id).find(k=>AR_CARTAS[k].tipo==='unidade'&&!AR_CARTAS[k].evolui);
    if(base&&base!==d.id)c.campo.push(base.slice(2));
    if(id==='ma')c.campo=['ma_caravana','ma_batedora'];
    if(id==='ca')c.campo=['ca_0','ca_1'];
    c.ajuste=(p,g)=>{
      if(id==='pg'){g.mundo=Object.values(AR_MUNDO).find(x=>x.clima==='vida');g.mundoAte=g.rodada+2;}
      if(id==='nl')g.mare=3;
      if(id==='dr'){g.noite=true;p.capital-=4;}
      if(id==='pe')p.sol=3;
      if(id==='kr')p.tracos='FF';
      if(id==='ma')p.campo[0].etapas=1;
      if(id==='ca')NovasRotas.partir(p,p.campo[0],'montanha');
      if(id==='ng'||id==='id')Dominios.atribuir(p,p.campo[0],id==='ng'?'solar':'comercio');
    };
    const nome=d.manual.nome, variantes=!!d.manual.variantes, direcao=d.id==='a_nl_8'?'baixar':'subir';
    const complemento=variantes?(direcao==='baixar'?'Baixe a maré agora para reabrir opções de combate.':'Suba a maré agora para chegar à cheia e restringir unidades terrestres.'):d.manual.alvo?'Escolha um alvo no painel; o poder não decide por você.':id==='pg'?'O Eco usa o clima na hora da ativação.':id==='ca'?'A viagem pelas Montanhas pode ser adiantada para a próxima rodada.':id==='kr'?'O último F completa a receita. Componha a Escritura no momento desejado e só então ative.':id==='ng'||id==='id'?'O reforço é aplicado ao vínculo selecionado.':'Use antes de passar ou atacar, se o efeito ajudar nesta rodada.';
    return m('Ativação manual · '+d.nome,'A fonte '+d.nome+' sobreviveu à rodada anterior e está preparada. Abra o núcleo e ative '+nome+'. '+d.texto+' '+complemento+' É grátis, uma vez por fonte, com Pilha vazia.',c,
      (p,g,e)=>e.has('manual:'+d.id+(variantes?':'+direcao:''))&&(id!=='kr'||e.has('escrituraAtivada')),
      [['manual',d.id,variantes?direcao:null],...(id==='kr'?[acao('compor-escritura'),['escritura']]:[])]);
  }
  function metas(id){
    const inicial=m('Mão inicial','Examine os custos de suas cartas de estudo. Mantenha a mão ou pratique a troca por menos cartas. Os próximos exercícios têm posições de estudo, não uma partida competitiva.',null,(p,g)=>g.rodada>0&&!g.pendente,['manter'],'');
    const primeira=m('Faça sua primeira jogada','Clique em uma carta iluminada da mão, leia o efeito e confirme a jogada. A Influência paga o custo; escolha um alvo se necessário. Nesta posição você tem Influência suficiente; em uma partida ela cresce a cada rodada.',{mao:[maoInicial(id)[0].slice(2)],campo:id==='jp'?['jp_lavrador']:[]},(p,g,e)=>e.has('carta')&&!g.pilha.length,[],mao);
    const defensor=AR_DECKS[id].cartas.map(([k])=>k).find(k=>AR_CARTAS[k].tipo==='unidade'&&!AR_CARTAS[k].evolui&&!AR_CARTAS[k].kw?.includes('imprudente'));
    const defesa=m('Aprenda a bloquear','O rival declarou um ataque. Se aparecer Passar, confirme para entrar na fase de defesa. Selecione um aliado e associe-o ao atacante; depois confirme o bloqueio. Compare Ataque e Vida antes de escolher. Não é necessário vencer o combate para aprender.',{campo:defensor?[defensor.slice(2)]:[],inimigos:['br_sambista'],ajuste:(p,g)=>{g.noite=true;g.vez=g.estandarte=1;AR.atacar(g.jog[1],[g.jog[1].campo[0]]);}},(p,g,e)=>e.has('defesa'),[['bloquear']],'#ar-fila-eu, #ar-ok');
    // Decks cuja lição nacional já pede um ataque não precisam repeti-lo.
    const nacionalAtaca=aulas[id].some(x=>x.roteiro.some(p=>p[0]==='atacar'));
    const atacante=AR_DECKS[id].cartas.map(([k])=>k).find(k=>AR_CARTAS[k].tipo==='unidade'&&!AR_CARTAS[k].evolui&&AR_CARTAS[k].atk>0);
    const ofensiva=m('Aprenda a atacar','O Estandarte está com você. Selecione a unidade aliada e confirme Atacar. O rival está sem bloqueadores: passe pelas janelas de combate e observe o dano na Capital inimiga.',{campo:atacante?[atacante.slice(2)]:[],inimigos:[],ajuste:(p,g)=>{g.noite=true;}},(p,g,e)=>e.has('combate')&&g.jog[1].capital<tetoCapital(g),[ataque(0)],'#ar-fila-eu, #ar-ok');
    return [inicial,primeira,defesa,...(nacionalAtaca?[]:[ofensiva]),...aulas[id],...Object.values(AR_CARTAS).filter(d=>d.nacao===AR_DECKS[id].nacao&&d.manual).map(d=>aulaManual(id,d))];
  }
  const chave='arena.academia.v2';
  function carregar(){try{const v=JSON.parse(localStorage.getItem(chave)||'{}');return v&&typeof v==='object'?v:{};}catch{return {};}}
  function salvar(t){try{const v=carregar();v[t.id]=Math.max(Number(v[t.id])||0,t.feitas.size);localStorage.setItem(chave,JSON.stringify(v));}catch{}}
  function iniciar(id,retomar=true){
    if(!aulas[id])throw Error('Lição nacional inexistente: '+id);
    const ms=metas(id),n=retomar?Math.max(0,Math.min(ms.length-1,Number(carregar()[id])||0)):0;
    return {id,metas:ms,idx:n,feitas:new Set(Array.from({length:n},(_,i)=>i)),eventos:new Set(),minimizado:false,completo:false,pronto:false};
  }
  function preparar(t,g){
    if(!g?.academia||g.online||t.id!==g.jog[0].deckId)throw Error('Cenário exclusivo da Academia local.');
    t.preparando=true;t.eventos.clear();t.pronto=false;t.rivalInvocou=null;
    const p=g.jog[0],r=g.jog[1],c=t.metas[t.idx].config;
    if(c){
      if(g.pendente?.tipo==='troca')AR.manterMao(p);
      Object.assign(g,{rodada:c.rodada||4,vez:0,estandarte:c.estandarte??0,fase:'acao',pilha:[],pilhaDono:null,passes:0,atacou:false,combate:null,pendente:null,pendFila:[],vencedor:null,motivo:'',mundo:null,mundoFila:null,mundoAte:0});
      for(const q of [p,r]){q.mao=[];q.campo=[];q.continuas=[];q.segredos=[];q.mortos=[];q.escrituras=[];q.inf=q.maxInf=10;q.reserva=0;q.lider.usado=-1;q.lider.usos=0;if(q.saga){q.saga.feitos.clear();q.saga.leis.clear();}}
      p.inf=c.inf??10;g.academiaCapital=r.capital;
      const inv=(q,k)=>{const u=AR.invocar(q,carta(k));u.entrou=g.rodada-1;return u;};
      if(AR_DECKS[t.id].campeao){const u=AR.invocar(p,AR_DECKS[t.id].campeao);u.entrou=g.rodada-1;}
      for(const k of c.campo||[])inv(p,k);
      for(const k of c.inimigos??['br_capoeirista'])inv(r,k);
      for(const k of c.continuas||[]){AR.paraMao(p,carta(k));p.continuas.push(p.mao.pop());}
      for(const k of c.mao||[])AR.paraMao(p,carta(k));
      for(const x of [...p.campo,...p.continuas])if(x.d.manual)x.manualRodada=g.rodada;
      c.ajuste?.(p,g);
      g.log=[];AR.log('Academia: '+t.metas[t.idx].titulo+'. Posição de estudo preparada.','rodada');
    }
    t.anteriorDivida=p.divida||0;t.preparando=false;
  }
  function observar(t,tipo,d,eu){
    if(!t||t.preparando||t.pronto||!d)return;
    const meu=d.p?.i===eu, unidade=d.u?.dono===eu,e=t.eventos;
    if((tipo==='entrar'&&unidade&&d.daMao)||(meu&&['tatica','continua','segredoPosto','equipar'].includes(tipo))||(tipo==='evolucao'&&unidade)){
      e.add('carta');const id=d.c?.id||d.u?.id;if(id)e.add('carta:'+id);
    }
    if(meu&&tipo==='ataque'){e.add('combate');if(d.quantidade>=2)e.add('bando');}
    if(meu&&tipo==='defesa'&&d.n>0){e.add('combate');e.add('defesa');}
    if(unidade&&tipo==='evolucao')e.add('evolucao');
    if(meu&&['equipar','bencao','recompensa'].includes(tipo))e.add(tipo);
    if(meu&&tipo==='acaoNacao')e.add('acao:'+d.acao);
    if(meu&&tipo==='opalaManual')e.add('opala:'+d.fonte);
    if(meu&&tipo==='manual'){e.add('manual:'+d.fonte.id);e.add('manual:'+d.fonte.id+':'+d.acao.split('-').at(-1));}
    if(tipo==='resolve'&&!d.falhou&&d.item?.p===eu){if(d.item.tipo==='poder')e.add('poder');if(d.item.c){e.add('resolve:'+d.item.c.id);if(d.item.c.seq)e.add('escrituraAtivada');}}
    if(meu&&tipo==='oferta'&&d.c?.d.consagracao)e.add('consagracao');
  }
  function atualizar(t,p,g){
    if(!t||!p||!g||p.deckId!==t.id)return null;
    if(!t.pronto){
      if(t.id==='mx'){if(t.anteriorDivida<(p.divida||0))t.eventos.add('contraiu');if(t.anteriorDivida>(p.divida||0))t.eventos.add('quitouDivida');t.anteriorDivida=p.divida||0;}
      if(!g.pendente&&!g.pilha.length&&(g.fase==='acao'||g.vencedor!==null)&&t.metas[t.idx].ok(p,g,t.eventos)){
        t.feitas.add(t.idx);t.pronto=true;t.completo=t.feitas.size===t.metas.length;salvar(t);
      }
    }
    return {atual:t.metas[t.idx],idx:t.idx,total:t.metas.length,feitas:t.feitas.size,completo:t.completo,pronto:t.pronto};
  }
  function avancar(t){if(!t.pronto||t.completo)return false;t.idx++;t.pronto=false;return true;}
  // Rival didático: sem cartas novas durante uma cena. Bloqueia com o mais
  // fraco disponível e passa; não rouba a janela de praticar a habilidade.
  function treinar(t,p,g){
    if(!t||!AR.minhaVez(p)||!p.ia)return false;
    if(g.fase==='bloqueio'){
      const mapa={},usados=new Set();
      for(const x of g.combate.pares){if(x.b)continue;const u=p.campo.filter(u=>!usados.has(u)&&AR.podeBloquear(u,x.a)).sort((a,b)=>AR.atk(a)-AR.atk(b))[0];if(u){mapa[x.a.uid]=u;usados.add(u);}}
      return AR.bloquear(p,mapa);
    }
    return AR.passar(p);
  }
  const progresso=id=>Math.min(metas(id).length,Number(carregar()[id])||0);
  const nacional=Object.fromEntries(Object.entries(aulas).map(([id,ms])=>[id,ms[0]]));
  return {iniciar,preparar,avancar,observar,atualizar,nacional,maoInicial,treinar,metas,progresso,concluido:id=>progresso(id)===metas(id).length};
})();
