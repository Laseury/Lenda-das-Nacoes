(() => {
  const el=id=>document.getElementById(id);
  const chave='arena.centro.v1', numero=n=>n.toLocaleString('pt-BR');
  const pct=(v,n)=>n?(100*v/n).toFixed(1).replace('.',',')+'%':'—';
  const nome=id=>AR_DECKS[id].pais.nome;
  const carta=id=>AR_CARTAS[id]?.nome || id;
  const nomes={defesa:'Defesa',troca:'Trocas',pressao:'Pressão',ataque:'Ataque',vida:'Vida',chave:'Cartas-chave',abertura:'Abertura'};
  let e=globalThis.AR_PROGRESSO?.ids?.join()===Treino.ids.join()?globalThis.AR_PROGRESSO:Treino.iniciar((globalThis.AR_PROGRESSO?.ciclo||0)+1,globalThis.AR_PROGRESSO?.ativa||AR_IA.base), rodando=false, relogio, anterior=0;
  try {
    const salvo=JSON.parse(localStorage.getItem(chave));
    if(salvo && salvo.ids.join()===Treino.ids.join() && (salvo.ciclo>e.ciclo || salvo.ciclo===e.ciclo && salvo.jogos>=e.jogos))e=salvo;
  } catch { el('aviso').textContent='Armazenamento indisponível. Exporte os resultados antes de sair.'; }
  const ids=Treino.ids.slice().sort((a,b)=>nome(a).localeCompare(nome(b),'pt-BR'));
  el('pais').replaceChildren(...ids.map(id=>new Option(nome(id),id)));
  function tabela(id,titulos,linhas){
    const t=document.createElement('table');
    for(const linha of [titulos,...linhas]){
      const tr=t.insertRow();
      for(const valor of linha){
        const td=document.createElement(linha===titulos?'th':'td');
        td.textContent=valor;
        if(valor==='Avançou'||valor==='Mantida')td.className=valor==='Avançou'?'sim':'nao';
        tr.appendChild(td);
      }
    }
    el(id).replaceChildren(t);
  }
  function estatisticas(){
    const placar=Object.fromEntries(ids.map(id=>[id,[0,0]])), rivais=[];
    const linha=(id,v,d)=>[nome(id),numero(v+d),numero(v),pct(v,v+d)];
    for(const [par,[v,d]] of Object.entries(e.confrontos)){
      const [a,b]=par.split('-');
      placar[a][0]+=v;placar[a][1]+=d;placar[b][0]+=d;placar[b][1]+=v;
      if(a===el('pais').value)rivais.push(linha(b,v,d));
      if(b===el('pais').value)rivais.push(linha(a,d,v));
    }
    const taxa=([v,d])=>v/(v+d||1);
    const cab=['Nação','Jogos','Vitórias','Taxa'];
    tabela('decks',cab,ids.slice().sort((a,b)=>taxa(placar[b])-taxa(placar[a])).map(id=>linha(id,...placar[id])));
    tabela('duelos',cab,rivais);
    const ordem=el('ordem').value;
    const usados=Object.entries(e.cartas);
    if(ordem==='rara'){
      const todas=new Set(ids.flatMap(id=>AR_EDITOR.colecao(id).map(d=>d.id)));
      for(const c of todas)if(!e.cartas[c])usados.push([c,[0,0]]);
    }
    const ranking=(dados,modo)=>dados.filter(([,x])=>modo!=='vitoria'||x[0]>=30)
      .sort(([,a],[,b])=>modo==='vitoria'?b[1]/b[0]-a[1]/a[0]:(modo==='rara'?-1:1)*(b[0]-a[0]))
      .slice(0,10).map(([id,[n,v]])=>[id.split('>').map(carta).join(' → '),numero(n),pct(v,n)]);
    tabela('cartas',['Carta','Partidas','Vitórias'],ranking(usados,ordem));
    tabela('combos',['Sequência','Partidas','Vitórias'],ranking(Object.entries(e.combos),'vitoria'));
  }
  function mostrar(){
    const v=e.validacao;
    el('fase').textContent=e.ids.length+' nações · Ciclo '+e.ciclo+' · '+(e.fim?'Concluído':rodando?'Em andamento':'Pausado');
    el('quantidade').textContent=numero(e.jogos)+' / '+numero(e.total);
    el('porcentagem').textContent=pct(e.jogos,e.total);
    el('media').textContent=e.jogos?(e.rodadas/e.jogos).toFixed(1).replace('.',','):'—';
    el('taxa').textContent=pct(v.v,v.v+v.d);
    el('barra').max=e.total;el('barra').value=e.jogos;
    el('resultado').textContent=e.fim?
      (e.aprovada?'A Arena adotou a geração '+e.versao+'. ':'A Arena manteve a versão inicial. ')+numero(v.v)+' vitórias e '+numero(v.d)+' derrotas na validação.':
      (v.v+v.d?'Validação contra a versão inicial.':'Treino com alternância de lados. Cada confronto terá 100 partidas.');
    el('iniciar').textContent=e.fim?'Iniciar novo ciclo':e.jogos?'Continuar':'Iniciar';
    el('iniciar').disabled=rodando; el('pausar').disabled=!rodando;
    tabela('historico',['Etapa','Parâmetros testados','Vitórias','Derrotas','Taxa','Resultado'],e.geracoes.map((g,i)=>{
      const dif=Object.keys(nomes).filter(k=>g.candidata[k]!==g.referencia[k]).map(k=>nomes[k]+' '+g.candidata[k]).join(', ');
      return [i<8?'Geração '+(i+1):'Validação '+(i-7),i<8?dif||'Sem mudança':'Geração '+e.versao+' × inicial',numero(g.v),numero(g.d),pct(g.v,g.v+g.d),
        g.v+g.d<e.total/10?'Em curso':i>=8?'Concluída':g.aceita?'Avançou':'Mantida'];
    }));
    tabela('pesos',['Parâmetro','Inicial','Candidata','Em uso'],Object.keys(nomes).map(k=>[nomes[k],e.base[k],e.melhor[k],(e.ativa||e.base)[k]]));
    estatisticas();
  }
  function salvar(){
    try{
      localStorage.setItem(chave,JSON.stringify(e));
      if(e.aprovada)localStorage.setItem('arena.ia.aprovada.v1',JSON.stringify(e.ativa));
      el('aviso').textContent='Salvo neste navegador às '+new Date().toLocaleTimeString('pt-BR')+'.';
    }catch {el('aviso').textContent='Não foi possível salvar localmente. Exporte os resultados.';}
  }
  function lote(){
    if(!rodando)return;
    try{
      const t=performance.now();
      do Treino.passo(e);while(!e.fim && performance.now()-t<25);
      if(e.fim)rodando=false;
      if(e.fim || t-anterior>2500){anterior=t;salvar();mostrar();}
      if(rodando)relogio=setTimeout(lote,8);
    }catch(err){rodando=false;mostrar();el('aviso').textContent=err.message;}
  }
  el('iniciar').onclick=()=>{
    if(rodando)return;
    if(e.fim){
      const historico=[...(e.ciclos||[]),{ciclo:e.ciclo,jogos:e.jogos,ativa:e.ativa,validacao:e.validacao,geracoes:e.geracoes}];
      e=Treino.iniciar(e.ciclo+1,e.ativa);e.ciclos=historico;
    }
    rodando=true;mostrar();lote();
  };
  el('pausar').onclick=()=>{rodando=false;clearTimeout(relogio);salvar();mostrar();};
  el('salvar').onclick=salvar;
  el('exportar').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(e)],{type:'application/json'}));
    a.download='treino-ciclo-'+e.ciclo+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  el('pais').onchange=el('ordem').onchange=estatisticas;
  window.addEventListener('pagehide',()=>{if(rodando)salvar();});
  mostrar();
})();
