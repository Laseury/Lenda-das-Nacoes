function arAmbiente(esc,nomePais,bandeira,cena){
  const $=s=>document.querySelector(s);
  const volume=$('#ar-volume'), percentual=$('#ar-percentual');
  volume.value=Som.trilha.volume;
  percentual.value=volume.value+'%';
  volume.oninput=()=>{Som.trilha.definir(volume.value);percentual.value=volume.value+'%';};
  const paises={
    BR:['mata','✦','Verde da Amazônia'],JP:['templo','✿','Templo das cerejeiras'],RU:['neve','❄','Fortaleza de gelo'],
    BS:['nuvens','⚓','Porto de Nassau'],KR:['dragao','墨','Palácio de Joseon'],NL:['nuvens','⚓','Canais de Amsterdã'],MX:['chama','✥','Caminho de Mictlán'],
    EG:['areia','☥','Templo de Rá'],MN:['estepe','➶','Ventos da estepe'],IE:['ruinas','᚛','Pedras de Éire'],
    TH:['chama','✧','Ringue de Bangkok'],AU:['opala','◇','Vale das Opalas'],MA:['bazar','✵','Caravana do Atlas'],
    GR:['nuvens','ϟ','Monte Olimpo'],CN:['dragao','龍','Palácio imperial'],TR:['ruinas','☽','Castelo de Drácula'],
    PE:['mata','☀','Terra do Sol'],PG:['mata','❧','Floresta primordial'],RM:['chama','⚜','Fórum romano'],
    NO:['neve','ᚱ','Fiordes do norte'],ES:['templo','✹','Pátio real'],PT:['nuvens','⚓','Costa atlântica'],OE:['areia','✯','Fronteira do oeste']
  };
  function ornamento(n){
    const [modo,sinal]=paises[n]||paises.PG;
    return `<span class="ar-terra ${modo}"><i></i><i></i><b>${sinal}</b><b>${sinal}</b></span>`;
  }
  function territorio(el,p,g){
    const nivel=Math.min(8,p.divida||0);
    el.style.setProperty('--agua',((g.mare||0)*14)+'%');
    el.style.setProperty('--assombro',nivel/8);
    el.style.setProperty('--sol',Math.max(8,88-g.rodada*8)+'%');
    el.dataset.aurora=g.rodada>=10?'sim':'nao';
    el.dataset.tinta=[...(p.tracos||'')].map(s=>({F:'불',A:'물',V:'바람',T:'흙',L:'빛',S:'그늘'})[s]).join('  ');
    el.dataset.noite=g.noite?'sim':'nao';
    el.dataset.avaria=p.capital<=5?'fogo':p.capital<=12?'fumaca':'';
  }
  function clima(g){
    const el=$('#ar-atmosfera'),id=g.mundo?.id||'',noite=g.noite||id==='eclipse'||id==='lua';
    const chave=id+'-'+!!noite;
    if(el.dataset.chave===chave)return;
    el.dataset.chave=chave;
    el.className=id+(noite?' anoiteceu':'');
    const n={tempestade:42,inverno:26,ventos:24,renascimento:17,paz:12,ouro:17,festival:20,feira:14,torneio:20,conhecimento:16,revolta:24,reis:18,convergencia:24,despertar:22}[id]||0;
    el.innerHTML=(noite?'<span class="ar-luar"></span>':'')+Array.from({length:n},(_,i)=>
      `<i style="--x:${(i*37)%101}%;--atraso:-${i*0.47}s;--dur:${(id==='tempestade' ? .65 : 4)*(1+i%5*.17)}s"></i>`).join('');
  }
  const sons={entrar:'invocar',morte:'destruir',comprouDeck:'compra',segredo:'armadilha',ataque:'ataque',
    golpes:'ataque',dano:'dano',cura:'cura',gelo:'banir',ganhaBarreira:'efeito',barreira:'efeito',
    mundo:'magia',rodada:'turno',tatica:'magia',poder:'magia',evolucao:'extra',climax:'extra',
    gaeRevela:'extra',equipar:'extra',heroi:'extra',reviver:'invocar',compra:'moeda'};
  const campos={comprouDeck:'Compras do deck',compra:'Compras no mercado',entrar:'Unidades invocadas',
    evolucao:'Evoluções',reviver:'Ressurreições',tatica:'Táticas jogadas',segredo:'Segredos ativados',
    contra:'Contramedidas',poder:'Poderes do líder',ataque:'Ofensivas',atacantes:'Atacantes enviados',bloqueios:'Bloqueios',
    dano:'Dano sofrido pelas unidades',perda:'Dano sofrido pela Capital',cura:'Vida recuperada pelas unidades',
    recuperou:'Vida recuperada pela Capital',barreira:'Golpes anulados por Barreira',morte:'Unidades perdidas',
    capitulo:'Capítulos concluídos',climax:'Clímax alcançados',capital:'Vida final da Capital',restam:'Cartas restantes no deck'};
  let placar,inicio,fim,ultimos;
  function iniciar(){
    inicio=Date.now();fim=null;ultimos={};
    placar=[{},{}];
  }
  function observar(tipo,d,eu,assistindo,ativo){
    if(!placar || fim!==null)return;
    if(tipo==='fim'){
      fim=Date.now();Som.trilha.tema(null);
      if(d.vencedor>=0 && ativo)Som.tocar(assistindo||eu===d.vencedor?'vitoria':'derrota');
      return;
    }
    const i=d.u?.dono??d.p?.i;
    if(tipo==='poder' && d.P.especial)tipo=d.P.nome==='Contramedida'?'contra':'lanca';
    const som=tipo==='contra'?'armadilha':tipo==='lanca'?'extra':tipo==='capital'?(d.n>0?'cura':'dano'):sons[tipo];
    if(som && ativo && !document.hidden && Date.now()-(ultimos[som]||0)>155){
      Som.tocar(som);ultimos[som]=Date.now();
    }
    function somar(j,k,n=1){const l=placar[j];if(l)l[k]=(l[k]||0)+n;}
    if(tipo==='capital')somar(i,d.n>0?'recuperou':'perda',Math.abs(d.n));
    else if(tipo==='golpes')for(const x of d.pares){if(x.b||x.bloqueado)somar(1-x.a.dono,'bloqueios');}
    else if(Object.hasOwn(campos,tipo))somar(i,tipo,tipo==='dano'||tipo==='cura'?d.n:1);
    if(tipo==='ataque')somar(i,'atacantes',d.quantidade);
  }
  function resumo(g,eu,titulo){
    const v=g.jog[g.vencedor],ordem=[g.jog[eu],g.jog[1-eu]];
    const segundos=Math.max(0,Math.floor(((fim??Date.now())-inicio)/1000));
    const tempo=Math.floor(segundos/60)+'m '+String(segundos%60).padStart(2,'0')+'s';
    const linhas=Object.entries(campos).map(([k,rotulo])=>{
      const valores=ordem.map(p=>k==='capital'?Math.max(0,p.capital):k==='restam'?p.deck.length:placar[p.i][k]||0);
      return `<tr><td>${valores[0]}</td><th scope="row">${rotulo}</th><td>${valores[1]}</td></tr>`;
    }).join('');
    const lado=p=>`<th scope="col">${bandeira(p.nacao)} ${esc(nomePais(p.deckId))}<small>${esc(p.nome)}</small></th>`;
    return `<header class="ar-laureis" style="background-image:linear-gradient(0deg,#06151bf5,#06151b44),url('${cena(v.deckId)}')">
      ${ornamento(v.nacao)}<small>${bandeira(v.nacao)} ${esc(nomePais(v.deckId))} · ${esc(AR_DECKS[v.deckId].nome)}</small>
      <h2>${esc(titulo)}</h2><p>${esc(g.motivo)}</p><strong>${g.rodada} ${g.rodada===1?'rodada':'rodadas'} · ${tempo}</strong></header>
      <div class="ar-balanco" tabindex="0"><table aria-label="Estatísticas do duelo"><thead><tr>${lado(ordem[0])}<th scope="col">Estatísticas</th>${lado(ordem[1])}</tr></thead><tbody>${linhas}</tbody></table></div>`;
  }
  function invocacao(u,p){
    const d=u.d;
    const classe=d.campeao||d.heroi?.base==='a_th_arun'?'Campeão':d.heroi?'Herói':d.lendaria||d.kw?.includes('lenda')?'Lendário':'';
    if(!classe || d.climax)return null;
    return {tipo:'invocacao',p,d,classe,atk:AR.atk(u),vida:AR.vida(u)};
  }
  const falas={
    BS:'A maré levará nossa bandeira a novos mares.',KR:'O céu ainda guarda um último verso.',NL:'A cidade flutua enquanto giram os moinhos.',MX:'Nossos nomes viverão na memória dos filhos.',
    BR:'Cada voz da mata luta conosco.',JP:'Um só corte decide esta noite.',RU:'O inverno conhece nossos nomes.',
    EG:'O Nilo guardará a nossa história.',MN:'O horizonte é só o começo.',IE:'Que a lança encontre seu destino.',
    TH:'De pé até o último golpe.',AU:'A luz se parte. A pedra resiste.',MA:'O Atlas guarda mais uma passagem.',
    GR:'Que o Olimpo testemunhe.',CN:'Os portões continuam de pé.',TR:'A noite ainda é nossa.',PE:'O Sol voltou à cordilheira.',
    PG:'Antes das fronteiras, éramos um.',RM:'A águia volta a Roma.',NO:'As sagas vão lembrar este dia.',
    ES:'Ouçam as cordas da vitória.',PT:'Há terra além da tempestade.',OE:'A poeira baixou. Ficamos de pé.'
  };
  function desfecho(p){
    const el=document.createElement('div');
    el.className='ar-vfx ar-desfecho';
    el.style.backgroundImage="linear-gradient(90deg,#030c15ee,#07121b77,#030c15ee),url('"+cena(p.deckId)+"')";
    el.innerHTML=ornamento(p.nacao)+'<small>'+esc(p.lider.d.nome)+' · '+esc(nomePais(p.deckId))+'</small><strong>“'+esc(falas[p.nacao]||'A vitória é nossa.')+'”</strong>';
    $('#ar-jogo').append(el);
    setTimeout(()=>el.remove(),1500);
  }
  function cartaz(c){
    const {p,d,classe}=c;
    return `<div class="ar-chamado n-${p.nacao}" style="background-image:linear-gradient(0deg,#06151b 1%,transparent 68%),url('arte/${d.arte}.jpg')">
      ${ornamento(p.nacao)}<small>${esc(classe)} · ${esc(nomePais(p.deckId))}</small>
      <strong>${esc(d.nome)}</strong><span>⚔ ${c.atk}　♥ ${c.vida}</span></div>`;
  }
  return {territorio,iniciar,desfecho,observar,resumo,clima,ornamento,invocacao,cartaz};
}
