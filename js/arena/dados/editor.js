/* Coleção Arena: listas são separadas da identidade nacional, nunca substituem AR_DECKS. */
const AR_EDITOR = (() => {
  const A=AR_AJUSTES, chave='lendas-arena-decks-v1', estilos=['ofensivo','equilibrado','controle'];
  const raridade=d=>d.raridade||((d.kw||[]).includes('lenda')||d.lendaria?'lendaria':'comum');
  const lenda=d=>raridade(d)==='lendaria';
  const limite=d=>lenda(d)?1:raridade(d)==='epica'?2:3;
  function disponivel(id,d){
    const D=AR_DECKS[id];
    if(!D||!d||d.nacao!==D.nacao||d.ficha||d.climax||d.desperto||d.assinatura||d.doLider||d.deus||d.fusao||d.campeao||d.id===AR_LIDERES[D.lider].carta||D.inicial?.includes(d.id)&&!D.cartas.some(x=>x[0]===d.id))return false;
    if(D.soCampeao&&d.tipo==='unidade')return false;
    return d.suporte||D.cartas.some(x=>x[0]===d.id);
  }
  const colecao=id=>Object.values(AR_CARTAS).filter(d=>disponivel(id,d));
  function validar(id,lista){
    if(!AR_DECKS[id]||!Array.isArray(lista)||lista.length>40)return {ok:false,erros:['Lista ou nação inválida.'],total:0};
    let total=0,ls=0,hs=0;const erros=[],vistos=new Set();
    for(const linha of lista){
      if(!Array.isArray(linha)||linha.length!==2||typeof linha[0]!=='string'||!Number.isSafeInteger(linha[1])||linha[1]<1||linha[1]>3){erros.push('Entrada inválida.');continue;}
      const [cid,n]=linha,d=AR_CARTAS[cid]; total+=n;
      if(vistos.has(cid)){erros.push('Carta repetida na lista: '+cid);continue;}vistos.add(cid);
      if(!disponivel(id,d)){erros.push('Carta não permitida: '+cid);continue;}
      if(n>limite(d))erros.push(d.nome+' excede o limite de cópias.');
      if(lenda(d))ls+=n;
      if(d.heroi)hs+=n;
    }
    if(total!==A.tamanhoDeck)erros.push('O deck deve ter exatamente '+A.tamanhoDeck+' cartas.');
    if(ls>A.maxLendas)erros.push('Máximo de '+A.maxLendas+' lendárias.');
    if(hs>A.maxHerois)erros.push('Máximo de '+A.maxHerois+' Heróis.');
    return{ok:!erros.length,total,erros};
  }
  function construir(id,estilo='equilibrado'){
    const D=AR_DECKS[id];if(!D)return [];
    const col=colecao(id), original=new Map(D.cartas), lista=new Map();
    const target=D.soCampeao?0:estilo==='ofensivo'?28:estilo==='controle'?18:24;
    const score=d=>{
      const uni=d.tipo==='unidade', atk=d.atk||0,vida=d.vida||0,c=d.custo;
      const n=(original.has(d.id)?1.2:0)+(d.suporte?.9:0)+(D.estrategia?.chave?.includes(d.id)?3:0);
      return n+(uni?(estilo==='ofensivo'?atk*1.3+vida*.35-c*1.6:estilo==='controle'?vida*1.2+atk*.35-c*.8:(atk+vida)*.7-c): (d.tipo==='tatica'?2:0)+(d.velocidade==='rapida'?1:0)-(estilo==='ofensivo'?c*.85:c*.4))+((d.kw||[]).length*.9)+(d.grito||d.efeito?1:0);
    };
    const ordenado=col.slice().sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));
    let total=0,lendas=0,herois=0,unis=0,reliquias=0;
    function add(d){
      if(total>=40||(lista.get(d.id)||0)>=limite(d)||(lenda(d)&&lendas>=A.maxLendas)||(d.heroi&&herois>=A.maxHerois))return false;
      lista.set(d.id,(lista.get(d.id)||0)+1);total++;if(lenda(d))lendas++;if(d.heroi)herois++;if(d.tipo==='unidade')unis++;if(['segredo','continua','equipamento'].includes(d.tipo))reliquias++;return true;
    }
    // Preserve componentes essenciais e uma base barata para a curva.
    for(const cid of D.estrategia?.chave||[]){const d=AR_CARTAS[cid];if(disponivel(id,d))add(d);}
    for(const [cid,n] of D.cartas){const d=AR_CARTAS[cid];if(disponivel(id,d)&&!lista.has(cid)&&d.custo<=3&&(d.tipo==='unidade'||D.soCampeao)) add(d);}
    for(let rodada=0;rodada<3;rodada++)for(const d of ordenado){
      if(d.tipo==='unidade'&&unis>=target)continue;
      if(d.tipo!=='unidade'&&total-unis>=40-target)continue;
      if(['segredo','continua','equipamento'].includes(d.tipo)&&reliquias>=7)continue;
      add(d);
    }
    for(let rodada=0;rodada<3&&total<40;rodada++)for(const d of ordenado)add(d);
    const resultado=[...lista];return validar(id,resultado).ok?resultado:[];
  }
  function carregar(){try{const a=JSON.parse(localStorage.getItem(chave)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.nome==='string'&&typeof x.uid==='string'&&validar(x.nacao,x.cartas).ok):[];}catch{return [];}}
  function salvar(d){const v=validar(d.nacao,d.cartas);if(!v.ok)throw Error(v.erros.join(' '));const a=carregar().filter(x=>x.uid!==d.uid);if(a.filter(x=>x.nacao===d.nacao).length>=10)throw Error('Limite de 10 decks por nação.');a.push(d);localStorage.setItem(chave,JSON.stringify(a));}
  function excluir(uid){localStorage.setItem(chave,JSON.stringify(carregar().filter(x=>x.uid!==uid)));}
  const exportar=d=>JSON.stringify({versao:1,nacao:d.nacao,nome:d.nome,cartas:d.cartas});
  function importar(s){if(s.length>20000)throw Error('Código muito longo.');const d=JSON.parse(s);if(d.versao!==1||typeof d.nome!=='string'||!validar(d.nacao,d.cartas).ok)throw Error('Código de deck inválido.');return{nacao:d.nacao,nome:d.nome.slice(0,60),cartas:d.cartas};}
  return{colecao,raridade,limite,validar,construir,estilos,carregar,salvar,excluir,exportar,importar};
})();
