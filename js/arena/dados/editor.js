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
    const col=colecao(id),original=new Map(D.cartas),lista=new Map();
    const essenciais=new Set(D.estrategia?.chave||[]);
    if(id==='ie')for(const x of ['carro','treino','furia','sono','cathbad','geis','corvo','nevoa','dubhan','fogueira','vau'])essenciais.add('a_ie_'+x);
    if(id==='jp')for(const d of col)if(d.evolui||col.some(e=>e.evolui?.includes(d.id)))essenciais.add(d.id);
    // Não trocar o motor do deck por cartas genéricas só porque seus
    // atributos impressos são melhores. As variantes mantêm o núcleo.
    const preservar={
      es:['buleria','fiesta','alegrias','taconeo','contratempo','bailaor'],
      gr:['mensageiro','ambrosia','oraculo','hoplita'],
      ru:['campones','cossaco','lobo','snegurochka','matri','domovoi'],
      rm:['hastatus','centuriao','senador','pilum','testudo','saque'],
      nl:[0,3,4,5,8,9,10,13],mx:[0,1,2,3,5,8,9,10,11,12,13],
      ma:['caravana','camelo','balanca','vento','atalho','cha','tapete'],
      oe:['cacador','ajudante','pistoleiro','cartaz','saque','saloon'],
      id:[0,1,2,4,5,8,9,10,11],
      mn:[0,2,4,8,9,10,11,12],cn:['rato','tigre']
    };
    for(const c of preservar[id]||[])essenciais.add('a_'+id+'_'+c);
    const score=d=>{
      const u=d.tipo==='unidade',a=d.atk||0,v=d.vida||0,c=d.custo,t=(d.texto||'').toLowerCase();
      const ataques=(/ataque|dano|esmagar|desafio|golpe rápido/.test(t)?2:0)+(d.kw||[]).filter(k=>['rapido','esmagar','elusivo','desafio','saquear','abordagem'].includes(k)).length;
      const defesa=(/cure|barreira|atordoe|robusto|vida/.test(t)?2:0)+(d.kw||[]).filter(k=>['vigia','robusto','barreira','regenera'].includes(k)).length;
      return (u?(estilo==='ofensivo'?a*1.3+v*.35-c*1.4:estilo==='controle'?v*1.2+a*.35-c*.8:(a+v)*.7-c): (d.tipo==='tatica'?2:0)+(d.velocidade==='rapida'?1:0)-c*.55)
        +(estilo==='ofensivo'?ataques*1.5:estilo==='controle'?defesa*1.5:(ataques+defesa)*.75)+(d.grito||d.efeito?1:0);
    };
    const ord=col.slice().sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));
    const qtd=()=>[...lista.values()].reduce((a,b)=>a+b,0);
    const cont=(f)=>[...lista].reduce((n,[cid,k])=>n+(f(AR_CARTAS[cid])?k:0),0);
    const add=d=>{
      if(!d||qtd()>=40||(lista.get(d.id)||0)>=limite(d)||(lenda(d)&&cont(lenda)>=A.maxLendas)||(d.heroi&&cont(x=>x.heroi)>=A.maxHerois))return false;
      lista.set(d.id,(lista.get(d.id)||0)+1);return true;
    };
    // Partir da lista nacional preserva sinergias testadas. Normalizar apenas as
    // cartas vedadas e limites de raridade/heróis antes de propor substituições.
    for(const [cid,n] of D.cartas){const d=AR_CARTAS[cid];if(disponivel(id,d))for(let i=0;i<n;i++)add(d);}
    const suportes=ord.filter(d=>d.suporte);
    let adicionadas=0;
    for(let i=0;i<3&&qtd()<40;i++)for(const d of [...suportes,...ord])if(add(d)&&d.suporte)adicionadas++;
    const delicado=['es','gr','ru','rm','nl','mx','ma','mn'].includes(id);
    const maxTrocas=id==='jp'?3:id==='mx'&&estilo==='controle'?3:id==='mn'&&estilo==='controle'?3:
      id==='ru'&&estilo==='equilibrado'?3:id==='nl'?4:id==='oe'&&estilo==='controle'?4:
      ['kr','pt','id'].includes(id)&&estilo==='ofensivo'?5:delicado?(estilo==='equilibrado'?4:5):id==='ie'?5:estilo==='equilibrado'?6:8;
    // Trocas controladas, com preservação de todas as cartas-chave e da curva.
    // As três estratégias escolhem suportes distintos e mantêm ao menos uma
    // cópia das demais cartas do deck original.
    while(adicionadas<maxTrocas){
      let melhor=null;
      for(const d of suportes){
        if((lista.get(d.id)||0)>=limite(d))continue;
        if(id==='jp'&&d.evolui&&!d.evolui.some(c=>lista.has(c)))continue;
        for(const [cid,n] of lista){
          const antiga=AR_CARTAS[cid];
          if(!original.has(cid)||antiga.heroi||essenciais.has(cid)&&n<=Math.min(2,original.get(cid))||n<=1)continue;
          if(lenda(d)&&!lenda(antiga)&&cont(lenda)>=A.maxLendas)continue;
          if(antiga.tipo!==d.tipo)continue;
          const afinidade=id==='nl'?(d.aquatico?2.5:0):id==='mx'&&/dívida|quite|sacrif/i.test(d.texto||'')?2:0;
          const nota=score(d)-score(antiga)-Math.abs(d.custo-antiga.custo)*1.4-(lista.get(d.id)||0)*1.8+afinidade;
          if(!melhor||nota>melhor.nota)melhor={d,cid,n,nota};
        }
      }
      if(!melhor)break;
      lista.set(melhor.cid,melhor.n-1);
      if(!add(melhor.d)){lista.set(melhor.cid,melhor.n);break;}
      adicionadas++;
    }
    const resultado=[...lista];return validar(id,resultado).ok?resultado:[];
  }
  function carregar(){try{const a=JSON.parse(localStorage.getItem(chave)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.nome==='string'&&typeof x.uid==='string'&&validar(x.nacao,x.cartas).ok):[];}catch{return [];}}
  function salvar(d){const v=validar(d.nacao,d.cartas);if(!v.ok)throw Error(v.erros.join(' '));const a=carregar().filter(x=>x.uid!==d.uid);if(a.filter(x=>x.nacao===d.nacao).length>=10)throw Error('Limite de 10 decks por nação.');a.push(d);localStorage.setItem(chave,JSON.stringify(a));}
  function excluir(uid){localStorage.setItem(chave,JSON.stringify(carregar().filter(x=>x.uid!==uid)));}
  const exportar=d=>JSON.stringify({versao:1,nacao:d.nacao,nome:d.nome,cartas:d.cartas});
  function importar(s){if(s.length>20000)throw Error('Código muito longo.');const d=JSON.parse(s);if(d.versao!==1||typeof d.nome!=='string'||!validar(d.nacao,d.cartas).ok)throw Error('Código de deck inválido.');return{nacao:d.nacao,nome:d.nome.slice(0,60),cartas:d.cartas};}
  function escolherIA(id){const preferido=globalThis.AR_PERFIS_DECKS?.[id]?.preferido;return construir(id,estilos.includes(preferido)&&Math.random()<.7?preferido:estilos[Math.floor(Math.random()*estilos.length)]);}
  return{colecao,raridade,limite,validar,construir,estilos,carregar,salvar,excluir,exportar,importar,escolherIA};
})();
