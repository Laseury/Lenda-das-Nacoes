/* Compara o deck original e as três construções automáticas.
 * 16 jogos por par cobrem todas as combinações de estilo: 6.048 duelos com 28 nações.
 * node ferramentas/treinar-decks.js [repetições por combinação, padrão 1] [--baseline]
 */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ler=f=>fs.readFileSync(path.join(root,f),'utf8');
const files=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const {AR,IA:IA,D,E}=new Function('avisarErro','console',files.map(ler).join('\n')+'\nreturn {AR,IA:AR_IA,D:AR_DECKS,E:AR_EDITOR}')(msg=>{throw Error(msg)},{...console,warn:()=>{}});
const ids=Object.keys(D),estilos=['original',...E.estilos],N=+(process.argv[2]||1);
if(!Number.isInteger(N)||N<1)throw Error('Repetições inválidas.');
const listas=Object.fromEntries(ids.map(id=>[id,[null,...E.estilos.map(s=>E.construir(id,s))]]));
const placar=Object.fromEntries(ids.map(id=>[id,Object.fromEntries(estilos.map(e=>[e,{jogos:0,vitorias:0}]))]));
let feitos=0,total=ids.length*(ids.length-1)/2*16*N;
for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++)for(let x=0;x<4;x++)for(let y=0;y<4;y++)for(let k=0;k<N;k++){
  let d=[ids[a],ids[b]],s=[x,y],seed=(1978+a*100000+b*1000+x*100+y*10+k)>>>0;
  if((x+y+k+a+b)%2){d.reverse();s.reverse();}
  const g=AR.iniciar(...d,{ia:[true,true],nomes:['A','B'],semente:seed,listas:d.map((id,i)=>listas[id][s[i]])});
  let passos=0;while(g.vencedor===null&&++passos<=2500){
    if(g.pendente)throw Error('Escolha pendente: '+g.pendente.tipo);
    const p=g.jog[g.vez];if(!IA.instinto(p)&&g.vencedor===null)AR.passar(p);
  }
  if(g.vencedor!==0&&g.vencedor!==1)throw Error('Duelo não terminou: '+d.join(' × '));
  for(let i=0;i<2;i++){const p=placar[d[i]][estilos[s[i]]];p.jogos++;p.vitorias+=Number(g.vencedor===i);}
  if(++feitos%1000===0)console.log(feitos+'/'+total+' duelos');
}
for(const id of ids)for(const e of estilos){let p=placar[id][e];p.taxa=+(100*p.vitorias/p.jogos).toFixed(2);}
const perfis=Object.fromEntries(ids.map(id=>[id,{preferido:E.estilos.slice().sort((a,b)=>placar[id][b].taxa-placar[id][a].taxa)[0],resultados:placar[id]}]));
if(process.argv[3]!=='--baseline')fs.writeFileSync(path.join(root,'js/arena/perfis-decks.js'),'globalThis.AR_PERFIS_DECKS='+JSON.stringify(perfis)+';\n');
const csv=['Nação;Original;Ofensivo;Equilibrado;Controle;Melhor personalizado;Partidas;Taxa geral'];
for(const id of ids){const p=placar[id],n=estilos.reduce((a,e)=>a+p[e].jogos,0),v=estilos.reduce((a,e)=>a+p[e].vitorias,0);csv.push([D[id].pais.nome,...estilos.map(e=>p[e].taxa.toFixed(2).replace('.',',')),perfis[id].preferido,n,(100*v/n).toFixed(2).replace('.',',')].join(';'));}
fs.writeFileSync(path.join(root,process.argv[3]==='--baseline'?'ferramentas/relatorio-antes-ativacoes.csv':'ferramentas/relatorio-variantes.csv'),'\uFEFF'+csv.join('\n')+'\n');
console.log(feitos+' duelos concluídos; 0 falhas. '+(process.argv[3]==='--baseline'?'Referência salva.':'Perfis e relatório salvos.'));
