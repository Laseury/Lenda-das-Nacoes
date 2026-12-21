const fs=require('fs');
function edit(f,fn){let s=fs.readFileSync(f,'utf8');fs.writeFileSync(f,fn(s));}
function rep(s,a,b){if(!s.includes(a))throw Error('Não encontrado: '+a.slice(0,90));return s.replace(a,b);}
for(const f of ['index.html','treinamento.html'])edit(f,s=>rep(s,'<script src="js/arena/dados/conferir.js"></script>','<script src="js/arena/dados/bahamas.js?v=19"></script>\n<script src="js/arena/dados/suportes.js?v=19"></script>\n<script src="js/arena/dados/editor.js?v=19"></script>\n<script src="js/arena/dados/conferir.js"></script>').replace(/(js\/arena\/(?:motor|ia|mesa|mapa)\.js)(?:\?v=\d+)?/g,'$1?v=19'));
edit('js/arena/dados/base.js',s=>rep(s,'const AR_KW = {',"const AR_KW = {\n  saquear: {nome:'Saquear',icone:'🪙',texto:'Ao causar dano direto à Capital inimiga, receba 1 Moeda de Ouro. Uma vez por unidade por rodada.'},\n  abordagem: {nome:'Abordagem',icone:'⚓',texto:'Ao destruir um bloqueador e sobreviver, receba 1 Moeda de Ouro. Compartilha o limite de Saquear.'},"));
edit('js/arena/motor.js',s=>{
s=rep(s,'for (const x of C.pares) trocarGolpes(x,def,api.dano,api.danoCapital,api.vida);',`const saques = [];
    for (const x of C.pares) trocarGolpes(x,def,api.dano,(p,n,fonte)=>{
      const antes=p.capital;api.danoCapital(p,n,fonte);
      if(!x.b && !x.bloqueado && antes>p.capital && api.temKw(fonte,'saquear'))saques.push([fonte,'saquear']);
    },api.vida);`);
s=rep(s,'const duelo=resumo.pares[0];',`for(const x of resumo.pares)if(x.b && x.bMorre && !x.aMorre && api.noCampo(x.a) && api.temKw(x.a,'abordagem'))saques.push([x.a,'abordagem']);
    const duelo=resumo.pares[0];`);
s=rep(s,"evento('combate', resumo);","for(const [u,tipo] of saques){if(Piratas.saquear(u,tipo))progresso(api.dono(u),'saque');}\n    evento('combate', resumo);");
s=rep(s,'uid = 1;\n    api.rand','for(const [i,id] of [deckA,deckB].entries())if(opcoes.listas?.[i]!=null&&!AR_EDITOR.validar(id,opcoes.listas[i]).ok)throw Error("Deck personalizado inválido: "+id);\n    uid = 1;\n    api.rand');
s=rep(s,'const D = AR_DECKS[id];\n      const p = { i,','const D = AR_DECKS[id], lista=opcoes.listas?.[i]||D.cartas;\n      const p = { moedas:0,saques:0, i,');
s=rep(s,'(D.herois || []).map(h => [h, { nivel: 1, prog: 0 }])','(opcoes.listas?.[i] ? [...new Set([...lista.map(x=>x[0]).filter(h=>AR_HEROIS[h]),...(D.campeao?[D.campeao].filter(h=>AR_HEROIS[h]):[])])] : (D.herois || [])).map(h => [h, { nivel: 1, prog: 0 }])');
s=rep(s,'of D.cartas) for (let k = 0; k < n; k++) p.deck.push','of lista) for (let k = 0; k < n; k++) p.deck.push');
s=rep(s,'[p.tracos,p.tinta,','[p.moedas,p.saques,p.tracos,p.tinta,');
return s;});
edit('js/arena/ia.js',s=>rep(s,"mx:estilo('Arriscar com oferendas',.25,0,2,-2,2,.5,8)","mx:estilo('Arriscar com oferendas',.25,0,2,-2,2,.5,8),\n    bs:estilo('Saquear e financiar a tripulação',.28,.16,3,-1,1,.65,18)").replace("const danoDe = (p, id) => typeof DANO[id] === 'function' ? DANO[id](p) : DANO[id];","const danoDe = (p, id) => typeof DANO[id] === 'function' ? DANO[id](p) : DANO[id] || AR_CARTAS[id]?.danoSuporte;").replace('const DANO = {','const DANO = { a_bs_canhoes: p=>3+Number(p.moedas>0), a_bs_canhoneiro:2,'));
edit('js/arena/mapa.js',s=>rep(s,'const PAISES = {','const PAISES = {\n    bs: { areas: [[[-79,27],[-77,27],[-75,24],[-74,22],[-76,23],[-78,25]].map(proj)], med: [-40,20] },'));
edit('js/arena/mesa.js',s=>{
s=rep(s,'const BAND = {','const BAND = {\n    BS: \'<path fill="#00abc9" d="M0 0h30v21H0z"/><path fill="#fae04c" d="M0 7h30v7H0z"/><path fill="#111" d="M0 0l12 10.5L0 21z"/>\',');
s=rep(s,"+ '<div class=\"ar-contadores\">' + chipsHeroi(p)","+ '<div class=\"ar-contadores\">' + chipsHeroi(p) + (p.deckId==='bs' ? `<span class=\"ar-contador ouro\" title=\"Moedas disponíveis · Saques e abordagens realizados\">🪙 ${p.moedas||0} · ⚓ ${p.saques||0}</span>` : '')");
return s;});
