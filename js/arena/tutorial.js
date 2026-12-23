/* Academia das Nações. Objetivos de treino observam ações reais, sem alterar regras do motor. */
const AR_TUTORIAL = (()=>{
  const nuc='#ar-nucleo-0 button, #ar-luta [data-nucleo="0"]', mao='#ar-mao-eu .pode', lider='#ar-lider-eu .ar-poder';
  const meta=(titulo,dica,ok,foco=nuc)=>({titulo,dica,ok,foco});
  const saga=p=>p.saga?.feitos.size||0;
  /* Escolhas de abertura pedagógicas. Todas as cartas já pertencem à lista original;
     o motor apenas as coloca no topo do deck no modo de treino local. */
  const aberturas={br:'sambista capoeirista ritmista acai',jp:'lavrador aspespada kamae dojo',es:'palmero guitarrista solea buleria',gr:'mensageiro hoplita ambrosia lanca',no:'pescador skald hidromel redemoinho',pt:'grumete cartografo fadista fado',pg:'trilobita nomade harmonia elementos',ie:'treino carro couro cathbad',cn:'rato coelho fogos roda',ru:'campones lobo vento samovar',oe:'vaqueiro pistoleiro cartaz duelo',pe:'lhama chasqui intihuatana quipu',th:'pad aprendiz guarda chute',dr:'morcego szgany sede lua',rm:'hastatus legionario pilum testudo',au:'cucaburra diabo vombate galeria',ma:'batedora caravana cha atalho',mn:'0 1 2 8',eg:'0 1 2 8',kr:'0 1 8 11',nl:'1 0 10 8',mx:'0 5 8 9',bs:'recruta bucaneiro canhoes rum',in:'0 1 2 8',ca:'0 1 3 8',vn:'0 1 2 14',ng:'0 1 2 10',id:'0 1 2 8'};
  function maoInicial(id){return (aberturas[id]||'').split(' ').filter(Boolean).map(k=>'a_'+id+'_'+k).filter(k=>AR_DECKS[id].cartas.some(([c])=>c===k));}
  const nacional={
    br:meta('Toque a batucada','Declare um ataque com pelo menos dois aliados. Unidades com Ginga recebem bônus ao atacar juntas.',(p,g,e)=>e.has('bando'), '#ar-fila-eu'),
    jp:meta('Complete uma evolução','Mantenha um Camponês ou outra base compatível no banco até a próxima rodada; jogue a evolução sobre ele. Não use jogar direto.',(p,g,e)=>e.has('evolucao'),mao),
    es:meta('Toque um Palo','Jogue uma Tática Palo (como Soleá ou Bulería). Cada Palo diferente vira uma Lei da Saga.',p=>saga(p)>0,mao),
    gr:meta('Cumpra um Trabalho','Consulte os Trabalhos no núcleo. Use Desafio, seus heróis e bloqueios vantajosos para concluir uma façanha.',p=>saga(p)>0),
    no:meta('Agite as águas','Use o Poder do Líder ou uma carta com Agitar. O Tentáculo cresce mesmo fora do campo.',p=>p.agitado>0,lider),
    pt:meta('Faça uma descoberta','Use uma carta ou o Poder que diga Descobrir; escolha uma das três cartas oferecidas para avançar a rota.',p=>saga(p)>0,lider),
    pg:meta('Viva uma Era','Use Precipitar a partir da rodada 3 para escolher um Evento; termine uma rodada sob um clima. Se tiver um Eco preparado, abra o núcleo e escolha o momento de usá-lo.',p=>p.erasN>0,lider),
    ie:meta('Equipe Gáe Bulg','Seu campeão já começa no banco. Jogue a lança da mão sobre Cú Chulainn e use reforços para protegê-lo.',(p,g,e)=>e.has('equipar'),mao),
    cn:meta('Ative uma Bênção do Zodíaco','Confira o animal do ano no núcleo; coloque uma unidade do signo atual em campo e toque nela para ativar sua Bênção.',(p,g,e)=>e.has('bencao'),'#ar-fila-eu'),
    ru:meta('Congele o inimigo','Aplique Gelo usando o Poder ou uma carta de inverno. O Palácio e Baba Yaga preparam poderes no núcleo para escolher o alvo. Cada Gelo reduz a Vida.',p=>p.frio>0,lider),
    oe:meta('Receba uma recompensa','Marque um inimigo como Procurado e derrote-o com dano ou combate. A recompensa concede Influência e uma carta.',(p,g,e)=>e.has('recompensa')||p.ouro>0),
    pe:meta('Acelere o Sol de Inti','Use o Poder ou uma carta que acelere o Sol; chegar a zero transforma seu deck no Panteão.',(p,g,e)=>e.has('solAcelerado'),lider),
    th:meta('Aprenda os Oito Membros','Busque Arun com Thai Pad. Faça-o sobreviver a um combate com outra unidade, usando curas e proteção.',p=>saga(p)>0),
    dr:meta('Colete sangue à noite','Use o Poder para antecipar a Noite se necessário. Ataque com Vampiros para ferir a Capital ou derrubar um bloqueador.',p=>p.sangue>0,lider),
    rm:meta('Conquiste uma província','Derrube um inimigo em combate com um Romano que sobreviva; a carta capturada entra na sua mão.',p=>AR.provincias(p)>0),
    au:meta('Registre uma espécie de Opala','Quando um guardião cair, ele deixa um Veio. Duas espécies desbloqueiam o Leito do Rio no núcleo. Escolha lapidar com Clarão ou Ler a Pedra, ou poupar Veios para reanimar.',p=>p.auEspecies?.length>0),
    ma:meta('Entregue uma caravana','Use Bússola de Prata e invoque a Caravana de Sal. Após uma ou mais etapas, use o Poder de Salma para descarregar.',p=>p.entregasAtlas>0,lider),
    mn:meta('Cavalgar em bando','Declare um ataque com seus cavaleiros. Cada participante avança a Saga; Galope pode dar Esmagar.',p=>p.cavaleiros>0,'#ar-fila-eu'),
    eg:meta('Resista até a Décima Aurora','Antes da rodada 10 suas unidades egípcias só defendem. Proteja a Capital até a Aurora; depois ataque ou lance a Barca Solar.',(p,g)=>g.rodada>=10&&p.capital>0),
    kr:meta('Prepare e ative uma Escritura','Abra Alfabeto Celestial, selecione a tinta F e use o Poder do Líder. Complete três símbolos (FFF ou outra receita). Abra o painel e clique em Ativar quando puder pagar.',(p,g,e)=>e.has('escrituraAtivada')),
    nl:meta('Altere a maré','No núcleo, escolha Subir e use o Poder do Líder ou uma carta de maré. O Moinho prepara uma alteração manual por rodada: suba ou baixe conforme os dois campos.',(p,g,e)=>g.mare>0),
    mx:meta('Contraia e quite uma dívida','Use carta com Crédito gastando mais Influência do que possui. Em seguida, consulte a Dívida Espiritual e quite 1 ou faça um ritual.',(p,g,e)=>p.quitados>0||e.has('quitouDivida')),
    bs:meta('Ganhe uma Moeda de Ouro','Use o Poder do Líder ou saqueie a Capital. Ouro é separado da Influência. Ao usar uma carta com bônus opcional, escolha gastar ou preservar moedas.',p=>p.moedas>0||p.saques>0,lider),
    in:meta('Realize uma consagração','A partir da rodada 3, abra o núcleo e faça uma Oferenda Tática com uma carta que tenha Consagração. Ela sai do jogo e dispara seu efeito.',(p,g,e)=>e.has('consagracao')),
    ca:meta('Conclua uma expedição','Jogue uma unidade; abra o Mapa das Expedições e envie-a à Floresta. Ela retorna na próxima rodada com +1/+1 permanente se houver vaga.',p=>p.viagens>0),
    vn:meta('Execute uma formação completa','Tenha Vanguarda, Flanco e Retaguarda no campo. Na sua rodada de ataque, selecione os três nessa ordem; use o líder para ajustar funções.',p=>p.formacoes>0,'#ar-fila-eu'),
    ng:meta('Vincule uma máscara ancestral','Jogue uma unidade, abra Altar das Máscaras e atribua Solar, Guardiã ou Mensageira. Escolha uma máscara adequada à função da unidade.',p=>Dominios.total(p)>0),
    id:meta('Domine uma ilha espiritual','Jogue uma unidade, abra Mapa das Ilhas e ocupe a Ilha do Comércio por 1 de Influência. Deixe o ocupante sobreviver até a rodada seguinte.',p=>p.efeitosDominio>0)
  };
  function metas(id){
    const luta=meta('Pratique o combate','Com o Estandarte, selecione seus atacantes e confirme. Na defesa, associe uma unidade aos atacantes inimigos e confirme o bloqueio.',(p,g,e)=>e.has('combate'),'#ar-ok, #ar-fila-eu');
    return [meta('Escolha sua mão inicial','A mão de estudo inclui cartas-chave da nação. Leia os custos e mantenha as cartas ou pratique a troca por menos cartas.',(p,g)=>g.rodada>0&&g.pendente?.tipo!=='troca',''),
      meta('Jogue sua primeira carta',id==='ie'?'Use um reforço ou equipe seu campeão.':'Escolha uma carta iluminada da mão. A Influência paga o custo; se nenhuma puder ser jogada, passe para avançar a rodada.',(p,g,e)=>e.has('carta'),mao),
      nacional[id], luta,
      meta('Avance a sua Saga','Abra seu núcleo para consultar os capítulos. Cumpra pelo menos um marco da Saga; seus bônus ajudam a vencer.',p=>saga(p)>0),
      ...(id==='au'?[meta('Escolha quando reanimar','Registre duas espécies para liberar o Leito do Rio, aguarde a próxima rodada e use Reanimar no Cofre dos Veios. Guarde um Veio e deixe uma vaga no banco.',(p,g,e)=>e.has('opalaManual'))]:[])];
  }
  const chave='arena.academia.v1';
  function carregar(){try{const v=JSON.parse(localStorage.getItem(chave)||'{}');return v&&typeof v==='object'?v:{};}catch{return {};}}
  function salvar(id){try{const v=carregar();v[id]=true;localStorage.setItem(chave,JSON.stringify(v));}catch{}}
  function iniciar(id){if(!nacional[id])throw Error('Lição nacional inexistente: '+id);return {id,feitas:new Set(),eventos:new Set(),minimizado:false,anteriorDivida:0,metas:metas(id),completo:false};}
  function observar(t,tipo,d,eu){
    if(!t||!d)return;
    const meu=d.p?.i===eu, unidade=d.u?.dono===eu;
    const e=t.eventos;
    if((tipo==='entrar'&&unidade&&d.daMao)||(meu&&['tatica','continua','segredoPosto','equipar'].includes(tipo))||(tipo==='evolucao'&&unidade))e.add('carta');
    if(meu&&tipo==='ataque'){e.add('combate');if(d.quantidade>=2)e.add('bando');}
    if(meu&&tipo==='defesa'&&d.n>0)e.add('combate');
    if(unidade&&tipo==='evolucao')e.add('evolucao');
    if(meu&&['equipar','bencao','recompensa','opalaManual'].includes(tipo))e.add(tipo);
    if(meu&&tipo==='sol'&&d.acelerou)e.add('solAcelerado');
    if(meu&&tipo==='tatica'&&d.c?.seq)e.add('escrituraAtivada');
    if(meu&&tipo==='oferta'&&d.c?.d.consagracao)e.add('consagracao');
  }
  function atualizar(t,p,g){
    if(!t||!p||!g||p.deckId!==t.id)return null;
    if(t.id==='mx'&&t.anteriorDivida>(p.divida||0))t.eventos.add('quitouDivida');
    t.anteriorDivida=p.divida||0;
    t.metas.forEach((m,i)=>{if(!t.feitas.has(i)&&m.ok(p,g,t.eventos))t.feitas.add(i);});
    const idx=t.metas.findIndex((_,i)=>!t.feitas.has(i));
    if(idx<0&&!t.completo){t.completo=true;salvar(t.id);}
    return {atual:idx<0?null:t.metas[idx],idx,total:t.metas.length,feitas:t.feitas.size,completo:t.completo};
  }
  /* Parceiro de prática: joga pelas regras normais, mas limita pressão e dá tempo
     para experimentar. Nunca acessa a mão oculta do aprendiz. */
  function treinar(t,p,g){
    if(!t||!AR.minhaVez(p)||!p.ia)return false;
    const rival=AR.oponente(p);
    if(g.fase==='bloqueio'){
      const mapa={},alvo=g.combate.pares.find(x=>!x.b&&p.campo.some(u=>AR.podeBloquear(u,x.a)));
      if(alvo){const u=p.campo.filter(u=>AR.podeBloquear(u,alvo.a)).sort((a,b)=>AR.atk(a)-AR.atk(b))[0];mapa[alvo.a.uid]=u;}
      return AR.bloquear(p,mapa);
    }
    if(g.fase!=='acao'||g.pilha.length)return AR.passar(p);
    if(t.rivalInvocou!==g.rodada&&p.campo.length<3){
      const carta=p.mao.filter(c=>c.d.tipo==='unidade'&&!c.d.evolui&&!c.d.alvo&&AR.podeJogar(p,c)).sort((a,b)=>AR.custo(p,a)-AR.custo(p,b))[0];
      if(carta&&AR.jogar(p,carta)){t.rivalInvocou=g.rodada;return true;}
    }
    if(g.rodada>=2&&rival.campo.length&&AR.podeAtacar(p)){
      const u=p.campo.filter(AR.podeSerAtacante).sort((a,b)=>AR.atk(a)-AR.atk(b))[0];
      if(u&&AR.atk(u)<rival.capital&&AR.atacar(p,[u]))return true;
    }
    return AR.passar(p);
  }
  return {iniciar,observar,atualizar,nacional,maoInicial,treinar,concluido:id=>carregar()[id]===true};
})();
