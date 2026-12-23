/* Poderes preparados: a fonte precisa sobreviver até a nova rodada.
 * Cada fonte tem uma oportunidade independente, que expira no fim da rodada.
 * As escolhas são públicas; o motor verifica a prioridade, o alvo e a fonte. */
(() => {
  function manual(id,texto,config){
    const d=AR_CARTAS[id];delete d.noInicio;delete d.ouvir;
    Object.assign(d,{texto,manual:config});
  }
  manual('a_br_curupira3','A cada nova rodada, prepare Pegadas da Mata: ative no núcleo para Atordoar um inimigo à sua escolha.',
    {nome:'Pegadas da Mata',alvo:{quem:'inimigo',filtro:u=>!u.atordoado},efeito:(p,u)=>AR.atordoar(u)});
  manual('a_ru_palacio','Contínua. A cada nova rodada, prepare 1 de Gelo para um inimigo à sua escolha no núcleo.',
    {nome:'Rajada do Palácio',alvo:{quem:'inimigo'},gelo:1,efeito:(p,u)=>AR.gelar(p,u,1)});
  manual('a_ru_baba2','Desperto. A cada nova rodada, prepare 2 de Gelo para um inimigo escolhido no núcleo.',
    {nome:'Feitiço da Cabana',alvo:{quem:'inimigo'},gelo:2,efeito:(p,u)=>AR.gelar(p,u,2)});
  manual('a_ru_baba3','A cada nova rodada, prepare uma nevasca: 2 de Gelo no inimigo escolhido e 1 nos demais. Ative no núcleo.',
    {nome:'Nevasca da Avó',alvo:{quem:'inimigo'},gelo:2,efeito:(p,u)=>{for(const x of AR.inimigos(p))AR.gelar(p,x,x===u?2:1);}});
  for(const id of ['a_pg_guardiao','a_pg_estacoes2','a_pg_estacoes3'])
    manual(id,'A cada nova rodada, prepare um Eco. Ative no núcleo sob o Clima atual.',
      {nome:'Eco preparado',eco:true,pode:()=>!!AR.clima(),efeito:p=>arEco(p)});
  manual('a_nl_8','A cada nova rodada, prepare o moinho. No núcleo, escolha subir ou baixar 1 de maré.',
    {nome:'Moinho de Kinderdijk',variantes:[
      {id:'subir',nome:'Subir 1',pode:()=>true,efeito:()=>Horizontes.mare(1)},
      {id:'baixar',nome:'Baixar 1',pode:()=>AR.estado().mare>0,efeito:()=>Horizontes.mare(-1)}
    ]});
  // As relíquias de suporte também armazenam efeitos nos decks em que a
  // janela, alvo ou estado nacional altera o resultado. Renda, cura fixa,
  // crescimento permanente obrigatório e penalidades continuam automáticos.
  const suporte=(id,txt,config)=>manual('a_'+id+'_sup_18','A cada nova rodada, prepare um poder gratuito no núcleo: '+txt,config);
  const aliado={quem:'aliado'},inimigo={quem:'inimigo'};
  suporte('br','Dê +1/+0 aos aliados nesta rodada.',{nome:'Ritmo da roda',ataque:true,efeito:p=>AR.aliados(p).forEach(u=>AR.buff(u,1,0))});
  suporte('es','Dê Golpe Rápido a um aliado nesta rodada.',{nome:'Ritmo de batalha',ataque:true,alvo:aliado,efeito:(p,u)=>AR.darKw(u,'rapido')});
  suporte('gr','Dê Desafio a um aliado nesta rodada.',{nome:'Desafio heroico',ataque:true,alvo:aliado,efeito:(p,u)=>AR.darKw(u,'desafio')});
  suporte('cn','Avance um ano do Zodíaco.',{nome:'Girar a roda',tipo:'zodiaco',efeito:p=>AR.avancarAno(p)});
  suporte('ru','Aplique 1 de Gelo ao inimigo escolhido.',{nome:'Gelo da relíquia',alvo:inimigo,gelo:1,efeito:(p,u)=>AR.gelar(p,u,1)});
  suporte('oe','Marque um inimigo como Procurado.',{nome:'Emitir recompensa',alvo:{quem:'inimigo',filtro:u=>!AR.temKw(u,'procurado')},tipo:'procurado',efeito:(p,u)=>AR.darKw(u,'procurado',false)});
  suporte('pe','Acelere o Sol em 1.',{nome:'Acelerar o Sol',tipo:'sol',efeito:p=>AR.acelerarSol(p,1)});
  suporte('th','Dê +2/+1 ao aliado escolhido nesta rodada.',{nome:'Preparar a luta',ataque:true,alvo:aliado,efeito:(p,u)=>AR.buff(u,2,1)});
  suporte('dr','À Noite, ganhe 1 Sangue; de Dia, cure 1 da Capital.',{nome:'Rito do ciclo',tipo:'sangue',efeito:p=>AR.noite()?AR.ganharSangue(p,1):AR.curarCapital(p,1)});
  suporte('rm','Dê Desafio a um aliado nesta rodada.',{nome:'Ordem da legião',ataque:true,alvo:aliado,efeito:(p,u)=>AR.darKw(u,'desafio')});
  suporte('ma','Avance todas as caravanas aliadas.',{nome:'Apressar a caravana',tipo:'caravana',pode:p=>maComboios(p).some(u=>u.etapas<3),efeito:p=>maComboios(p).forEach(maAvancar)});
  suporte('mn','Dê +2/+0 ao aliado escolhido nesta rodada.',{nome:'Impulso da horda',ataque:true,alvo:aliado,efeito:(p,u)=>AR.buff(u,2,0)});
  suporte('kr','Adicione um símbolo Fogo (F) quando não houver uma receita completa reservada.',{nome:'Traçar Fogo',tipo:'escritura',pode:p=>!Horizontes.receitaPronta(p),efeito:p=>Horizontes.escrita(p,'F')});
  suporte('nl','Escolha subir ou baixar 1 de maré.',AR_CARTAS.a_nl_8.manual);
  suporte('ca','Adiante uma viagem em uma rodada.',{nome:'Apressar expedição',tipo:'viagem',pode:p=>p.expedicoes?.length>0,efeito:p=>NovasRotas.adiantar(p)});
  suporte('vn','Dê +1/+0 a todos os aliados nesta rodada.',{nome:'Ordem de avanço',ataque:true,efeito:p=>AR.aliados(p).forEach(u=>AR.buff(u,1,0))});
  for(const id of ['ng','id'])
    suporte(id,'Dê +1/+1 nesta rodada ao portador/ocupante selecionado.',{nome:'Fortalecer vínculo',tipo:'vinculo',pode:p=>Object.keys(Dominios.slots(p)).some(k=>Dominios.ocupante(p,k)),efeito:p=>Dominios.fortalecer(p)});
  const regras=AR_DECKS.bs.regras;
  const i=regras.findIndex(t=>t.includes('automaticamente'));
  if(i>=0)regras[i]='Moedas são separadas da Influência. Antes de jogar uma carta com gasto opcional, escolha quanto ouro gastar; o bônus só consome ouro se resolver.';
  const t='Poderes preparados no núcleo: use uma vez por fonte na sua vez, com Pilha vazia. É grátis, não passa a prioridade e expira no fim da rodada.';
  for(const id of ['br','es','gr','cn','ru','oe','pe','pg','th','dr','rm','ma','mn','kr','nl','ca','vn','ng','id'])AR_DECKS[id].regras.push(t);
  AR_DECKS.au.regras.push('Ao jogar Clarão de Opala ou usar Ler a Pedra, escolha se deseja lapidar 1 Veio ou preservar o guardião.');
})();
