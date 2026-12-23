/* Bahamas — a economia é única: cada Saque concede exatamente uma Moeda de Ouro. */
const Piratas = (() => {
  const nacao='BS', id='bs', dono=u=>AR.dono(u), moedas=p=>p.moedas||0;
  const ouro=(p,n=1)=>{if(p.deckId!==id||n<=0)return; p.moedas=moedas(p)+n;AR.log(p.nome+' recebe '+n+' Moeda(s) de Ouro · saldo '+p.moedas+'.','saga');};
  const pagar=(p,n)=>{if(moedas(p)<n)return false;p.moedas-=n;AR.log(p.nome+' gasta '+n+' Moeda(s) de Ouro · saldo '+p.moedas+'.','saga');return true;};
  // O ouro é o efeito principal; conceder Saquear é opcional, inclusive se a mesa estiver vazia.
  const alvo={quem:'aliado',opcional:true};
  const pilhagem={nome:'Moedas de Ouro',custo:1,alvo,texto:'Receba 1 Moeda de Ouro. Você pode conceder Saquear a um aliado nesta rodada.',efeito:(p,u)=>{ouro(p,1);if(u)AR.darKw(u,'saquear');}};
  AR_LIDERES.bs={id,nacao,nome:'Edward Teach, Barba Negra',icone:'🏴‍☠️',carta:'a_bs_teach',
    poder:pilhagem,poder2:{...pilhagem,nome:'Tesouro do Almirante',custo:0,texto:'Receba 1 Moeda de Ouro. Você pode conceder Saquear e +1/+0 a um aliado nesta rodada.',efeito:(p,u)=>{ouro(p,1);if(u){AR.darKw(u,'saquear');AR.buff(u,1,0);}}},
    ascensao:{evento:'saque',alvo:8,texto:'Realize 8 saques ou abordagens.'}};
  const marcos=[['A Bandeira Negra',1,'Cure 1 da Capital.',p=>AR.curarCapital(p,1)],['República de Nassau',3,'Compre 1 carta.',p=>AR.comprar(p,1)],['Frota dos Proscritos',5,'Invoque um Pirata Recruta.',p=>AR.invocar(p,'a_bs_recruta')],['Maldição dos Oceanos',7,'Aliados ganham +1/+0 permanente.',p=>AR.aliados(p).forEach(u=>AR.buff(u,1,0,false))],['Rei dos Piratas',10,'Receba o navio lendário.',undefined]].map(([nome,n,leiTexto,virada],i)=>({id:'bs'+i,nome,limiar:n,icone:'🪙',texto:'Realize '+n+' saques ou abordagens.',leiTexto,virada}));
  AR_SAGAS.bs={id,nacao,nome:'Os Sete Tesouros dos Mares',icone:'🪙',arte:'sg_bs',resumo:'Ouro conquistado em combate aproxima Nassau de sua frota lendária.',marcos,climaxNome:'Rei dos Piratas',climaxTexto:'Coloque Vingança da Rainha Ana na mão.',climax:p=>AR.paraMao(p,'a_bs_navio')};
  function saquear(u,tipo){
    const p=dono(u),rodada=AR.estado().rodada;
    if(p.deckId!==id||u.saqueRodada===rodada||!AR.temKw(u,tipo)||AR.estado().vencedor!==null)return false;
    u.saqueRodada=rodada;ouro(p);p.saques=(p.saques||0)+1;
    AR.log(u.d.nome+' · '+(tipo==='saquear'?'Saquear':'Abordagem')+' ('+p.saques+' no duelo).','saga');
    for(const m of marcos)if(p.saques>=m.limiar)AR.marco(p,m.id);
    return true;
  }
  const unit=(s,n,c,a,v,kw=[],x={})=>arUnidade({id:'a_bs_'+s,nacao,nome:n,custo:c,atk:a,vida:v,kw,icone:'🏴‍☠️',arte:'a_bs_'+s,...x});
  const tat=(s,n,c,velocidade,texto,efeito,alvo,extra={})=>arTatica({id:'a_bs_'+s,nacao,nome:n,custo:c,velocidade,texto,efeito,alvo,icone:'⚓',arte:'a_bs_'+s,...extra});
  unit('recruta','Pirata Recruta',1,3,4,['saquear']);
  unit('contrabandista','Contrabandista de Nassau',2,3,4,['saquear','elusivo'],{recurso:{tipo:'ouro',custo:1,beneficio:'comprar 1 carta'},texto:'Grito de Guerra opcional: gaste 1 moeda para comprar 1 carta.',grito:(u,a,n)=>{const p=dono(u);if(n===1&&pagar(p,1))AR.comprar(p,1);}});
  unit('bucaneiro','Bucaneiro do Caribe',2,4,4,['abordagem','desafio']);
  unit('anne','Anne Bonny',3,5,5,['saquear','lenda'],{recurso:{tipo:'ouro',custo:1,beneficio:'+1/+1 permanente'},texto:'Grito de Guerra opcional: gaste 1 moeda para +1/+1 permanente.',grito:(u,a,n)=>{if(n===1&&pagar(dono(u),1))AR.buff(u,1,1,false);}});
  unit('mary','Mary Read',3,4,5,['vigia','lenda'],{texto:'Grito de Guerra: dê Barreira a outro aliado.',alvo:{quem:'aliado',outro:true,opcional:true},grito:(u,a)=>{if(a)AR.darKw(a,'barreira');}});
  unit('canhoneiro','Canhoneiro do Caribe',4,6,5,[],{texto:'Grito de Guerra: cause 3 de dano a um inimigo.',alvo:{quem:'inimigo',opcional:true},grito:AR_F.danoAlvo(3)});
  unit('vane','Charles Vane',4,6,5,['abordagem','esmagar','lenda']);
  unit('jack','Calico Jack',5,6,6,['saquear','elusivo','lenda'],{texto:'Grito de Guerra: receba 1 moeda.',grito:u=>ouro(dono(u))});
  unit('amaldicoado','Capitão Amaldiçoado',5,7,7,['abordagem'],{recurso:{tipo:'ouro',custo:2,beneficio:'curar 4 da Capital'},texto:'Grito de Guerra opcional: gaste 2 moedas para curar 4 da Capital.',grito:(u,a,n)=>{if(n===2&&pagar(dono(u),2))AR.curarCapital(dono(u),4);}});
  unit('navio','Vingança da Rainha Ana',7,9,8,['saquear','abordagem','esmagar','lenda'],{lendaria:true,recurso:{tipo:'ouro',custo:5,variavel:true,beneficio:'1 de dano por moeda'},texto:'Grito de Guerra opcional: escolha gastar de 0 a 5 moedas; cause 1 de dano por moeda ao alvo.',alvo:{quem:'inimigo',opcional:true},grito:(u,a,n)=>{if(a&&n>0&&pagar(dono(u),n))AR.dano(a,n,u);}});
  unit('teach','Edward Teach, Terror dos Mares',5,6,6,['saquear','abordagem','lenda'],{lendaria:true,texto:'Grito de Guerra: receba 2 moedas.',grito:u=>ouro(dono(u),2)});
  tat('bandeira','Bandeira Negra',2,'lenta','Conceda Saquear aos aliados nesta rodada.',u=>AR.aliados(dono(u)).forEach(a=>AR.darKw(a,'saquear')));
  tat('canhoes','Disparo de Canhões',2,'rapida','Cause 3 de dano a um inimigo. Você pode gastar 1 moeda para causar 4.',(u,a,_,n)=>AR.dano(a,3+Number(n===1&&pagar(dono(u),1)),u),{quem:'inimigo'},{recurso:{tipo:'ouro',custo:1,beneficio:'causar 4 em vez de 3 de dano'}});
  tat('mapa','Mapa do Tesouro',1,'lenta','Receba 1 moeda e compre 1 carta.',u=>{ouro(dono(u));AR.comprar(dono(u),1);});
  tat('rum','Rum dos Marinheiros',1,'rapida','Cure 2 de um aliado.',(u,a)=>AR.curar(a,2),{quem:'aliado'});
  tat('motim','Motim no Convés',3,'lenta','Atordoe um inimigo; você pode gastar 2 moedas para causar 3 de dano também.',(u,a,_,n)=>{AR.atordoar(a);if(n===2&&pagar(dono(u),2))AR.dano(a,3,u);},{quem:'inimigo'},{recurso:{tipo:'ouro',custo:2,beneficio:'causar também 3 de dano'}});
  tat('bau','Baú Amaldiçoado',2,'lenta','Receba 3 moedas e sofra 2 de dano na Capital.',u=>{const p=dono(u);ouro(p,3);AR.danoCapital(p,2);});
  tat('codigo','Código dos Piratas',3,'rapida','Aliados ganham +1/+1 nesta rodada.',u=>AR.aliados(dono(u)).forEach(a=>AR.buff(a,1,1)));
  arContinua({id:'a_bs_porto',nacao,nome:'Porto de Nassau',custo:2,icone:'⚓',arte:'a_bs_porto',texto:'Ao começar cada rodada, receba 1 moeda.',ouvir:(c,p,t)=>{if(t==='rodada')ouro(p);}});
  arSegredo({id:'a_bs_emboscada',nacao,nome:'Emboscada da Enseada',custo:2,icone:'⚓',arte:'a_bs_emboscada',gatilho:'ataque',texto:'Quando o rival atacar, atordoe o atacante mais forte.',efeito:()=>{const a=maisForte(AR.estado().combate.pares.map(x=>x.a));if(a)AR.atordoar(a);}});
  AR_DECKS.bs={id,nacao,nome:'A República dos Piratas',lider:id,saga:id,herois:[],pais:{nome:'Bahamas',cor:'#c8a34f'},resumo:'Ataque, acumule Moedas de Ouro e financie as habilidades da tripulação de Nassau.',regras:['<b>Moedas de Ouro:</b> Receba uma moeda para gastar em habilidades piratas.','<b>Saquear:</b> ao causar dano de combate à Capital rival, inclusive pelo excedente de Esmagar, receba exatamente uma Moeda de Ouro.','<b>Abordagem:</b> ao destruir um bloqueador e sobreviver, receba uma Moeda de Ouro. Cada unidade ganha no máximo uma moeda por combate/rodada por essas habilidades.','Moedas são um recurso separado da Influência. As cartas que indicam um gasto utilizam o ouro automaticamente, se houver saldo. Não existem recompensas aleatórias de saque.','A saga conta saques e abordagens, não moedas concedidas por cartas. A ascensão de Barba Negra exige 8.'],estrategia:{plano:'Faça pressão com a tripulação e preserve ouro para canhões e o navio.',passos:[['Abertura','Recrutas e bucaneiros.'],['Meio','Use ouro em compras e controle de campo.'],['Final','Vingança da Rainha Ana rompe a defesa.']],chave:['a_bs_recruta','a_bs_canhoes','a_bs_navio'],cuidado:['Bloqueios que absorvem todo o dano impedem Saquear. Use Esmagar para fazer o excedente atingir a Capital ou Abordagem para derrubar bloqueadores.']},cartas:[['recruta',3],['contrabandista',3],['bucaneiro',3],['anne',1],['mary',1],['canhoneiro',1],['vane',1],['jack',1],['amaldicoado',1],['navio',1],['bandeira',3],['canhoes',3],['mapa',3],['rum',2],['motim',2],['bau',2],['codigo',2],['porto',2],['emboscada',1],['sup_7',2],['sup_8',2]].map(([s,n])=>['a_bs_'+s,n])};
  return {ouro,pagar,saquear};
})();



