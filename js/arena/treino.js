// Execução isolada da mesa. Um par repete a mesma partida com as políticas invertidas.
const Treino = (() => {
  const ids = Object.keys(AR_DECKS), pares = [];
  ids.forEach((a,i) => ids.slice(i+1).forEach(b => pares.push([a,b])));
  const tamanho = pares.length * 10, total = tamanho * 10;
  const mutacoes = [
    {abertura:3}, {defesa:3,troca:3}, {ataque:.45,vida:-.2},
    {pressao:9}, {chave:1.6}, {defesa:9,troca:-2}, {ataque:-.15,vida:.5}, {abertura:2,pressao:5}
  ];
  function iniciar(ciclo=1, base=AR_IA.base) {
    return {ciclo,ids,base,melhor:base,versao:0,geracoes:[],jogos:0,rodadas:0,total,
      confrontos:{},cartas:{},combos:{},inicio:Date.now(),validacao:{v:0,d:0,ganhos:0,perdas:0}};
  }
  function duelo(a,b,s,esq,dir,listas=null) {
    AR_IA.configurarTreino(esq,dir);
    const g = AR.iniciar(a,b,{ia:[true,true],nomes:['A','B'],semente:s,listas});
    let passos=0;
    while(g.vencedor===null && ++passos<=2500){
      if(g.pendente) throw Error('Escolha de CPU pendente: '+g.pendente.tipo);
      const p=g.jog[g.vez];
      if(!AR_IA.instinto(p) && g.vencedor===null) AR.passar(p);
    }
    if(g.vencedor!==0 && g.vencedor!==1) throw Error('Duelo sem resultado: '+a+' × '+b+' / '+s);
    return {w:g.vencedor,r:g.rodada};
  }
  function registrar(e,chave,d) {
    const x=e.confrontos[chave] ||= [0,0];
    x[d.w]++; e.rodadas+=d.r; e.jogos++;
    d.jogadas.forEach((lista,i)=>{
      for(const id of new Set(lista)){
        const c=e.cartas[id] ||= [0,0]; c[0]++; if(d.w===i)c[1]++;
      }
      const vistos=new Set();
      for(let k=1;k<lista.length;k++){
        const chave=lista[k-1]+'>'+lista[k];
        if(vistos.has(chave))continue;
        vistos.add(chave);
        const c=e.combos[chave] ||= [0,0]; c[0]++; if(d.w===i)c[1]++;
      }
    });
  }
  function passo(e) {
    if(e.jogos>=total)return;
    const n=Math.floor(e.jogos/tamanho), teste=n>=8;
    const [a,b]=pares[(e.jogos/2)%pares.length];
    const g=e.geracoes[n] ||= {v:0,d:0,ganhos:0,perdas:0,
      candidata:teste?e.melhor:{...e.melhor,...mutacoes[n]},referencia:teste?e.base:e.melhor};
    const seed=(Math.imul(e.ciclo,1000003)+e.jogos/2)>>>0;
    const jogos=[];
    const estilo=AR_EDITOR.estilos[Math.floor(e.jogos/(pares.length*2))%3];
    const listas=e.jogos%8===0?null:[AR_EDITOR.construir(a,estilo),AR_EDITOR.construir(b,estilo)];
    const jogar=AR.jogar;
    let lista;
    AR.jogar=(p,c,...args)=>{
      const ok=jogar(p,c,...args);
      if(ok)lista[p.i].push(c.id);
      return ok;
    };
    try {
      for(const lado of [0,1]){
        lista=[[],[]];
        const d=duelo(a,b,seed,lado?g.referencia:g.candidata,lado?g.candidata:g.referencia,listas);
        d.jogadas=lista;
        jogos.push(d);
      }
    } finally { AR.jogar=jogar; AR_IA.configurarTreino(); }
    const v=Number(jogos[0].w===0)+Number(jogos[1].w===1);
    for(const placar of teste?[g,e.validacao]:[g]){
      placar.v+=v; placar.d+=2-v;
      if(v===2)placar.ganhos++;
      if(v===0)placar.perdas++;
    }
    jogos.forEach(d=>registrar(e,a+'-'+b,d));
    if(e.jogos%tamanho===0 && !teste){
      g.aceita=g.ganhos>g.perdas;
      if(g.aceita){e.melhor=g.candidata;e.versao=n+1;}
    }
    if(e.jogos===total){
      const {ganhos,perdas}=e.validacao;
      // Margem conservadora de dois desvios nos pares que mudaram de vencedor.
      e.aprovada=ganhos-perdas>2*Math.sqrt(ganhos+perdas);
      e.ativa=e.aprovada?e.melhor:e.base;
      e.fim=Date.now();
    }
  }
  return {iniciar,passo,total,tamanho,ids,pares,duelo};
})();
