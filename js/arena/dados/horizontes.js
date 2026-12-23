/* Horizontes • símbolos, nível da água e dívida são parte do estado do duelo. */
const Horizontes = (() => {
  const dono=u=>AR.dono(u), jogo=()=>AR.estado(), rodada=()=>jogo().rodada;
  const forte=p=>AR.inimigos(p).filter(u=>AR.vida(u)>0).sort((a,b)=>AR.atk(b)-AR.atk(a)||AR.vida(b)-AR.vida(a))[0];
  const amigos=p=>AR.aliados(p).sort((a,b)=>AR.atk(b)-AR.atk(a));
  const ferir=(p,n)=>{const u=forte(p); if(u) AR.dano(u,n);};
  function conjunto(id,nome,pais,cor,icone,lider,poder,poder2,alvo,saga,plano,passos,regras) {
    const nacao=id.toUpperCase(), carta=i=>'a_'+id+'_'+i;
    AR_DECKS[id]={id,nome,nacao,pais:{nome:pais,cor},lider:id,saga:id,herois:[],
      cartas:Array.from({length:14},(_,i)=>[carta(i),[6,7].includes(i)?2:3]),
      resumo:plano,regras,estrategia:{plano,passos:passos.map((x,i)=>[['Abertura','Preparação','Final'][i],x]),chave:[0,6,7].map(carta),cuidado:[regras.at(-1)]}};
    AR_LIDERES[id]={id,nacao,icone,nome:lider,carta:carta(6),poder,poder2,ascensao:{evento:'saga',alvo,texto:'Complete '+alvo+' capítulos.'}};
    AR_SAGAS[id]={id,nacao,icone,arte:'sg_'+id,...saga};
    return (i,nome,custo,atk,vida,kw,texto='',extra={})=>{
      const simbolo=id==='kr'&&i<14?'FVATLASFLAVTSL'[i]:'';
      const d={id:carta(i),arte:carta(i),nacao,nome,custo,icone,simbolo,
        texto:(simbolo?elementos[simbolo]+' · ':'')+texto,...extra};
      if(atk==='magia') arTatica({...d,velocidade:extra.velocidade||'lenta',efeito:(o,u,reviver)=>vida(dono(o),u,reviver)});
      else if(atk==='reliquia') arContinua({...d,ouvir:vida});
      else arUnidade({...d,atk,vida,kw});
    };
  }
  const etapas=(id,nomes,texto)=>nomes.map((nome,i)=>({id:id+i,nome,icone:({kr:'🖌️',nl:'⚓',mx:'💀'})[id],texto:texto(i+1),leiTexto:texto(i+1)}));
  function avancar(p,n) {
    for(const m of p.saga.d.marcos.slice(0,n)) if(!p.saga.feitos.has(m.id)) AR.marco(p,m.id);
  }
  function voltar(p,id,vida,grito=false) {
    const u=AR.reviver(p,id,grito?{vida,grito:true}:{});
    if(u&&vida&&!grito) u.dano=Math.max(0,AR.vidaMax(u)-vida);
    return u;
  }

  const elementos={F:'🔥 Fogo',A:'💧 Água',V:'🌪 Vento',T:'🪨 Terra',S:'🌑 Sombra',L:'☀ Luz'};
  const receitas=['FFF','AAL','VFV','TTL','SSS','LFA','FAF','AAA','VVV','TTT','SLS','LLL','FVL','ATV','VSL','TAS','SFT','LAV','TFV','ASL'];
  // 28 é Retificação Celestial: preserve os IDs originais das escrituras.
  const cartasReceita=receitas.map((_,i)=>'a_kr_'+(i<6?14+i:i<12?22+i-6:29+i-12));
  const retorno=(p,_,ids)=>{if(ids?.[0]&&!voltar(p,ids[0],2,true))AR.log('Ressurreição não encontra o alvo no cemitério ou o campo está cheio.','tatica');};
  const efeitos=[
    ['Cometa Rubro',2,'Cause 5 ao inimigo mais forte.',p=>ferir(p,5)],
    ['Chuva de Jade',1,'Cure 3 de cada aliado e da Capital.',p=>{AR.curarCapital(p,3);p.campo.forEach(u=>AR.curar(u,3));}],
    ['Vendaval de Brasas',3,'Cause 2 a cada unidade inimiga.',p=>AR.inimigos(p).forEach(u=>AR.dano(u,2))],
    ['Escudos Gêmeos',2,'Barreira nos dois aliados mais fortes nesta rodada.',p=>amigos(p).slice(0,2).forEach(u=>AR.darKw(u,'barreira'))],
    ['Eclipse Negro',2,'Bana o inimigo mais forte e sofra 3 na Capital.',p=>{const u=forte(p);if(u){AR.retirar(u);AR.danoCapital(p,3);}}],
    ['Lótus do Retorno',2,'Escolha uma unidade no seu cemitério. Reviva-a com até 2 de Vida e reative seu Grito de Guerra.',retorno],
    ['Chama do Tigre',2,'Dê +3/+0 e Golpe Rápido ao aliado mais forte nesta rodada.',p=>{const u=amigos(p)[0];if(u){AR.buff(u,3,0);AR.darKw(u,'rapido');}}],
    ['Fonte de Jade',2,'Cure 4 da Capital e compre 1 carta.',p=>{AR.curarCapital(p,4);AR.comprar(p,1);}],
    ['Passo das Nuvens',2,'Dê Elusivo e +1/+0 ao aliado mais forte nesta rodada.',p=>{const u=amigos(p)[0];if(u){AR.darKw(u,'elusivo');AR.buff(u,1,0);}}],
    ['Fortaleza de Pedra',2,'Dê +0/+2 permanente e Robusto nesta rodada ao aliado mais forte.',p=>{const u=amigos(p)[0];if(u){AR.buff(u,0,2,false);AR.darKw(u,'robusto');}}],
    ['Selo da Lua Negra',3,'Atordoe o inimigo mais forte e cause 2 de dano a ele.',p=>{const u=forte(p);if(u){AR.atordoar(u);AR.dano(u,2);}}],
    ['Aurora Celestial',3,'Dê +1/+1 aos aliados nesta rodada e cure 2 da Capital.',p=>{p.campo.forEach(u=>AR.buff(u,1,1));AR.curarCapital(p,2);}],
    ['Lança das Estrelas',3,'Cause 3 de dano ao inimigo escolhido e 1 à Capital rival.',(p,a)=>{const u=a||forte(p);if(u){AR.dano(u,3);AR.danoCapital(AR.oponente(p),1);}}, {alvo:{quem:'inimigo'}}],
    ['Rio da Restauração',2,'Cure 4 do aliado escolhido e 2 da sua Capital.',(p,a)=>{const u=a||amigos(p).sort((x,y)=>y.dano-x.dano)[0];if(u)AR.curar(u,4);AR.curarCapital(p,2);}, {alvo:{quem:'aliado'}}],
    ['Cortina de Névoa',2,'Conceda Barreira e +0/+1 ao aliado escolhido nesta rodada.',(p,a)=>{const u=a||amigos(p)[0];if(u){AR.darKw(u,'barreira');AR.buff(u,0,1);}}, {alvo:{quem:'aliado'},velocidade:'rapida'}],
    ['Muralha de Joseon',2,'Dê +0/+3 e Robusto ao aliado escolhido nesta rodada.',(p,a)=>{const u=a||amigos(p)[0];if(u){AR.buff(u,0,3);AR.darKw(u,'robusto');}}, {alvo:{quem:'aliado'},velocidade:'rapida'}],
    ['Selo do Silêncio',3,'Atordoe o inimigo escolhido e cause 1 de dano.',(p,a)=>{const u=a||forte(p);if(u){AR.atordoar(u);AR.dano(u,1);}}, {alvo:{quem:'inimigo'}}],
    ['Farol das Estrelas',3,'Compre 2 cartas e cure 1 da sua Capital.',p=>{AR.comprar(p,2);AR.curarCapital(p,1);}],
    ['Forja dos Dragões',3,'Dê +2/+1 permanente ao aliado escolhido.',(p,a)=>{const u=a||amigos(p)[0];if(u)AR.buff(u,2,1,false);}, {alvo:{quem:'aliado'}}],
    ['Equilíbrio das Luas',2,'Cause 2 de dano ao inimigo mais forte e cure 2 da sua Capital.',p=>{ferir(p,2);AR.curarCapital(p,2);}]
  ];
  // Três casas fixas: '-' representa uma casa ainda vazia, inclusive entre letras.
  const casas=p=>(p.tracos||'').padEnd(3,'-').slice(0,3).split('');
  const livres=p=>casas(p).map((s,i)=>s==='-'?i:-1).filter(i=>i>=0);
  const casaPincel=p=>livres(p).includes(p.posicao)?p.posicao:livres(p)[0];
  const compativeis=xs=>receitas.filter(r=>xs.every((s,i)=>s==='-'||r[i]===s));
  const receitaPronta=p=>{const i=receitas.indexOf(casas(p).join(''));return i<0?null:{i,seq:receitas[i],id:cartasReceita[i]};};
  const desCorrecao=n=>({pos:Math.floor((n-1)/6),tinta:Object.keys(elementos)[(n-1)%6]});
  const opcoesCorrecao=p=>casas(p).flatMap((s,i)=>s==='-'?[]:Object.keys(elementos).flatMap((t,j)=>s===t?[]:[1+i*6+j]));
  const alterar=(xs,n)=>{const {pos,tinta}=desCorrecao(n);const copia=xs.slice();copia[pos]=tinta;return copia;};
  function registrar(p,xs){
    p.tracos=xs.join('').replace(/-+$/,'');
    p.posicao=null;
    const seq=xs.join(''),i=receitas.indexOf(seq);
    AR.log('Pincel de '+p.nome+' · '+seq.replace(/-/g,'·'));
    if(xs.includes('-'))return true;
    if(i<0){AR.log(seq+' não corresponde a nenhuma receita. Corrija com Retificação Celestial ou reinicie a escrita.','saga');return true;}
    AR.log(seq+' está completa. '+efeitos[i][0]+' aguardando sua decisão de compor.','saga');
    return true;
  }
  function compor(p){
    if(p.deckId!=='kr'||!AR.minhaVez(p)||jogo().fase!=='acao'||jogo().pilha.length)return false;
    const pronta=receitaPronta(p);if(!pronta)return false;
    const {i,seq,id}=pronta;
    p.tracos='';p.posicao=null;
    AR.prepararEscritura(p,id,seq);
    AR.log(seq+' compõe '+efeitos[i][0]+'. Pronta para ativação manual nas Escrituras.','saga');
    AR.comprar(p,1);
    p.ultimas=[...(p.ultimas||[]),i].slice(-2);
    p.obras=new Set(p.obras).add(i);
    for(const u of p.campo) if(u.id==='a_kr_5') imugi(u);
    avancar(p,p.obras.size);
    return true;
  }
  function escrita(p,s,pos=null) {
    if(!Object.hasOwn(elementos,s)||p.deckId!=='kr'||jogo().vencedor!==null)return false;
    let xs=casas(p);
    // Uma receita válida permanece reservada até o jogador compor ou limpar.
    if(pos===null&&!xs.includes('-')){
      if(receitaPronta(p)){AR.log('A Escritura completa foi preservada; a nova tinta não encontra casa livre.','saga');return false;}
      AR.log('A escrita inválida foi descartada para iniciar outra.','saga');xs=['-','-','-'];
    }
    const i=pos===null?xs.indexOf('-'):pos;
    if(!Number.isInteger(i)||i<0||i>2||xs[i]!=='-')return false;
    xs[i]=s;return registrar(p,xs);
  }
  function corrigir(p,n){
    if(!opcoesCorrecao(p).includes(n))return false;
    return registrar(p,alterar(casas(p),n));
  }
  function escolherCorrecao(p,xs){
    const a=casas(p),nota=n=>{const v=alterar(a,n);const r=compativeis(v);return (receitas.includes(v.join(''))?20:0)+r.length+Number(r.some(r=>!p.obras?.has(receitas.indexOf(r))))*2;};
    return xs.slice().sort((x,y)=>nota(y)-nota(x)||x-y)[0];
  }
  function imugi(u){
    const n=Math.min(6,dono(u).obras?.size||0);
    if(n>(u.obras||0))AR.buff(u,n-(u.obras||0),n-(u.obras||0),false);
    u.obras=n;
    if(n===6){
      u.id='a_kr_21';u.d=AR_CARTAS[u.id];u.kw=new Set(u.d.kw);u.permAtk-=6;u.permVida-=6;
      AR.log('Imugi desperta como Yong.');
    }
  }
  const pincel=custo=>({nome:'Pincel Real',custo,texto:'Adicione a tinta escolhida a uma casa vazia da Escritura. Ao ascender, o custo é zero.',pode:p=>livres(p).length>0,efeito:p=>escrita(p,p.tinta||'F',casaPincel(p))});
  const kr=conjunto('kr','O Alfabeto Celestial','Coreia do Sul','#416baf','🖌️','Seo-yeon',pincel(1),pincel(0),4,{
    nome:'O Manuscrito Celestial',resumo:'Em Joseon, Seo-yeon recompõe o manuscrito roubado pelo Dragão Negro.',
    marcos:etapas('kr',['Tinta','Traço','Verso','Escriba','Oráculo','Céu'],n=>'Crie '+n+' magias diferentes.'),
    climaxNome:'Decreto Celestial',climaxTexto:'Receba o Decreto que repete as duas últimas composições.',climax:p=>AR.paraMao(p,'a_kr_20')
  },'Combine três símbolos, reserve a receita e escolha quando compor e ativar a magia.',['Escolha uma receita e preencha suas três casas.','Quando quiser, clique em Compor Escritura para criá-la e comprar uma carta.','Desperte Imugi com seis obras diferentes.'],
    ['Há 20 receitas de três símbolos. Uma receita completa fica reservada. Na sua ação com Pilha vazia, clique em Compor Escritura para criar a magia fora da mão, comprar uma carta e avançar a Saga. Depois pague o custo para ativá-la.',
    'Fogo, Água, Vento, Terra, Sombra e Luz. O Pincel Real preenche uma casa vazia escolhida; ao ascender custa 0. Cartas com símbolo preenchem a primeira casa vazia.',
    'Somente receitas exatas podem ser compostas. Uma receita válida completa nunca é substituída automaticamente: novas tintas são ignoradas enquanto não houver casa livre. Corrija uma letra com Retificação Celestial ou limpe a escrita inválida; uma nova letra natural reinicia uma escrita inválida cheia. Escrituras Rápidas preparadas podem responder a outros efeitos.']);
  kr(0,'Aprendiz da Tinta',1,3,2,[]);
  kr(1,'Arqueira de Joseon',2,3,3,['rapido']);
  kr(2,'Erudito de Jade',3,3,4,[],'Compre 1.',{grito:u=>AR.comprar(dono(u),1)});
  kr(3,'Tigre Branco',3,4,5,['desafio']);
  kr(4,'Bibliotecária Real',2,2,4,[],'Último Suspiro · compre 1.',{ultimo:u=>AR.comprar(dono(u),1)});
  kr(5,'Imugi',5,4,6,[],'+1/+1 por obra diferente. Com seis, vira Yong.',{grito:imugi});
  kr(6,'Seo-yeon',5,5,5,['lenda'],'Compre 2.',{grito:u=>AR.comprar(dono(u),2)});
  kr(7,'Fênix Escarlate',6,6,6,['esmagar'],'Cause 2 a cada inimigo.',{grito:u=>AR.inimigos(dono(u)).forEach(x=>AR.dano(x,2))});
  const magia=(f,i,n,c,t,e,x)=>f(i,n,c,'magia',e,null,t,x);
  magia(kr,8,'Pincel Dourado',1,'Compre 1.',p=>AR.comprar(p,1));
  magia(kr,9,'Onda de Nanquim',2,'Cause 3 ao inimigo mais forte.',p=>ferir(p,3));
  magia(kr,10,'Biblioteca das Lanternas',3,'Compre 2.',p=>AR.comprar(p,2));
  magia(kr,11,'Selo de Jade',1,'Dê +1/+2 permanente ao aliado mais forte.',p=>{if(p.campo.length)AR.buff(amigos(p)[0],1,2,false);});
  magia(kr,12,'Talismãs Ardentes',4,'Cause 2 a todos os inimigos em campo.',efeitos[2][3]);
  magia(kr,13,'Espelho de Prata',2,efeitos[5][2],retorno,{ressurreicao:true});
  const artesNovas=['a_kr_sup_9','a_kr_sup_10','a_kr_sup_13','a_kr_sup_11','a_kr_sup_15','a_kr_sup_12','a_kr_sup_6','a_kr_sup_4','a_kr_sup_14','a_kr_sup_2','a_kr_sup_5','a_kr_sup_17','a_kr_sup_3','a_kr_sup_16'];
  efeitos.forEach(([n,c,t,e,extra],i)=>magia(kr,Number(cartasReceita[i].split('_').at(-1)),n,c,t,e,{ficha:true,escritura:true,...(i===5?{ressurreicao:true}:{}),...(i>=6?{arte:artesNovas[i-6]}:{}),...extra}));
  magia(kr,20,'Decreto Celestial',1,'Repita as últimas duas composições. Escolha os alvos de ressurreição; os demais alvos são escolhidos automaticamente.',(p,_,ids)=>{
    const alvos=[...(ids||[])];
    for(const i of p.ultimas||[]){if(jogo().vencedor!==null)break;if(i===5)retorno(p,null,[alvos.shift()]);else efeitos[i]?.[3](p);}
  },{ficha:true,repetirObras:true});
  kr(21,'Yong',10,10,12,['esmagar','barreira'],'Dragão celeste.',{ficha:true});
  arTatica({id:'a_kr_28',nacao:'KR',arte:'a_kr_sup_20',icone:'🖌️',nome:'Retificação Celestial',custo:1,velocidade:'lenta',
    texto:'Escolha uma casa preenchida e substitua sua letra por outra tinta. Uma receita exata fica reservada até você decidir compor.',
    recurso:{tipo:'tinta'},pode:p=>opcoesCorrecao(p).length>0,efeito:(o,a,r,n)=>corrigir(dono(o),n)});
  AR_DECKS.kr.cartas=AR_DECKS.kr.cartas.map(([id,n])=>[id,['a_kr_8','a_kr_11'].includes(id)?n-1:n]).concat([['a_kr_28',2]]);


  const terra=u=>!u.d.aquatico&&!u.d.anfibio&&!dono(u).flutuante;
  function mare(n){
    const g=jogo();
    g.mare=Math.max(0,Math.min(5,(g.mare||0)+n));
    AR.log('Maré compartilhada · '+g.mare+'/5.');
    if(g.mare<5)return;
    g.mare=2;
    for(const p of g.jog){
      const u=amigos(p).reverse().find(x=>terra(x)&&!x.d.ancorado&&!x.ancora&&!x.d.campeao&&!x.d.heroi&&!x.d.climax);
      if(u&&p.mao.length<AR_AJUSTES.maoMax)AR.retirar(u,true);
      if(p.deckId!=='nl')continue;
      if(!p.fantasma&&voltar(p,'a_nl_7',3))p.fantasma=true;
      p.cheias=(p.cheias||0)+1;
      avancar(p,p.cheias);
    }
    AR.log('Inundação concluída. A maré voltou a 2.');
  }
  const comporta=n=>({nome:'Comportas de Amsterdã',custo:2,texto:'Suba ou baixe a maré em '+n+'.',efeito:p=>mare((p.baixar?-1:1)*n)});
  const nl=conjunto('nl','O Reino das Marés','Países Baixos','#d96c28','⚓','Annelies van Dijk',comporta(1),comporta(2),2,{
    nome:'Cidade Flutuante',resumo:'Annelies desperta os moinhos para salvar Amsterdã do Rei das Profundezas.',
    marcos:etapas('nl',['Os diques','As ilhas','A cidade'],n=>'Presencie '+n+' inundações.'),
    climaxNome:'Cidade Flutuante',climaxTexto:'Seus terrestres tornam-se anfíbios.',climax:p=>{p.flutuante=true;}
  },'Controle a maré para favorecer sua frota.',['Abra com o engenheiro.','Ataque com navios na maré alta.','Inunde para recuperar o Holandês.'],
    ['1 · Aquáticos +1 Vida. 2 · Também +1 Ataque. 3 · Terrestres −1 Ataque. 4 · Até dois terrestres atacam.',
    '5 · Devolva o terrestre elegível mais fraco de cada lado à mão se houver espaço. A maré volta a 2. Heróis, campeões, clímax e ancorados ficam.',
    'Anfíbios ignoram as penalidades. O adversário pode drenar 1 por 2 de Influência uma vez por rodada.']);
  const agua={aquatico:true},anf={anfibio:true};
  nl(0,'Engenheiro dos Diques',2,3,3,[],'Suba ou baixe 1 conforme a direção selecionada.',{grito:u=>mare(dono(u).baixar?-1:1)});
  nl(1,'Guarda dos Canais',1,2,3,[],'Anfíbio.',anf);
  nl(2,'Mosqueteiro',3,3,4,['rapido'],'Anfíbio.',anf);
  nl(3,'Chalupa',1,2,2,[],'Aquático.',agua);
  nl(4,'Fragata de Roterdã',3,4,4,[],'Aquático e ancorado.',{...agua,ancorado:true});
  nl(5,'Mergulhador de Delft',2,3,3,[],'Aquático. Compre 1.',{...agua,grito:u=>AR.comprar(dono(u),1)});
  nl(6,'Annelies van Dijk',4,4,5,['lenda'],'Anfíbia. Suba 2 e compre 1.',{...anf,grito:u=>{mare(2);AR.comprar(dono(u),1);}});
  nl(7,'Holandês Voador',7,7,7,['elusivo'],'Aquático e ancorado. Volta com 3 de Vida numa cheia, uma vez por duelo.',{...agua,ancorado:true});
  nl(8,'Moinho de Kinderdijk',2,'reliquia',(k,p,t)=>{if(t==='rodada')mare(1);},null,'No início de cada rodada, suba 1.');
  magia(nl,9,'Ruptura da Barragem',2,'Suba 2 e cause 2 ao inimigo mais forte.',p=>{mare(2);ferir(p,2);});
  magia(nl,10,'Eclusas',1,'Suba 1 e compre 1.',p=>{mare(1);AR.comprar(p,1);});
  magia(nl,11,'Âncora de Ferro',1,'Ancore o aliado mais forte e dê +0/+2 permanente.',p=>{const u=amigos(p)[0];if(u){u.ancora=true;AR.buff(u,0,2,false);}});
  magia(nl,12,'Frota Fantasma',4,'Invoque dois Marinheiros.',p=>{for(let i=0;i<2;i++)AR.invocar(p,'a_nl_14');});
  magia(nl,13,'Dique de Madeira',2,'Cure 3 da Capital e obtenha uma Tempestade.',p=>{AR.curarCapital(p,3);AR.paraMao(p,'a_nl_16');});
  nl(14,'Marinheiro Afogado',2,2,1,[],'Aquático.',{...agua,ficha:true});
  nl(15,'Rei das Profundezas',6,5,5,['esmagar'],'Aquático.',{...agua,ficha:true});
  magia(nl,16,'Tempestade',3,'Cause 2 a cada terrestre inimigo e receba o Tridente.',p=>{AR.inimigos(p).filter(terra).forEach(u=>AR.dano(u,2));AR.paraMao(p,'a_nl_17');},{ficha:true});
  magia(nl,17,'Tridente Abissal',6,'Invoque o Rei das Profundezas.',p=>AR.invocar(p,'a_nl_15'),{ficha:true});

  function divida(p,n){
    if(p.deckId!=='mx')return;
    if(jogo().vencedor!==null)return;
    const antes=p.divida||0;
    p.divida=Math.max(0,antes+n);
    AR.log('Dívida de '+p.nome+' · '+antes+' → '+p.divida+'/9.');
    if(p.divida>=9)return AR.vencer(AR.oponente(p),'Dívida Espiritual chegou a 9.');
    if(p.divida<antes){
      p.quitados=(p.quitados||0)+antes-p.divida;
      avancar(p,p.quitados);
      AR.progredir(p,'quitacao',antes-p.divida);
    }
  }
  function sacrificar(p,u){
    if(!p.campo.includes(u))return;
    AR.sacrificar(u);
    divida(p,-2);
    if(p.campo.some(x=>x.id==='a_mx_2')&&p.curaAltar!==rodada()){
      p.curaAltar=rodada();AR.curarCapital(p,1);
    }
    if(p.campo.some(x=>x.id==='a_mx_3')&&p.catrina!==rodada()){
      p.catrina=rodada();AR.comprar(p,2);
    }
  }
  const oferta=asc=>({nome:'Oferenda Ancestral',custo:1,alvo:{quem:'aliado'},
    texto:(asc?'Ative o Último Suspiro sem matar e quite 2.':'Sacrifique o aliado e quite 2.')+' Compre 1.',
    efeito:(p,u)=>{if(!p.campo.includes(u))return;if(asc){u.d.ultimo?.(u);divida(p,-2);}else sacrificar(p,u);AR.comprar(p,1);}});
  const mx=conjunto('mx','Os Senhores de Mictlán','México','#00826d','💀','Itzel',oferta(false),oferta(true),12,{
    nome:'Os Nove Caminhos',resumo:'Itzel atravessa Mictlán para recuperar a coroa antes que os ancestrais esqueçam seus nomes.',
    marcos:etapas('mx',['O rio','As montanhas','Obsidiana','Gelo','Vento','Flechas','Jaguar','Névoa','Coroa'],n=>'Quite '+n+' de dívida.'),
    climaxNome:'Coroa de Mictlán',climaxTexto:'Zere a dívida, invoque Mictlantecuhtli se houver vaga e sobreviva a um golpe fatal com 1 de Vida.',
    climax:p=>{p.divida=0;p.coroa=true;AR.invocar(p,'a_mx_7');},
    ouvir(p,t,d){
      if(t==='rodada'&&p.divida>=3)AR.danoCapital(p,Math.min(3,Math.floor((p.divida-1)/2)));
      if(t==='combate')for(const x of d.pares){
        if(x.bMorre&&x.a.id==='a_mx_7'&&d.atacante===p)divida(p,-2);
        if(x.aMorre&&x.b?.id==='a_mx_7'&&d.defensor===p)divida(p,-2);
      }
    }
  },'Antecipe unidades a crédito e quite a dívida com oferendas.',['Abra com Xolo.','Sacrifique com Catrina em campo.','Quite nove pontos para obter a Coroa.'],
    ['Crédito cobre automaticamente a Influência que faltar, até o limite da carta. Quite 1 por 1 de Influência ou sacrifique uma vez por rodada para quitar 2.',
    'A cada rodada, dívida 3–4 custa 1 de Vida, 5–6 custa 2, 7–8 custa 3 e reduz a Influência em 1.',
    'Ao atingir 9 de dívida, você perde imediatamente.']);
  AR_LIDERES.mx.ascensao={evento:'quitacao',alvo:12,texto:'Quite 12 de dívida.'};
  mx(0,'Xolo',1,2,3,[],'Último Suspiro · quite 1.',{ultimo:u=>divida(dono(u),-1)});
  mx(1,'Guerreiro Jaguar',3,5,4,[],'Crédito 2.',{credito:2});
  mx(2,'Sacerdote do Copal',2,3,4,[],'Primeiro sacrifício ritual da rodada cura 1 da Capital.');
  mx(3,'La Catrina',3,4,6,[],'Primeiro sacrifício ritual da rodada compra 2.');
  mx(4,'Cavaleiro de Obsidiana',4,6,5,['desafio'],'Crédito 2.',{credito:2});
  mx(5,'Colibri Espiritual',1,3,2,['elusivo'],'Último Suspiro · compre 1.',{ultimo:u=>AR.comprar(dono(u),1)});
  mx(6,'Itzel',3,5,6,['lenda'],'Quite 3 e receba uma Ancestral.',{grito:u=>{divida(dono(u),-3);AR.paraMao(dono(u),'a_mx_14');}});
  mx(7,'Mictlantecuhtli',7,8,8,['esmagar'],'Crédito 3. Quite 2 por abate em combate. Último Suspiro · +3 de dívida.',{credito:3,ultimo:u=>divida(dono(u),3)});
  magia(mx,8,'Pacto do Espelho',0,'Assuma 3 de dívida e compre 2.',p=>{divida(p,3);if(jogo().vencedor===null)AR.comprar(p,2);});
  mx(9,'Ponte de Cempasúchil',2,'reliquia',(k,p,t)=>{if(t==='rodada'&&p.divida)divida(p,-1);},null,'Quite 1 no início de cada rodada.');
  magia(mx,10,'Dia dos Mortos',6,'Reviva até três unidades. Elas morrem no fim da rodada.',p=>{for(let i=0;i<3;i++){const u=voltar(p);if(!u)break;u.efemero=true;}});
  magia(mx,11,'Altar de Jade',1,'Quite 2 e cure 2 da Capital.',p=>{divida(p,-2);AR.curarCapital(p,2);});
  magia(mx,12,'Coroa de Flores',2,'Compre 1 e obtenha a Trilha.',p=>{AR.comprar(p,1);AR.paraMao(p,'a_mx_15');});
  magia(mx,13,'Portão de Mictlán',3,'Cause 4 ao inimigo mais forte e quite 1.',p=>{ferir(p,4);divida(p,-1);});
  mx(14,'Ancestral',2,2,2,[],'Último Suspiro · receba a Caveira de Jade.',{ficha:true,ultimo:u=>AR.paraMao(dono(u),'a_mx_17')});
  magia(mx,15,'Trilha Dourada',1,'Invoque a Borboleta.',p=>AR.invocar(p,'a_mx_16'),{ficha:true});
  mx(16,'Borboleta Monarca',1,1,1,['elusivo'],'Último Suspiro · quite 1.',{ficha:true,ultimo:u=>divida(dono(u),-1)});
  magia(mx,17,'Caveira de Jade',2,'Quite 2 e compre 1.',p=>{divida(p,-2);AR.comprar(p,1);},{ficha:true});
  return {terra,mare,divida,sacrificar,escrita,compor,receitaPronta,casas,livres,casaPincel,compativeis,desCorrecao,opcoesCorrecao,escolherCorrecao,elementos,receitas,cartasReceita};
})();
