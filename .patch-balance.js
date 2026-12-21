const fs=require('fs');
function edit(f,fn){let s=fs.readFileSync(f,'utf8');fs.writeFileSync(f,fn(s));}
edit('js/arena/dados/bahamas.js',s=>s
.replace("Recruta',1,2,2","Recruta',1,3,3")
.replace("Nassau',2,2,3","Nassau',2,3,4")
.replace("Caribe',2,3,2","Caribe',2,4,3")
.replace("Bonny',3,3,3","Bonny',3,4,5")
.replace("Read',3,2,4","Read',3,4,5")
.replace("Caribe',4,4,3","Caribe',4,5,5")
.replace("Vane',4,5,3","Vane',4,6,5")
.replace("Jack',5,4,5","Jack',5,6,6")
.replace("Amaldiçoado',6,6,5","Amaldiçoado',6,7,7")
.replace("Ana',8,7,6","Ana',8,9,8")
.replace("Mares',5,5,5","Mares',5,6,6")
.replace("custo:2,alvo,texto:'Conceda Saquear","custo:1,alvo,texto:'Conceda Saquear")
.replace("nome:'Pilhagem do Almirante',custo:1","nome:'Pilhagem do Almirante',custo:0"));
edit('js/arena/dados/suportes.js',s=>s.replace('arUnidade({...d,atk,vida,kw:kws,texto','arUnidade({...d,atk:atk+(id===\'bs\'?1:0),vida:vida+(id===\'bs\'?1:0),kw:kws,texto'));
edit('js/arena/ia.js',s=>s.replaceAll(/DANO\[([\w?.]+)\](?=\s*[)?&])/g,'(DANO[$1] || AR_CARTAS[$1]?.danoSuporte)'));
// Existing training records belong to the previous deck set. Preserve them on disk,
// but use a fresh cycle for the expanded roster and vary lists in paired policy tests.
edit('js/arena/treino.js',s=>s.replace('function duelo(a,b,s,esq,dir) {','function duelo(a,b,s,esq,dir,listas=null) {').replace("nomes:['A','B'],semente:s}","nomes:['A','B'],semente:s,listas}").replace('const jogos=[];','const jogos=[];\n    const estilo=AR_EDITOR.estilos[Math.floor(e.jogos/(pares.length*2))%3];\n    const listas=e.jogos%8===0?null:[AR_EDITOR.construir(a,estilo),AR_EDITOR.construir(b,estilo)];').replace('g.candidata:g.referencia);','g.candidata:g.referencia,listas);'));
edit('js/arena/centro.js',s=>s.replace('let e=globalThis.AR_PROGRESSO || Treino.iniciar(),','let e=globalThis.AR_PROGRESSO?.ids?.join()===Treino.ids.join()?globalThis.AR_PROGRESSO:Treino.iniciar(),').replace('ids.flatMap(id=>AR_DECKS[id].cartas.map(([c])=>c))','ids.flatMap(id=>AR_EDITOR.colecao(id).map(d=>d.id))'));
edit('js/arena/ambiente.js',s=>s.replace("KR:['dragao'","BS:['nuvens','⚓','Porto de Nassau'],KR:['dragao'").replace("KR:'O céu","BS:'A maré levará nossa bandeira a novos mares.',KR:'O céu"));
edit('ferramentas/testar-horizontes.js',s=>s.replace("x=>x.id.startsWith('a_'+id+'_')","x=>!x.suporte&&x.id.startsWith('a_'+id+'_')"));
edit('ferramentas/testar-expansao.js',s=>s.replace('for(let k=0;k<N;k++){','if(process.argv[3] && ![ids[a],ids[b]].includes(process.argv[3]))continue;\n  for(let k=0;k<N;k++){').replace('for(const id of ids.sort','for(const id of ids.sort'));
