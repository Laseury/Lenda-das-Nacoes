/* Três nações: Consagração, Expedições e Formação. O estado pertence ao motor, não à interface. */
const NovasRotas = (() => {
  const rodada=()=>AR.estado().rodada, dono=u=>AR.dono(u), forte=xs=>maisForte(xs.filter(u=>AR.vida(u)>0)), cura=(p,n)=>AR.curarCapital(p,n);
  const compra=(p,n=1)=>AR.comprar(p,n), ferir=(p,n)=>{const u=forte(AR.inimigos(p));if(u)AR.dano(u,n);};
  const proteger=p=>{const u=forte(p.campo);if(u)AR.darKw(u,'barreira');};
  const marco=(p,n)=>{for(const m of p.saga.d.marcos.slice(0,n))if(!p.saga.feitos.has(m.id))AR.marco(p,m.id);};
  const rotas={floresta:{nome:'Floresta',tempo:1,texto:'+1/+1 permanente'},montanha:{nome:'Montanhas',tempo:2,texto:'+2/+2 permanente e Esmagar'},tundra:{nome:'Tundra',tempo:1,texto:'Cura todo o dano e compra 1 carta'}};
  const papeis={vanguarda:'Vanguarda',flanco:'Flanco',retaguarda:'Retaguarda'};
  function oferenda(p,c){
    if(p.deckId!=='in')return;
    p.votos=(p.votos||0)+1;
    if(c.d.consagracao){AR.log('Consagração: '+c.d.nome+'.','saga');c.d.consagracao(p,c);}
    for(const u of p.campo.slice())if(u.d.aoOfertar)u.d.aoOfertar(u,c);
    if(p.votoPreparado===rodada()){p.votoPreparado=0;if(c.d.custo>=3)compra(p);}
    marco(p,Math.min(6,p.votos));
  }
  const podeExpedicao=(p,u)=>p.deckId==='ca'&&p.campo.includes(u)&&!u.d.climax&&!u.d.campeao&&!u.d.peste&&p.viagemRodada!==rodada()&&(p.expedicoes||[]).length<2;
  function partir(p,u,rota){
    if(!rotas[rota]||!podeExpedicao(p,u))return false;
    p.viagemRodada=rodada();p.expedicoes??=[];
    p.campo.splice(p.campo.indexOf(u),1);
    u.tempAtk=0;u.tempVida=0;u.kwTemp.clear();u.atordoado=false;u.barreiraGasta=false;
    p.expedicoes.push({u,rota,volta:rodada()+rotas[rota].tempo});
    AR.log(u.d.nome+' parte para '+rotas[rota].nome+' (retorno na rodada '+(rodada()+rotas[rota].tempo)+').','saga');return true;
  }
  const viagem=p=>(p.expedicoes||[]).find(e=>e.u.uid===p.expSelecionada)||(p.expedicoes||[])[0];
  const podeAdiantar=p=>(p.expedicoes||[]).some(e=>e.volta>rodada()+1);
  function adiantar(p,asc=false){
    let e=viagem(p);if(!e)return false;
    if(e.volta<=rodada()+1&&!asc)e=(p.expedicoes||[]).find(x=>x.volta>rodada()+1)||e;
    e.volta=Math.max(rodada()+1,e.volta-1);if(asc){e.u.permAtk++;e.u.permVida++;}return true;
  }
  function retornar(p){
    if(p.deckId!=='ca')return;
    for(const e of (p.expedicoes||[]).slice()){
      if(e.volta>rodada()||p.campo.length+(p.vaga||0)>=AR.CAMPO_MAX)continue;
      p.expedicoes.splice(p.expedicoes.indexOf(e),1);const u=e.u;
      if(!AR.entrarExpedicao(p,u))continue;
      if(e.rota==='floresta')AR.buff(u,1,1,false);
      if(e.rota==='montanha'){AR.buff(u,2,2,false);AR.darKw(u,'esmagar',false);}
      if(e.rota==='tundra'){AR.curar(u,999);compra(p);}
      if(u.d.aoRetornar)u.d.aoRetornar(u,e.rota);
      p.viagens=(p.viagens||0)+1;p.rotasVisitadas??=new Set();p.rotasVisitadas.add(e.rota);
      AR.log(u.d.nome+' retorna de '+rotas[e.rota].nome+'. '+p.viagens+' expedições concluídas.','saga');
      marco(p,Math.min(p.viagens,p.rotasVisitadas.size===3?6:5));
    }
  }
  const papel=u=>u.papelRodada===rodada()?u.papelTemp:u.d.papel;
  const atribuir=(u,k)=>{if(papeis[k]){u.papelTemp=k;u.papelRodada=rodada();}};
  function analise(xs){
    const roles=xs.map((u,i)=>u.d.flexivel&&u.papelRodada!==rodada()?(i===0?'vanguarda':null):papel(u));
    for(let i=1;i<roles.length;i++)if(!roles[i]&&xs[i].d.flexivel)roles[i]=roles[i-1]==='vanguarda'?'flanco':roles[i-1]==='flanco'?'retaguarda':'vanguarda';
    const completa=roles.some((r,i)=>r==='vanguarda'&&roles[i+1]==='flanco'&&roles[i+2]==='retaguarda');
    return {roles,completa};
  }
  const bonusFormacao=()=>rodada()>=4&&rodada()<=7?2:1;
  const vidaFormacao=()=>rodada()>=4&&rodada()<=7?1:0;
  const bonusPar=(roles,completa,i)=>!completa&&vidaFormacao()>0&&((roles[i]==='vanguarda'&&roles[i+1]==='flanco')||(roles[i]==='flanco'&&(roles[i-1]==='vanguarda'||roles[i+1]==='retaguarda'))||(roles[i]==='retaguarda'&&roles[i-1]==='flanco'));
  function formacao(p,xs){
    if(p.deckId!=='vn')return;
    const {roles,completa}=analise(xs);
    xs.forEach((u,i)=>{if(i===0&&roles[i]==='vanguarda')AR.buff(u,0,2);if(roles[i]==='flanco'&&roles[i-1]==='vanguarda'&&!AR.temKw(u,'rapido'))AR.darKw(u,'rapido');if(roles[i]==='retaguarda'&&roles[i-1]==='flanco'&&!AR.temKw(u,'esmagar'))AR.darKw(u,'esmagar');});
    if(p.formacaoPreparada===rodada()&&xs.length){AR.buff(xs[0],1,1);p.formacaoPreparada=0;}
    if(!completa){xs.forEach((u,i)=>{if(bonusPar(roles,completa,i))AR.buff(u,1,1);});return;}
    xs.forEach(u=>AR.buff(u,bonusFormacao(),vidaFormacao()));
    if(xs.some(u=>u.d.dragaoFormacao))xs.forEach(u=>AR.buff(u,1,0));
    p.formacoes=(p.formacoes||0)+1;AR.log('Formação completa: Vanguarda → Flanco → Retaguarda.','saga');marco(p,Math.min(5,p.formacoes));
  }
  function ordenar(p,xs){
    if(p.deckId!=='vn'||xs.length<2)return xs;
    const sobra=xs.slice(),ord=[];
    for(const k of Object.keys(papeis)){let i=sobra.findIndex(u=>papel(u)===k&&(!u.d.flexivel||u.papelRodada===rodada()));if(i<0)i=sobra.findIndex(u=>u.d.flexivel&&u.papelRodada!==rodada());if(i>=0)ord.push(sobra.splice(i,1)[0]);}
    return [...ord,...sobra];
  }
  function conjunto(id,pais,nome,cor,icone,lider,poder,poder2,asc,etapas,regras,plano,climax){
    const nacao=id.toUpperCase(),ch=i=>'a_'+id+'_'+i;
    AR_DECKS[id]={id,nacao,nome,pais:{nome:pais,cor},lider:id,saga:id,herois:[],resumo:plano,regras:[...regras,'Os capítulos desta Saga exigem a contagem real da mecânica; Fôlego não duplica seus marcos.'],estrategia:{plano,passos:[['Abertura','Estabeleça unidades e prepare a mecânica.'],['Meio','Progrida os capítulos sem perder o campo.'],['Final','Converta a sinergia no clímax.']],chave:[3,5,16].map(ch),cuidado:[regras.at(-1)]},cartas:[...Array.from({length:17},(_,i)=>[ch(i),[6,16].includes(i)?1:[5,7,11,12,13,14,15].includes(i)?2:3]).filter(([cid])=>cid!==ch(6)),['a_'+id+'_sup_19',1]]};
    AR_LIDERES[id]={id,nacao,icone,nome:lider,carta:ch(6),poder,poder2,ascensao:{evento:'saga',alvo:asc,texto:'Complete '+asc+' capítulos da Saga.'}};
    AR_SAGAS[id]={id,nacao,icone,nome:climax[0],arte:'sg_'+id,resumo:plano,semFolego:true,marcos:etapas.map(([nome,texto,leiTexto,virada],i)=>({id:id+i,nome,icone,texto,leiTexto,virada})),climaxNome:climax[1],climaxTexto:'Adicione '+climax[1]+' à mão.',climax:p=>AR.paraMao(p,ch(17))};
    const d=(i,nome,custo,texto='',extra={})=>({id:ch(i),arte:ch(i),nacao,nome,custo,icone,texto,...extra});
    return {u:(i,n,c,a,v,kw,t,x)=>arUnidade({...d(i,n,c,t,x),atk:a,vida:v,kw}),t:(i,n,c,t,efeito,alvo,velocidade='lenta',x)=>arTatica({...d(i,n,c,t,x),efeito,alvo,velocidade}),r:(i,n,c,t,ouvir,x)=>arContinua({...d(i,n,c,t,x),ouvir})};
  }
  const prep={nome:'Ritual de Preparação',custo:1,texto:'Na próxima Oferenda desta rodada, compre 1 carta adicional se a carta oferecida custar 3 ou mais.',pode:p=>rodada()>=3&&p.oferta!==rodada()&&p.votoPreparado!==rodada()&&p.mao.some(c=>AR.valeOferta(p,c)&&c.d.custo>=3),efeito:p=>{p.votoPreparado=rodada();}};
  const I=conjunto('in','Índia','Santuário dos Quatro Votos','#e7a747','🪷','Asha, Guardiã dos Votos',prep,{...prep,nome:'Ritual da Harmonia',custo:0,texto:prep.texto+' Cure 2 da Capital.',efeito:p=>{p.votoPreparado=rodada();cura(p,2);}},4,[
    ['Primeiro Voto','Realize 1 Oferenda.','Cure 2 da Capital.',p=>cura(p,2)],['Lótus Aberto','Realize 2 Oferendas.','Compre 1 carta.',p=>compra(p)],['Chama Protetora','Realize 3 Oferendas.','Barreira no aliado mais forte.',proteger],['Quatro Votos','Realize 4 Oferendas.','Aliados recebem +0/+1 permanente.',p=>p.campo.forEach(u=>AR.buff(u,0,1,false))],['Caminho da Paz','Realize 5 Oferendas.','Compre 2 cartas.',p=>compra(p,2)],['Harmonia','Realize 6 Oferendas.','Receba o Grande Ritual.',null]
  ],['Consagração: os efeitos indicados são ativados quando a carta é oferecida, além da escolha normal de Oferenda.','Oferenda Nacional: Barreira no aliado de maior Ataque sem Barreira.','Respeita rodada 3, uma ação e uma Oferenda por rodada; lendárias não podem ser oferecidas e cartas oferecidas não vão ao cemitério.'],'Transforme cartas excedentes em proteção e valor; mantenha seus guerreiros em campo.',['Os Quatro Votos','Grande Ritual da Harmonia']);
  I.u(0,'Peregrino do Lótus',1,1,3,[],'Consagração: cure 2 da Capital.',{consagracao:p=>cura(p,2)});
  I.u(1,'Guardião do Santuário',2,3,4,['vigia'],'Consagração: Barreira no aliado mais forte.',{consagracao:proteger});
  I.u(2,'Dançarina das Lamparinas',2,3,3,[],'Grito de Guerra: cure 2 da Capital. Consagração: cure 2 de todos os aliados.',{grito:AR_F.curar(2),consagracao:p=>p.campo.forEach(u=>AR.curar(u,2))});
  I.u(3,'Guerreiro dos Votos',3,4,4,[],'Ao realizar uma Oferenda, +1/+1 permanente.',{aoOfertar:u=>AR.buff(u,1,1,false)});
  I.u(4,'Escriba dos Mantras',3,3,4,[],'Consagração: compre 1 carta.',{consagracao:p=>compra(p)});
  I.u(5,'Elefante do Santuário',5,6,7,['esmagar'],'Consagração: cause 3 ao inimigo mais forte.',{consagracao:p=>ferir(p,3)});
  I.u(6,'Asha, Guardiã dos Votos',5,6,6,['lenda','robusto'],'Grito de Guerra: cure 3 da Capital. Ao oferecer, Barreira em Asha.',{lendaria:true,doLider:true,grito:AR_F.curar(3),aoOfertar:u=>AR.darKw(u,'barreira')});
  I.u(7,'Sentinela de Jade',4,5,5,['robusto'],'Consagração: +0/+2 permanente no aliado mais forte.',{consagracao:p=>{const u=forte(p.campo);if(u)AR.buff(u,0,2,false);}});
  I.t(8,'Voto da Alvorada',1,'Cure 3 da Capital. Consagração: cure 2.',u=>cura(dono(u),3),null,'rapida',{consagracao:p=>cura(p,2)});
  I.t(9,'Chama do Santuário',2,'Cause 3 de dano a um inimigo. Consagração: cause 1 ao inimigo mais forte.',AR_F.danoAlvo(3),{quem:'inimigo'},'rapida',{consagracao:p=>ferir(p,1)});
  I.t(10,'Voto de Proteção',2,'Conceda Barreira e +0/+1 nesta rodada a um aliado.',(u,a)=>{AR.darKw(a,'barreira');AR.buff(a,0,1);},{quem:'aliado'},'rapida');
  I.t(11,'Fonte de Lótus',3,'Cure 3 dos aliados e 2 da Capital.',u=>{const p=dono(u);p.campo.forEach(a=>AR.curar(a,3));cura(p,2);});
  I.t(12,'Chamado do Conselho',3,'Compre 2 cartas. Consagração: compre 1.',u=>compra(dono(u),2),null,'lenta',{consagracao:p=>compra(p)});
  I.r(13,'Altar de Pedra',3,'Ao começar rodada, se já ofereceu nesta partida, cure 1 da Capital.',(c,p,t)=>{if(t==='rodada'&&p.votos)cura(p,1);});
  I.t(14,'Incenso dos Juramentos',2,'Atordoe um inimigo. Consagração: atordoe o mais forte.',(u,a)=>AR.atordoar(a),{quem:'inimigo'},'lenta',{consagracao:p=>{const a=forte(AR.inimigos(p));if(a)AR.atordoar(a);}});
  I.t(15,'Luz das Lamparinas',3,'Dê +1/+1 aos aliados nesta rodada.',u=>dono(u).campo.forEach(a=>AR.buff(a,1,1)),null,'rapida');
  I.u(16,'Guardião Solar',7,8,8,['lenda','esmagar'],'Grito de Guerra: Barreira nos aliados se realizou 4 Oferendas.',{lendaria:true,grito:u=>{if(dono(u).votos>=4)dono(u).campo.forEach(a=>AR.darKw(a,'barreira'));}});
  I.t(17,'Grande Ritual da Harmonia',5,'Cure 5 da Capital; aliados ganham +2/+2 permanente.',u=>{const p=dono(u);cura(p,5);p.campo.forEach(a=>AR.buff(a,2,2,false));},null,'lenta',{ficha:true,climax:true,lendaria:true});
  const guia={nome:'Guia do Norte',custo:1,texto:'Reduza a viagem selecionada em uma rodada (retorno no mínimo na próxima rodada).',pode:podeAdiantar,efeito:p=>adiantar(p)};
  const C=conjunto('ca','Canadá','Exploradores da Aurora','#71c7e1','🌌','Ethan, Guardião do Norte',guia,{...guia,nome:'Guia da Aurora',custo:0,pode:p=>!!viagem(p),texto:guia.texto+' A unidade em viagem recebe +1/+1 permanente.',efeito:p=>adiantar(p,true)},4,[
    ['Primeira Trilha','Conclua 1 viagem.','Cure 2 da Capital.',p=>cura(p,2)],['Pinheiros','Conclua 2 viagens.','Compre 1 carta.',p=>compra(p)],['Pico Nevado','Conclua 3 viagens.','Barreira no aliado mais forte.',proteger],['Guia do Norte','Conclua 4 viagens.','Aliados recebem +1/+0 permanente.',p=>p.campo.forEach(u=>AR.buff(u,1,0,false))],['Aurora','Conclua 5 viagens.','Compre 1 carta.',p=>compra(p)],['Três Horizontes','Conclua 6 viagens e visite as 3 rotas.','Receba o Espírito.',null]
  ],['Uma vez por rodada, como ação, envie um aliado em Expedição; no máximo dois fora do campo. Não morrem e não podem atacar, bloquear nem ser alvo.','Floresta: 1 rodada, +1/+1 permanente. Montanhas: 2 rodadas, +2/+2 permanente e Esmagar. Tundra: 1 rodada, cura total e compra 1 carta.','Retorno no início da rodada, sem Grito de Guerra. Se não houver vaga, aguarda o próximo início de rodada. Oferenda Nacional: adianta uma viagem de duas rodadas.'],'Planeje as rotas e preserve espaço e defesa para colher retornos poderosos.',['Crônicas da Aurora','Espírito da Aurora']);
  C.u(0,'Explorador da Fronteira',1,2,3,[],'Ao retornar de viagem, +1/+0 permanente.',{aoRetornar:u=>AR.buff(u,1,0,false)});
  C.u(1,'Vigia do Pinhal',2,3,4,['vigia'],'Ao retornar, cure 1 da Capital.',{aoRetornar:u=>cura(dono(u),1)});
  C.u(2,'Caçadora Boreal',3,3,4,[],'Ao retornar, cause 2 ao inimigo mais forte.',{aoRetornar:u=>ferir(dono(u),2)});
  C.u(3,'Cartógrafa das Neves',2,2,4,[],'Grito de Guerra: adiante uma viagem, se possível.',{grito:u=>adiantar(dono(u))});
  C.u(4,'Lobo das Rochosas',3,4,4,['rapido'],'Ao retornar, +1/+0 permanente.',{aoRetornar:u=>AR.buff(u,1,0,false)});
  C.u(5,'Urso das Neves',4,4,6,['robusto'],'Ao retornar, receba Barreira.',{aoRetornar:u=>AR.darKw(u,'barreira')});
  C.u(6,'Ethan, Guardião do Norte',5,6,6,['lenda','vigia'],'Grito de Guerra: compre 1 carta. Ao retornar, +1/+1 permanente.',{lendaria:true,doLider:true,grito:AR_F.comprar(1),aoRetornar:u=>AR.buff(u,1,1,false)});
  C.u(7,'Guardião do Trenó',4,5,5,['robusto'],'Grito de Guerra: cure 2 da Capital.',{grito:AR_F.curar(2)});
  C.t(8,'Trilhas Seguras',1,'Cure 3 de um aliado.',(u,a)=>AR.curar(a,3),{quem:'aliado'},'rapida');
  C.t(9,'Cantil da Jornada',2,'Cure 3 da Capital e compre 1 carta.',u=>{const p=dono(u);cura(p,3);compra(p);});
  C.t(10,'Mapa de Inverno',2,'Adiante uma viagem e dê +0/+2 ao aliado mais forte nesta rodada.',u=>{const p=dono(u);adiantar(p);const a=forte(p.campo);if(a)AR.buff(a,0,2);});
  C.t(11,'Fogo do Acampamento',3,'Cure 2 de todos os aliados e 3 da Capital.',u=>{const p=dono(u);p.campo.forEach(a=>AR.curar(a,2));cura(p,3);});
  C.t(12,'Salto da Geleira',3,'Cause 4 a um inimigo.',AR_F.danoAlvo(4),{quem:'inimigo'},'rapida');
  C.r(13,'Abrigo da Aurora',3,'No início da rodada, havendo viajantes, cure 2 da Capital.',(c,p,t)=>{if(t==='rodada'&&p.expedicoes?.length)cura(p,2);});
  C.t(14,'Rota Silenciosa',2,'Conceda Elusivo e +1/+0 nesta rodada.',(u,a)=>{AR.darKw(a,'elusivo');AR.buff(a,1,0);},{quem:'aliado'},'rapida');
  C.t(15,'Sinal do Resgate',2,'Adiante a viagem selecionada e compre 1 carta.',u=>{const p=dono(u);adiantar(p);compra(p);});
  C.u(16,'Alce da Aurora',6,6,7,['lenda','esmagar'],'Ao retornar, +1/+1 permanente adicional até quatro vezes.',{lendaria:true,aoRetornar:u=>{if((u.retornos||0)<4){u.retornos=(u.retornos||0)+1;AR.buff(u,1,1,false);}}});
  C.u(17,'Espírito da Aurora',7,9,9,['lenda','esmagar','robusto'],'Grito de Guerra: cure 4 da Capital; outros aliados ganham +1/+1 permanente.',{ficha:true,climax:true,lendaria:true,grito:u=>{const p=dono(u);cura(p,4);p.campo.filter(a=>a!==u).forEach(a=>AR.buff(a,1,1,false));}});
  const comando={nome:'Reorganizar',custo:1,alvo:{quem:'aliado'},texto:'Atribua a função escolhida no painel a um aliado nesta rodada.',efeito:(p,u)=>atribuir(u,p.papelEscolhido||'vanguarda')};
  const V=conjunto('vn','Vietnã','A Rebelião dos Dragões','#68b98b','🐉','Minh, General do Dragão',comando,{...comando,nome:'Comando do Dragão',custo:0,texto:comando.texto+' Dê +1/+1 nesta rodada.',efeito:(p,u)=>{comando.efeito(p,u);AR.buff(u,1,1);}},3,[
    ['Primeiras Fileiras','Complete 1 formação.','Compre 1 carta.',p=>compra(p)],['Rebelião','Complete 2 formações.','Cure 2 da Capital.',p=>cura(p,2)],['General do Dragão','Complete 3 formações.','Aliados recebem +1/+0 permanente.',p=>p.campo.forEach(u=>AR.buff(u,1,0,false))],['União do Delta','Complete 4 formações.','Compre 2 cartas.',p=>compra(p,2)],['Estandarte','Complete 5 formações.','Receba o Estandarte.',null]
  ],['Selecione os atacantes na ordem de ataque. Vanguarda na primeira posição: +0/+2. Flanco imediatamente após Vanguarda: Golpe Rápido. Retaguarda imediatamente após Flanco: Esmagar.','Três funções consecutivas Vanguarda → Flanco → Retaguarda concedem +1/+0 aos atacantes uma vez por ataque, nesta rodada (+2/+1 da rodada 4 até a 7). Nessas rodadas, pares consecutivos Vanguarda → Flanco ou Flanco → Retaguarda sem formação completa também recebem +1/+1.','O líder permite alterar a função de um aliado por rodada. Oferenda Nacional: +1/+1 ao primeiro atacante no próximo ataque desta rodada.'],'Organize as fileiras e transforme guerreiros modestos numa ofensiva coordenada.',['A Marcha do Dragão','Estandarte do Dragão']);
  const rol=(papel,extra={})=>({papel,...extra});
  V.u(0,'Guardião do Bambu',1,2,2,[],'Vanguarda.',rol('vanguarda'));
  V.u(1,'Batedora do Delta',2,3,2,[],'Flanco.',rol('flanco'));
  V.u(2,'Arqueiro do Rio Vermelho',3,4,3,[],'Retaguarda.',rol('retaguarda'));
  V.u(3,'Lanceiro da Colina',2,3,3,['vigia'],'Vanguarda.',rol('vanguarda'));
  V.u(4,'Tamborileiro das Aldeias',3,3,4,[],'Flanco. Grito de Guerra: +1/+0 no aliado escolhido nesta rodada.',rol('flanco',{alvo:{quem:'aliado',outro:true,opcional:true},grito:(u,a)=>{if(a)AR.buff(a,1,0);}}));
  V.u(5,'Cavaleira de Jade',4,5,5,['robusto'],'Retaguarda.',rol('retaguarda'));
  V.u(6,'Minh, General do Dragão',5,5,6,['lenda'],'Função flexível: adapta-se às fileiras no ataque. Grito de Guerra: compre 1 carta.',rol('vanguarda',{flexivel:true,lendaria:true,doLider:true,grito:AR_F.comprar(1)}));
  V.u(7,'Capitã do Rio',4,5,4,['desafio'],'Flanco.',rol('flanco'));
  V.t(8,'Reorganizar as Fileiras',1,'Atribua a função escolhida no painel a um aliado nesta rodada e dê +1/+0.',(u,a)=>{atribuir(a,dono(u).papelEscolhido||'vanguarda');AR.buff(a,1,0);},{quem:'aliado'},'rapida');
  V.t(9,'Flecha da Selva',2,'Cause 3 de dano a um inimigo.',AR_F.danoAlvo(3),{quem:'inimigo'},'rapida');
  V.t(10,'Muralha de Bambu',2,'Dê +0/+3 a um aliado nesta rodada.',AR_F.buff(0,3),{quem:'aliado'},'rapida');
  V.t(11,'Marcha das Lanternas',3,'Dê +1/+1 aos aliados nesta rodada.',u=>dono(u).campo.forEach(a=>AR.buff(a,1,1)),null,'rapida');
  V.t(12,'Emboscada das Névoas',3,'Atordoe e cause 2 a um inimigo.',(u,a)=>{AR.atordoar(a);AR.dano(a,2,u);},{quem:'inimigo'},'lenta');
  V.r(13,'Tambor da União',3,'Ao declarar uma formação completa, cure 1 da Capital.',(c,p,t,d)=>{if(t==='ataque'&&d.p===p&&analise(d.atacantes).completa)cura(p,1);});
  V.t(14,'Pacto do Delta',2,'Compre 1 carta e cure 2 da Capital.',u=>{const p=dono(u);compra(p);cura(p,2);});
  V.t(15,'Onda de Lances',4,'Cause 2 a todos os inimigos.',u=>AR.inimigos(dono(u)).forEach(a=>AR.dano(a,2,u)));
  V.u(16,'Dragão Esmeralda',7,8,7,['lenda','esmagar'],'Retaguarda. Se atacar em formação completa, todos os atacantes recebem +1/+0 adicional nesta rodada.',rol('retaguarda',{lendaria:true,dragaoFormacao:true}));
  V.t(17,'Estandarte do Dragão',5,'Aliados ganham +2/+1 permanente e Golpe Rápido nesta rodada.',u=>dono(u).campo.forEach(a=>{AR.buff(a,2,1,false);AR.darKw(a,'rapido');}),null,'lenta',{ficha:true,climax:true,lendaria:true});
  return {rotas,papeis,papel,atribuir,analise,bonusFormacao,vidaFormacao,bonusPar,formacao,ordenar,oferenda,podeExpedicao,partir,retornar,adiantar,podeAdiantar};
})();
