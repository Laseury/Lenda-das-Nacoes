// node ferramentas/simular-arena.js [quantidade par por confronto]
// Usa a política da Arena sem mexer em pesos nem em progresso de treinamento.
const fs=require('node:fs'),path=require('node:path');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|treino))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const {T,D}=new Function('avisarErro',arquivos.map(ler).join('\n')+'\n'+ler('js/arena/treino.js')+'\nreturn {T:Treino,D:AR_DECKS};')(msg=>{throw Error(msg)});
const n=isMainThread?Number(process.argv[2]||100):workerData.n;
if(!Number.isSafeInteger(n)||n<=0||n%2)throw Error('Informe uma quantidade positiva e par.');
const threads=Math.min(4,require('node:os').availableParallelism());
if(!isMainThread){
  for(let i=workerData.i;i<T.pares.length;i+=workerData.threads){
    const [a,b]=T.pares[i];
    let v=0;
    for(let j=0;j<n;j++){
      const d=T.duelo(j%2?b:a,j%2?a:b,20261221+i*Math.max(n,100)+j);
      if(d.w===j%2)v++;
    }
    parentPort.postMessage({a,b,v});
  }
}else{
  const placar=Object.fromEntries(T.ids.map(id=>[id,0]));
  let feitos=0;
  for(let i=0;i<threads;i++)new Worker(__filename,{workerData:{i,n,threads}}).on('message',({a,b,v})=>{
    if(v<0||v>n)throw Error('Contagem incompatível com o tamanho do confronto.');
    placar[a]+=v;
    placar[b]+=n-v;
    if(++feitos%30===0)console.error(feitos*n,'partidas');
    if(feitos===T.pares.length){
      const jogos=(T.ids.length-1)*n;
      console.log(feitos*n,'duelos,',jogos,'por nação');
      for(const [id,w] of Object.entries(placar).sort((a,b)=>b[1]-a[1]))
        console.log(D[id].pais.nome,w,(100*w/jogos).toFixed(2)+'%');
    }
  });
}
