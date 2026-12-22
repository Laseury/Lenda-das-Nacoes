/* Arquipélago e Máscaras: estado de jogo determinístico, sem depender da interface. */
const Dominios=(()=>{
  const R=()=>AR.estado().rodada, P=u=>AR.dono(u), compra=(p,n=1)=>{if(p.deck.length)AR.comprar(p,Math.min(n,p.deck.length));};
  const mascaras={solar:{nome:'Máscara Solar',icone:'☀️',arte:'a_ng_8',texto:'+2/+0 enquanto ataca.'},guardia:{nome:'Máscara Guardiã',icone:'🛡️',arte:'a_ng_10',texto:'Reduz em 1 o primeiro dano recebido por rodada (após Barreira).'},mensageira:{nome:'Máscara Mensageira',icone:'🕊️',arte:'a_ng_2',texto:'Compre 1 carta ao causar dano de combate à Capital, uma vez por rodada.'}};
  const ilhas={comercio:{nome:'Ilha do Comércio',icone:'⚓',arte:'a_id_1',texto:'+1 Influência no início da rodada.'},sagrada:{nome:'Ilha Sagrada',icone:'🏯',arte:'a_id_13',texto:'Cure 2 da Capital no início da rodada.'},fortaleza:{nome:'Ilha da Fortaleza',icone:'🏰',arte:'a_id_5',texto:'Barreira no ocupante no início da rodada.'}};
  const slots=p=>p.deckId==='ng'?mascaras:p.deckId==='id'?ilhas:{};
  const ocupante=(p,k)=>p.campo.find(u=>u.uid===p.vinculos?.[k]?.uid)||null;
  const vinculo=u=>{const p=P(u);return Object.keys(slots(p)).find(k=>ocupante(p,k)===u)||null;};
  const total=p=>Object.keys(slots(p)).filter(k=>ocupante(p,k)).length;
  const selecionado=p=>Object.hasOwn(slots(p),p.dominioEscolhido)?p.dominioEscolhido:Object.keys(slots(p))[0];
  const pode=(p,u,k)=>Object.hasOwn(slots(p),k)&&p.campo.includes(u)&&!u.d.peste&&p.vinculoRodada!==R()&&!vinculo(u)&&(p.deckId==='ng'||!ocupante(p,k))&&ocupante(p,k)!==u;
  const podeDireta=(p,u,k)=>pode(p,u,k)&&(p.deckId!=='id'||p.inf>=1);
  const algum=(p,k=selecionado(p))=>p.campo.some(u=>pode(p,u,k));
  function progresso(p){
    if(AR.estado().vencedor!==null)return;
    const n=p.efeitosDominio||0, completos=p.deckId==='ng'?p.tiposDominio?.size===3:total(p)===3;
    for(const m of p.saga.d.marcos)if(n>=m.limiar&&(m.limiar!==(p.deckId==='ng'?6:8)||completos)&&!p.saga.feitos.has(m.id))AR.marco(p,m.id);
  }
  function atribuir(p,u,k=selecionado(p)){
    if(!pode(p,u,k))return false;
    p.vinculos??={};p.vinculos[k]={uid:u.uid,rodada:R()};p.vinculoRodada=R();
    AR.log(slots(p)[k].nome+' → '+u.d.nome+'.','saga');
    if(u.d.aoVincular)u.d.aoVincular(u,k);
    progresso(p);return true;
  }
  function contar(p,k){
    p.usosDominio??={};if(p.usosDominio[k]===R())return false;
    p.usosDominio[k]=R();p.efeitosDominio=(p.efeitosDominio||0)+1;p.tiposDominio??=new Set();p.tiposDominio.add(k);
    AR.log(slots(p)[k].nome+' — '+slots(p)[k].texto+' Portador: '+(ocupante(p,k)?.d.nome||'—')+'. Progresso da Saga: '+p.efeitosDominio+'.','saga');
    progresso(p);return true;
  }
  const solar=u=>vinculo(u)==='solar';
  const guardia=u=>vinculo(u)==='guardia'&&P(u).usosDominio?.guardia!==R();
  const ataque=(p,xs)=>{if(p.deckId==='ng'&&xs.some(solar))contar(p,'solar');};
  const guardar=u=>{if(guardia(u))contar(P(u),'guardia');};
  const atingir=u=>{if(vinculo(u)==='mensageira'&&contar(P(u),'mensageira'))compra(P(u));};
  function inicio(p){
    if(p.deckId!=='id')return;
    for(const k of Object.keys(ilhas)){
      const u=ocupante(p,k);if(!u||p.vinculos[k].rodada>=R()||p.usosDominio?.[k]===R()||AR.vida(u)<=0)continue;
      if(k==='comercio'){p.inf++;p.infTeto=Math.max(p.infTeto||0,p.inf);AR.log('Ilha do Comércio: +1 Influência.','saga');}
      if(k==='sagrada')AR.curarCapital(p,2);
      if(k==='fortaleza')AR.darKw(u,'barreira');
      contar(p,k);
      if(u.d.aoIlha)u.d.aoIlha(u,k);
    }
  }
  const ativo=p=>ocupante(p,selecionado(p))||Object.keys(slots(p)).map(k=>ocupante(p,k)).find(Boolean);
  function recolher(p){const u=ativo(p);if(!u)return false;const k=vinculo(u);delete p.vinculos[k];AR.curarCapital(p,2);AR.log(mascaras[k].nome+' voltou ao altar.','saga');return true;}
  const fortalecer=p=>{const u=ativo(p);if(u)AR.buff(u,1,1);};
  const cura=(p,n)=>AR.curarCapital(p,n), ferir=(p,n)=>{const u=maisForte(AR.inimigos(p));if(u)AR.dano(u,n);};
  function criar(id,pais,nome,cor,icone,lider,asc,marcos,regras,saga,climax){
    const nacao=id.toUpperCase(),ch=i=>'a_'+id+'_'+i;
    const poder={nome:id==='ng'?'Ritual Ancestral':'Expandir Domínio',custo:1,texto:'Atribua '+(id==='ng'?'a máscara':'a ilha')+' selecionada no núcleo a um aliado. Compartilha o limite de uma atribuição por rodada.',alvo:{quem:'aliado',filtro:u=>pode(P(u),u,selecionado(P(u)))},pode:p=>algum(p),efeito:(p,u)=>atribuir(p,u)};
    const poder2={...poder,nome:id==='ng'?'Comunhão Espiritual':'Soberano do Arquipélago',texto:poder.texto+(id==='ng'?' Conceda +1/+1 nesta rodada.':' Conceda +0/+2 nesta rodada.'),efeito:(p,u)=>{if(atribuir(p,u))AR.buff(u,id==='ng'?1:0,id==='ng'?1:2);}};
    AR_DECKS[id]={id,nacao,nome,pais:{nome:pais,cor},lider:id,saga:id,herois:[],resumo:regras[0],regras:[...regras,'Uma atribuição por rodada, por ação direta ou Poder do Líder. Sem duplicação de marcos por Fôlego.'],estrategia:{plano:regras[0],passos:[['Abertura','Forme o campo com unidades resistentes.'],['Meio','Atribua os recursos e preserve seus portadores.'],['Final','Conclua a Saga e invoque a ameaça lendária.']],chave:[3,5,16].map(ch),cuidado:[regras[1]]},cartas:[...Array.from({length:17},(_,i)=>[ch(i),[6,16].includes(i)?1:[5,7,11,12,13,14,15].includes(i)?2:3]).filter(([cid])=>cid!==ch(6)),['a_'+id+'_sup_19',1]]};
    AR_LIDERES[id]={id,nacao,icone,nome:lider,carta:ch(6),poder,poder2,ascensao:{evento:'saga',alvo:asc,texto:id==='ng'?'Ative 4 efeitos de máscaras.':'Receba 5 benefícios territoriais.'}};
    AR_SAGAS[id]={id,nacao,icone,nome:saga,arte:'sg_'+id,resumo:regras[0],semFolego:true,marcos:marcos.map(([limiar,nome,leiTexto,virada],i)=>({id:id+i,limiar,nome,icone,texto:'Ative '+limiar+' '+(id==='ng'?'efeitos de máscaras':'benefícios territoriais')+(i===5?(id==='ng'?' e use as três máscaras.':' e domine as três ilhas simultaneamente.') :'.'),leiTexto,virada})),climaxNome:climax,climaxTexto:'Adicione '+climax+' à mão.',climax:p=>AR.paraMao(p,ch(17))};
    const d=(i,nome,custo,texto='',extra={})=>({id:ch(i),arte:ch(i),nacao,nome,custo,icone,texto,...extra});
    return {u:(i,n,c,a,v,kw,t,x)=>arUnidade({...d(i,n,c,t,x),atk:a,vida:v,kw}),t:(i,n,c,t,efeito,alvo,velocidade='lenta',x)=>arTatica({...d(i,n,c,t,x),efeito,alvo,velocidade}),r:(i,n,c,t,ouvir,x)=>arContinua({...d(i,n,c,t,x),ouvir})};
  }
  const N=criar('ng','Nigéria','As Máscaras Ancestrais','#bd9448','🎭','Adaeze, a Voz dos Ancestrais',4,[
    [1,'Primeiro Ritual','Cure 2 da Capital.',p=>cura(p,2)],[2,'Voz dos Ancestrais','Compre 1 carta.',compra],[3,'Três Espíritos','Cure 2 da Capital.',p=>cura(p,2)],[4,'Comunhão','Compre 1 carta.',compra],[5,'Coroa de Bronze','Dê +1/+1 nesta rodada aos portadores.',p=>p.campo.filter(vinculo).forEach(u=>AR.buff(u,1,1))],[6,'Rei das Máscaras','Receba o Rei das Máscaras.',null]
  ],['Três máscaras reutilizáveis: Solar +2 de Ataque ao atacar; Guardiã reduz em 1 o primeiro dano por rodada após Barreira; Mensageira compra 1 ao causar dano de combate à Capital, incluindo Esmagar.','Cada portador tem no máximo uma máscara; ao sair do campo, a máscara volta automaticamente ao altar. Transfira apenas para aliados sem máscara. A ativação de cada máscara conta no máximo uma vez por rodada.','Oferenda Nacional: recolha a máscara selecionada (ou outra ocupada) e cure 2 da Capital.','História: numa fantasia inspirada nas tradições artísticas do Benim e em culturas nigerianas, Adaeze reúne artesãos, guardiões e mensageiros para proteger o legado dos ancestrais.'], 'O Despertar dos Ancestrais','Rei das Máscaras');
  N.u(0,'Artesão de Bronze',1,2,3,[],'Ao receber sua primeira máscara, +1/+1 permanente.',{aoVincular:u=>{if(!u.primeiraMascara){u.primeiraMascara=true;AR.buff(u,1,1,false);}}});
  N.u(1,'Caçador do Bosque',2,3,4,['vigia'],'Grito de Guerra: cure 1 da Capital.',{grito:AR_F.curar(1)});
  N.u(2,'Mensageira dos Espíritos',2,3,3,[],'Ao receber sua primeira máscara, compre 1 carta.',{aoVincular:u=>{if(!u.primeiraMascara){u.primeiraMascara=true;compra(P(u));}}});
  N.u(3,'Guerreiro do Sol',3,4,4,[],'Com a Máscara Solar, tem Esmagar.',{mascaraEsmagar:true});
  N.u(4,'Guardião dos Ancestrais',4,4,6,['vigia'],'Ao receber a Máscara Guardiã, ganhe Barreira.',{aoVincular:(u,k)=>{if(k==='guardia')AR.darKw(u,'barreira');}});
  N.u(5,'Tamborileira dos Ritos',3,4,4,[],'Grito de Guerra: portadores recebem +1/+1 nesta rodada.',{grito:u=>P(u).campo.filter(vinculo).forEach(a=>AR.buff(a,1,1))});
  N.u(6,'Adaeze, Voz dos Ancestrais',5,6,6,['lenda','vigia'],'Grito de Guerra: compre 1 e cure 2 da Capital.',{lendaria:true,doLider:true,grito:u=>{compra(P(u));cura(P(u),2);}});
  N.u(7,'Guarda de Bronze',4,5,6,['robusto'],'Grito de Guerra: se uma máscara estiver ocupada, cure 2 da Capital.',{grito:u=>{if(total(P(u)))cura(P(u),2);}});
  N.t(8,'Centelha Solar',1,'Dê +2/+0 a um aliado nesta rodada.',AR_F.buff(2,0),{quem:'aliado'},'rapida');
  N.t(9,'Lança de Bronze',2,'Cause 3 a um inimigo.',AR_F.danoAlvo(3),{quem:'inimigo'},'rapida');
  N.t(10,'Manto Guardião',2,'Conceda Barreira e +0/+1 nesta rodada.',(u,a)=>{AR.darKw(a,'barreira');AR.buff(a,0,1);},{quem:'aliado'},'rapida');
  N.t(11,'Renascimento Espiritual',2,'Escolha um aliado no cemitério. Reviva com até 2 de Vida e reative seu Grito de Guerra.',(u,a,ids)=>{if(ids?.[0])AR.reviver(P(u),ids[0],{vida:2,grito:true});},null,'lenta',{ressurreicao:true});
  N.t(12,'Conselho dos Anciãos',3,'Compre 2 cartas.',u=>compra(P(u),2));
  N.r(13,'Altar de Bronze',3,'No início da rodada, se houver portador de máscara, cure 1 da Capital.',(c,p,t)=>{if(t==='rodada'&&total(p))cura(p,1);});
  N.t(14,'Dança dos Espíritos',1,'Dê +1/+1 aos portadores de máscara nesta rodada.',u=>P(u).campo.filter(vinculo).forEach(a=>AR.buff(a,1,1)),null,'rapida');
  N.t(15,'Onda Ancestral',4,'Cause 2 a todos os inimigos.',u=>AR.inimigos(P(u)).forEach(a=>AR.dano(a,2,u)));
  N.u(16,'Leão de Bronze',6,6,6,['lenda','esmagar'],'Grito de Guerra: conceda Barreira aos portadores.',{lendaria:true,grito:u=>P(u).campo.filter(vinculo).forEach(a=>AR.darKw(a,'barreira'))});
  N.u(17,'Rei das Máscaras',7,8,8,['lenda','esmagar','robusto'],'Grito de Guerra: portadores ganham +2/+2 permanente. Cure 3 da Capital.',{ficha:true,climax:true,lendaria:true,grito:u=>{P(u).campo.filter(vinculo).forEach(a=>AR.buff(a,2,2,false));cura(P(u),3);}});
  const I=criar('id','Indonésia','O Arquipélago dos Espíritos','#4cbca6','🏝️','Satria, Senhor das Ilhas',4,[
    [1,'Primeiro Porto','Cure 2 da Capital.',p=>cura(p,2)],[2,'Travessia','Compre 1 carta.',compra],[3,'Ilha Sagrada','Barreira no ocupante mais forte.',p=>{const u=maisForte(p.campo.filter(vinculo));if(u)AR.darKw(u,'barreira');}],[5,'Soberania','Compre 1 carta.',compra],[6,'União dos Mares','Ocupantes ganham +1/+1 permanente.',p=>p.campo.filter(vinculo).forEach(u=>AR.buff(u,1,1,false))],[8,'Arquipélago Unido','Receba o Espírito do Arquipélago.',null]
  ],['Domine três ilhas com aliados que permanecem no campo: Comércio +1 Influência, Sagrada cura 2 da Capital, Fortaleza concede Barreira ao ocupante no início de cada rodada.','Ocupar uma ilha custa 1 Influência e consome uma ação. Cada ilha tem apenas um ocupante; cada aliado ocupa apenas uma ilha. Benefícios começam na rodada após ocupar. Morte, devolução à mão, fusão ou saída do campo liberam a ilha.','Oferenda Nacional: conceda +1/+1 nesta rodada ao ocupante da ilha selecionada ou outra ocupada.','História: numa fantasia inspirada nas rotas marítimas, templos e ilhas vulcânicas da Indonésia, Satria une portos rivais e convoca o Espírito do Arquipélago.'], 'A Unificação das Ilhas','Espírito do Arquipélago');
  I.u(0,'Explorador das Marés',1,1,2,[],'Ao ocupar uma ilha pela primeira vez, +0/+1 permanente.',{aoVincular:u=>{if(!u.primeiraIlha){u.primeiraIlha=true;AR.buff(u,0,1,false);}}});
  I.u(1,'Comerciante do Arquipélago',2,1,3,[],'Ao ocupar a Ilha do Comércio pela primeira vez, compre 1 carta.',{aoVincular:(u,k)=>{if(k==='comercio'&&!u.primeiroComercio){u.primeiroComercio=true;compra(P(u));}}});
  I.u(2,'Sentinela do Porto',2,2,3,['vigia'],'Defende as rotas de comércio.');
  I.u(3,'Sacerdotisa do Templo',3,2,4,[],'Último Suspiro: cure 2 da Capital se ocupava uma ilha.',{ultimo:u=>{if(u.ultimaIlha)cura(P(u),2);},aoVincular:(u,k)=>{u.ultimaIlha=k;}});
  I.u(4,'Navegadora dos Ventos',3,3,3,['elusivo'],'Ao ocupar uma ilha pela primeira vez, +1/+0 permanente.',{aoVincular:u=>{if(!u.primeiraIlha){u.primeiraIlha=true;AR.buff(u,1,0,false);}}});
  I.u(5,'Guardião da Fortaleza',4,3,4,['robusto'],'Grito de Guerra: cure 2 da Capital.',{grito:AR_F.curar(2)});
  I.u(6,'Satria, Senhor das Ilhas',5,6,6,['lenda','vigia'],'Grito de Guerra: compre 1 carta e cure 2 da Capital.',{lendaria:true,doLider:true,grito:u=>{compra(P(u));cura(P(u),2);}});
  I.u(7,'Guerreira Insular',4,4,4,['desafio'],'Grito de Guerra: conceda +0/+2 aos ocupantes nesta rodada.',{grito:u=>P(u).campo.filter(vinculo).forEach(a=>AR.buff(a,0,2))});
  I.t(8,'Frota Pesqueira',2,'Cure 2 da Capital; se dominar uma ilha, compre 1 carta.',u=>{const p=P(u);cura(p,2);if(total(p))compra(p);});
  I.t(9,'Monção Repentina',2,'Cause 3 a um inimigo.',AR_F.danoAlvo(3),{quem:'inimigo'},'rapida');
  I.t(10,'Muralha Insular',2,'Conceda Barreira e +0/+1 a um aliado nesta rodada.',(u,a)=>{AR.darKw(a,'barreira');AR.buff(a,0,1);},{quem:'aliado'},'rapida');
  I.t(11,'Bênção das Marés',3,'Cure 3 da Capital e 2 de cada ocupante.',u=>{const p=P(u);cura(p,3);p.campo.filter(vinculo).forEach(a=>AR.curar(a,2));});
  I.t(12,'Conselho dos Portos',3,'Compre 2 cartas.',u=>compra(P(u),2));
  I.r(13,'Templo das Ilhas',3,'No início da rodada, se dominar uma ilha, cure 1 da Capital.',(c,p,t)=>{if(t==='rodada'&&total(p))cura(p,1);});
  I.t(14,'Redemoinho',3,'Atordoe um inimigo e cause 2 de dano.',(u,a)=>{AR.atordoar(a);AR.dano(a,2,u);},{quem:'inimigo'});
  I.t(15,'Erupção da Caldeira',5,'Cause 2 a todos os inimigos.',u=>AR.inimigos(P(u)).forEach(a=>AR.dano(a,2,u)));
  I.u(16,'Dragão Vulcânico',7,6,6,['lenda','esmagar'],'+2/+0 enquanto dominar as três ilhas.',{lendaria:true,atkExtra:(u,p)=>total(p)===3?2:0});
  I.u(17,'Espírito do Arquipélago',7,8,9,['lenda','esmagar','robusto'],'Grito de Guerra: cure 4 da Capital e dê +2/+2 permanente aos ocupantes.',{ficha:true,climax:true,lendaria:true,grito:u=>{cura(P(u),4);P(u).campo.filter(vinculo).forEach(a=>AR.buff(a,2,2,false));}});
  return {mascaras,ilhas,slots,ocupante,vinculo,total,selecionado,pode,podeDireta,algum,atribuir,solar,guardia,guardar,atingir,ataque,inicio,ativo,recolher,fortalecer,progresso};
})();