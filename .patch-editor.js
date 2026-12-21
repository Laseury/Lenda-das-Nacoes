const fs=require('fs');
function edit(f,fn){let s=fs.readFileSync(f,'utf8');fs.writeFileSync(f,fn(s));}
function rep(s,a,b){if(!s.includes(a))throw Error('Não encontrado: '+a.slice(0,90));return s.replace(a,b);}
edit('index.html',s=>rep(rep(s,'<script src="js/arena/mesa.js?v=19"></script>','<script src="js/arena/editor-ui.js?v=19"></script>\n<script src="js/arena/mesa.js?v=19"></script>'),'<link rel="stylesheet" href="css/conquista.css">','<link rel="stylesheet" href="css/conquista.css">\n<link rel="stylesheet" href="css/editor-arena.css?v=19">'));
edit('js/arena/mesa.js',s=>{
s=rep(s,'const VERSAO = 6;','const VERSAO = 7;');
s=rep(s,"const blocoModo = `<div class=\"ar-bloco\"><span>Modo</span>","const blocoModo = (campanha?'':AR_EDITOR_UI.bloco(E.minha)) + `<div class=\"ar-bloco\"><span>Modo</span>");
s=rep(s,'deck: E.minha, jogo: ON.jogo','deck: E.minha, lista: AR_EDITOR_UI.listas(E.minha), jogo: ON.jogo');
s=rep(s,"const dr = ON.outro.presence.deck;","const dr = ON.outro.presence.deck;\n    const outro=ON.outro.presence.lista;\n    if(outro!=null&&!AR_EDITOR.validar(dr,outro).ok){toast('O deck personalizado do rival é inválido.');return;}");
s=rep(s,"decks: [E.minha, AR_DECKS[dr] ? dr : 'br']","decks: [E.minha, AR_DECKS[dr] ? dr : 'br'], listas:[AR_EDITOR_UI.listas(E.minha),outro||null]");
s=rep(s,'function comecarOnline(ini, lugarMeu) {','function comecarOnline(ini, lugarMeu) {\n    if(ini.listas && (!Array.isArray(ini.listas)||ini.listas.length!==2||ini.listas.some((l,i)=>l!=null&&!AR_EDITOR.validar(ini.decks[i],l).ok))){toast("Lista de deck inválida.");return;}');
s=rep(s,'semente: ini.semente, online:', 'semente: ini.semente, listas:ini.listas, online:');
s=rep(s,"ia: [true, true] } : { nomes: ['Você', 'CPU'], ia: [false, true], expedicao:campanha?.etapa() }","ia: [true, true], listas:[AR_EDITOR_UI.listas(E.minha),AR_EDITOR.construir(rival,'equilibrado')] } : { nomes: ['Você', 'CPU'], ia: [false, true], expedicao:campanha?.etapa(), listas:campanha?undefined:[AR_EDITOR_UI.listas(E.minha),E.nivel==='normal'?null:AR_EDITOR.construir(rival,['ofensivo','equilibrado','controle'][Math.floor(Math.random()*3)])] }");
s=rep(s,"if (k === 'modo') {","if (k === 'editor-arena') { AR_EDITOR_UI.abrir(E.minha,()=>{renderInicio();if(ON.sala)publicarSala();}); return; }\n        if (k === 'deck-original') { AR_EDITOR_UI.selecionar(E.minha,'');renderInicio();if(ON.sala)publicarSala();return; }\n        if (k === 'modo') {");
return s;});

