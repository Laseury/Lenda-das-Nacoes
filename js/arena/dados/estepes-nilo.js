/* Duas nações com relógios opostos. Os números seguem a ordem das ilustrações. */
(() => {
  function colecao(id,nome,pais,cor,icone,lider,poder,poder2,saga,guia) {
    const nacao = id.toUpperCase();
    const carta = i => 'a_' + id + '_' + i;
    const base = (i,nome,custo) => ({id:carta(i),arte:carta(i),nome,custo,nacao,icone});
    AR_DECKS[id] = {id,nome,nacao,pais:{nome:pais,cor},lider:id,saga:id,herois:[],
      cartas:Array.from({length:14},(_,i)=>[carta(i),i===6||i===13?2:3]),...guia};
    AR_LIDERES[id] = {id,nacao,icone,nome:lider,carta:carta(6),poder,poder2,
      ascensao:{evento:'saga',alvo:3,texto:'Complete 3 capítulos.'}};
    AR_SAGAS[id] = {id,nacao,icone,arte:'sg_'+id,...saga};
    return {
      tropa(i,nome,custo,atk,vida,kw,texto,grito) { arUnidade({...base(i,nome,custo),atk,vida,kw,texto,grito,...(id==='eg'?{ataqueAPartir:10,bonusAurora:1,texto:'A partir da rodada 10, ganha +1 de Ataque e pode atacar. '+(texto||'')}: {})}); },
      tatica(i,nome,custo,texto,efeito,extra={}) { arTatica({...base(i,nome,custo),velocidade:'lenta',texto,efeito,...extra}); },
      fortaleza(i,nome,custo,texto,extra) { arContinua({...base(i,nome,custo),texto,...extra}); },
      segredo(nome,custo,texto,efeito) { arSegredo({...base(13,nome,custo),texto,gatilho:'ataque',efeito}); }
    };
  }
  const ofensiva = n => ({nome:n===2?'Galope':'Galope imperial',custo:1,alvo:{quem:'aliado'},
    texto:'Dê +'+n+' de ataque e Esmagar a um aliado nesta rodada.',
    efeito:(p,u)=>{AR.buff(u,n,0,true); AR.darKw(u,'esmagar');}});
  const carga = (p,n) => AR.aliados(p).forEach(u=>AR.buff(u,n,0,true));
  const flechas = (p,n) => AR.danoCapital(AR.oponente(p),n);
  const mn = colecao('mn','Cavalaria das Estepes','Mongólia','#ad382a','🏹','Sarnai',ofensiva(2),ofensiva(3),{
    nome:'A marcha dos tümen',resumo:'Conte cada cavaleiro enviado ao ataque, mesmo quando bloqueado.',
    marcos:[1,3,6,9].map((n,i)=>({id:'mn'+i,nome:['Batedores','Vanguarda','Cerco','Última carga'][i],icone:'🏹',
      texto:'Acumule '+n+' participações em ataques.',leiTexto:i===3?'Dispare a salva final.':'Compre 1 carta.',
      virada:i===3?undefined:p=>AR.comprar(p,1)})),
    ouvir(p,t,d) {
      if(t!=='ataque'||d.p!==p)return;
      p.cavaleiros=(p.cavaleiros||0)+d.atacantes.length;
      [1,3,6,9].forEach((n,i)=>{if(p.cavaleiros>=n)AR.marco(p,'mn'+i);});
    },
    climaxNome:'Salva do horizonte',climaxTexto:'Cause 5 de dano à Capital rival.',climax:p=>flechas(p,5)
  },{
    resumo:'Aggro. Abra com cavaleiros baratos, ataque em grupo e termine a partida com flechas sobre a Capital.',
    regras:['Cada atacante conta para a Saga. Três atacantes de uma vez valem três participações.','Galope ajuda um cavaleiro a atravessar um bloqueio com Esmagar.'],
    estrategia:{plano:'Ataque antes que o rival consiga montar a defesa.',passos:[['Abertura','Jogue Batedores e Arqueiros.'],['Carga','Combine o Estandarte com o Galope.'],['Final','Use o Poente mesmo se o campo estiver bloqueado.']],chave:['a_mn_0','a_mn_5','a_mn_10'],cuidado:['Guarde reforços contra dano em área.']}
  });
  mn.tropa(0,'Batedor do Orkhon',1,2,1,['imprudente']);
  mn.tropa(1,'Arqueira a Cavalo',2,3,3,['rapido']);
  mn.tropa(2,'Falcoeiro de Altai',2,2,2,['elusivo']);
  mn.tropa(3,'Manada do Gobi',1,2,2,[]);
  mn.tropa(4,'Lanceiro da Guarda',3,4,3,['esmagar']);
  mn.tropa(5,'Estandarte de Crina',3,3,3,[],'Grito de Guerra: aliados ganham +1 de ataque nesta rodada.',u=>carga(AR.dono(u),1));
  mn.tropa(6,'Sarnai, Flecha do Oriente',4,4,4,['lenda','rapido'],'Grito de Guerra: cause 1 de dano à Capital rival por aliado, incluindo Sarnai.',u=>flechas(AR.dono(u),AR.aliados(AR.dono(u)).length));
  mn.tatica(7,'Flechas Gêmeas',2,'Cause 3 de dano a um inimigo.',AR_F.danoAlvo(3),{velocidade:'rapida',alvo:{quem:'inimigo'}});
  mn.tatica(8,'Trovão dos Cascos',1,'Dê +3 de ataque e Esmagar a um aliado nesta rodada.',(u,a)=>ofensiva(3).efeito(AR.dono(u),a),{alvo:{quem:'aliado'}});
  mn.tatica(9,'Trompa das Estepes',3,'Aliados ganham +2 de ataque nesta rodada.',u=>carga(AR.dono(u),2));
  mn.tatica(10,'Carga ao Poente',3,'Cause 4 de dano à Capital rival.',u=>flechas(AR.dono(u),4));
  mn.tatica(11,'Cavalos de Reserva',2,'Invoque dois Batedores do Orkhon.',u=>{for(let i=0;i<2;i++)AR.invocar(AR.dono(u),'a_mn_0');});
  mn.tatica(12,'Aljava de Couro',2,'Compre 2 cartas.',u=>AR.comprar(AR.dono(u),2));
  mn.fortaleza(13,'Passo dos Ventos',3,'Seus aliados têm +1 de ataque.',{auraAtk:()=>1});

  const guarda = n => ({nome:n===1?'Águas do Nilo':'Cheia do Nilo',custo:2,texto:'Cure '+n+' da Capital.',efeito:p=>AR.curarCapital(p,n)});
  const eg = colecao('eg','A Décima Aurora','Egito','#147d86','☀️','Merit',guarda(1),guarda(2),{
    nome:'O ciclo de Rá',resumo:'Resista até a rodada 10 para liberar as Barcas Solares.',
    marcos:[3,5,7,10].map((n,i)=>({id:'eg'+i,nome:['Semeadura','Cheia','Colheita','Aurora'][i],icone:'☀️',
      texto:'Alcance a rodada '+n+'.',leiTexto:i===3?'Receba duas Barcas Solares.':'Cure 1 da Capital.',
      virada:i===3?undefined:p=>AR.curarCapital(p,1)})),
    ouvir(p,t) {
      if(t==='rodada') [3,5,7,10].forEach((n,i)=>{if(AR.estado().rodada>=n)AR.marco(p,'eg'+i);});
    },
    climaxNome:'Travessia de Rá',climaxTexto:'Crie duas Barcas Solares na mão. Só podem ser usadas a partir da rodada 10.',
    climax(p){for(let i=0;i<2;i++)AR.paraMao(p,'a_eg_10');}
  },{
    resumo:'Controle. Atordoe atacantes e proteja a Capital até a décima rodada. Finalize com as Barcas Solares de Rá.',
    regras:['Até o fim da rodada 9, as unidades egípcias só podem defender. A partir da rodada 10 recebem +1 de Ataque.','As Barcas ficam bloqueadas até a rodada 10, mesmo se o Fôlego adiantar a Saga.','Cada Barca custa 4. Lance apenas uma por rodada, mesmo que seja anulada.'],
    estrategia:{plano:'Ganhe tempo para a Travessia de Rá.',passos:[['Rodadas 1–3','Defenda com sentinelas.'],['Rodadas 4–9','Use a Cheia contra grupos e guarde dois espaços livres na mão.'],['Rodada 10','Combine a Barca com ataques. Guarde a segunda para a próxima rodada.']],chave:['a_eg_7','a_eg_13','a_eg_10'],cuidado:['Barcas ocupam espaço na mão. Evite manter várias na abertura.']}
  });
  eg.tropa(0,'Porteiro de Karnak',1,1,2,['vigia']);
  eg.tropa(1,'Guarda de Tebas',2,1,2,['vigia']);
  eg.tropa(2,'Escriba de Mênfis',2,1,2,[],'Grito de Guerra: compre 1 carta.',u=>AR.comprar(AR.dono(u),1));
  eg.tropa(3,'Sacerdotisa de Ísis',3,1,4,[],'Grito de Guerra: cure 2 da Capital.',u=>AR.curarCapital(AR.dono(u),2));
  eg.tropa(4,'Sentinela de Sobek',4,2,4,['vigia']);
  eg.tropa(5,'Esfinge de Gizé',5,2,5,['vigia'],'Grito de Guerra: atordoe o inimigo mais forte.',u=>{const a=maisForte(AR.inimigos(AR.dono(u)));if(a)AR.atordoar(a);});
  eg.tropa(6,'Merit, Senhora das Duas Terras',6,2,7,['lenda','barreira'],'Grito de Guerra: atordoe todos os inimigos e compre 1 carta.',u=>{const p=AR.dono(u);AR.inimigos(p).forEach(a=>AR.atordoar(a));AR.comprar(p,1);});
  eg.tatica(7,'Cheia do Nilo',6,'Cause 4 de dano a cada inimigo.',u=>[...AR.inimigos(AR.dono(u))].forEach(a=>AR.dano(a,4,null)));
  eg.tatica(8,'Areias do Tempo',2,'Atordoe um inimigo e compre 1 carta.',(u,a)=>{AR.atordoar(a);AR.comprar(AR.dono(u),1);},{alvo:{quem:'inimigo'}});
  eg.tatica(9,'Decreto do Faraó',4,'Cause 5 de dano a um inimigo.',AR_F.danoAlvo(5),{velocidade:'rapida',alvo:{quem:'inimigo'}});
  eg.tatica(10,'Barca Solar de Rá',4,'A partir da rodada 10, cause 7 de dano à Capital rival. Só uma Barca por rodada, mesmo se anulada.',u=>AR.danoCapital(AR.oponente(AR.dono(u)),7),{umaPorRodada:true,pode:()=>AR.estado().rodada>=10});
  eg.tatica(11,'Lótus Azul',3,'Cure 2 da Capital e compre 1 carta.',u=>{const p=AR.dono(u);AR.curarCapital(p,2);AR.comprar(p,1);});
  eg.fortaleza(12,'Muralhas de Edfu',5,'Reduza em 1 o dano de cada golpe de unidade contra sua Capital.',{escudoCapital:()=>1});
  eg.segredo('Tempestade de Areia',4,'Quando o rival atacar, atordoe os dois atacantes de maior ataque.',()=>AR.estado().combate.pares.map(x=>x.a).sort((a,b)=>AR.atk(b)-AR.atk(a)).slice(0,2).forEach(a=>AR.atordoar(a)));
})();
