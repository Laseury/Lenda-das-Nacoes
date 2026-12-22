// Somente ações públicas. A mão, o deck e a identidade de segredos armados ficam fora do histórico.
globalThis.AR_MEMORIA = (() => {
  const chave = 'arena.duelos.v1';
  const campos = ['ataques','atacantes','possiveis','bloqueios','ameacas','unidades','taticas','rapidas','segredos','reforcos','evolucoes'];
  const vazio = () => Object.fromEntries(campos.map(k => [k,0]));
  let lista = [], atual = null, local = true;
  try {
    const salvos = JSON.parse(localStorage.getItem(chave) || '[]');
    if (Array.isArray(salvos)) lista = salvos.filter(s => s && AR_DECKS[s.deck] &&
      campos.every(k => Number.isFinite(s[k]) && s[k]>=0) && Array.isArray(s.jogadas) &&
      s.jogadas.every(id => typeof id==='string' && Object.hasOwn(AR_CARTAS,id))).slice(-30);
  } catch { local = false; }
  function iniciar(deck, opcoes, eu) {
    atual = !opcoes.online && !opcoes.tutorial && opcoes.ia?.[eu] === false && opcoes.ia[1-eu] === true
      ? {...vazio(),eu,deck,jogadas:[],rodada:1} : null;
  }
  function salvar() {
    try {
      if(lista.length) localStorage.setItem(chave,JSON.stringify(lista));
      else localStorage.removeItem(chave);
      local=true;
    } catch { local=false; }
  }
  function observar(tipo,d) {
    const a=atual;
    if(!a)return;
    const minha=d.p?.i===a.eu;
    let id;
    switch(tipo) {
      case 'fim':
        atual=null;
        if(d.vencedor<0 || /abandonou o duelo/i.test(d.motivo))return;
        a.venceu=d.vencedor===a.eu;
        lista=[...lista,a].slice(-30);
        salvar();
        return;
      case 'rodada': a.rodada=d.n; return;
      case 'ataque':
        if(minha){
          a.ataques++;
          a.atacantes+=d.quantidade;
          a.possiveis+=d.disponiveis;
        }
        return;
      case 'defesa':
        if(minha){a.bloqueios+=d.n; a.ameacas+=d.opcoes;}
        return;
      case 'segredoPosto': if(minha)a.segredos++; return;
      case 'entrar':
        if(!d.daMao || d.u.dono!==a.eu)return;
        a.unidades++; id=d.u.d.id; break;
      case 'evolucao':
        if(d.u.dono!==a.eu)return;
        a.evolucoes++; id=d.u.d.id; break;
      case 'tatica':
        if(!minha)return;
        a.taticas++;
        if(d.c.d.velocidade==='rapida')a.rapidas++;
        if(d.alvo?.dono===a.eu)a.reforcos++;
        id=d.c.id; break;
      case 'continua': case 'equipar':
        if(minha)id=d.c.id;
        break;
    }
    if(id && Object.hasOwn(AR_CARTAS,id) && a.jogadas.length<160)a.jogadas.push(id);
  }
  const limitar=n=>Math.min(1,Math.max(0,n));
  function analisar(deck,agora) {
    const t=vazio(), proxima=new Map();
    const ultima=agora?.jogadas.at(-1);
    let soma=0;
    function incluir(s,peso){
      for(const k of campos)t[k]+=s[k]*peso;
      if(!ultima || s.deck!==deck)return;
      for(let i=1;i<s.jogadas.length;i++)if(s.jogadas[i-1]===ultima){
        const id=s.jogadas[i], n=peso*(s.venceu?1.25:1);
        proxima.set(id,(proxima.get(id)||0)+n);
        soma+=n;
      }
    }
    lista.slice().reverse().forEach((s,i)=>incluir(s,Math.pow(.88,i)*(s.deck===deck?1:.22)));
    if(agora)incluir(agora,3);
    const n=t.unidades+t.taticas+t.evolucoes+t.segredos;
    const perfil={
      agressao:limitar((t.atacantes-.45*t.possiveis)/(.55*t.possiveis+2)),
      defesa:limitar(t.bloqueios/(t.ameacas+2)),
      controle:limitar((t.taticas-t.reforcos+.5*t.rapidas)/(n*.6+3)),
      truques:limitar((t.segredos+t.rapidas)/(n*.35+3)),
      foco:limitar((t.reforcos+t.evolucoes)/(n*.35+2))
    };
    const [id,peso]=[...proxima].sort((a,b)=>b[1]-a[1])[0]||[];
    if(peso>=1.5 && peso/soma>=.4)perfil.proxima=id;
    return perfil;
  }
  function resumo(deck){
    const m=analisar(deck,null);
    const nomes={agressao:'Ataques em grupo',defesa:'Bloqueios',controle:'Controle por táticas',truques:'Respostas rápidas e segredos',foco:'Reforços e evoluções'};
    const sinais=Object.keys(nomes).sort((a,b)=>m[b]-m[a]).filter(k=>m[k]>.25).slice(0,2);
    return {total:lista.length,mesmo:lista.filter(s=>s.deck===deck).length,local,
      estilo:sinais.map(k=>nomes[k]).join(' · ') || 'Ainda sem tendência definida'};
  }
  return {iniciar,observar,resumo,
    ler:i=>atual && i!==atual.eu ? analisar(atual.deck,atual) : null,
    apagar(){lista=[]; atual=null; salvar();}
  };
})();
