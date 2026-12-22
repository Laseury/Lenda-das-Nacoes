/* Torneio focado nos novos decks; mantém o relatório completo anterior. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ler=f=>fs.readFileSync(path.join(root,f),'utf8');
const files=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const {AR,IA,D,E}=new Function('avisarErro','console',files.map(ler).join('\n')+'\nreturn {AR,IA:AR_IA,D:AR_DECKS,E:AR_EDITOR}')(m=>{throw Error(m)},{...console,warn:()=>{}});
const ids=Object.keys(D),novos=['ng','id'],estilos=['original',...E.estilos],N=+(process.argv[2]||1);
const listas=Object.fromEntries(ids.map(id=>[id,[null,...E.estilos.map(s=>E.construir(id,s))]]));
const P=Object.fromEntries(novos.map(id=>[id,Object.fromEntries(estilos.map(e=>[e,{jogos:0,vitorias:0}]))]));
const por=Object.fromEntries(novos.map(id=>[id,{}]));let feitos=0;
for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++){
 if(!novos.includes(ids[a])&&!novos.includes(ids[b]))continue;
 for(let x=0;x<4;x++)for(let y=0;y<4;y++)for(let k=0;k<N;k++){
  let d=[ids[a],ids[b]],s=[x,y],seed=(1978+a*100000+b*1000+x*100+y*10+k)>>>0;
  if((x+y+k+a+b)%2){d.reverse();s.reverse();}
  const g=AR.iniciar(...d,{ia:[true,true],nomes:['A','B'],semente:seed,listas:d.map((id,i)=>listas[id][s[i]])});
  let passos=0;while(g.vencedor===null&&++passos<=2500){if(g.pendente)throw Error('Escolha pendente '+g.pendente.tipo);const p=g.jog[g.vez];if(!IA.instinto(p)&&g.vencedor===null)AR.passar(p);}
  if(g.vencedor!==0&&g.vencedor!==1)throw Error('Duelo não terminou: '+d.join(' x '));
  for(let i=0;i<2;i++)if(P[d[i]]){const p=P[d[i]][estilos[s[i]]],q=por[d[i]][d[1-i]]??={jogos:0,vitorias:0};p.jogos++;q.jogos++;p.vitorias+=+(g.vencedor===i);q.vitorias+=+(g.vencedor===i);}
  if(++feitos%200===0)console.log(feitos+' duelos');
 }
}
const perfis=Object.fromEntries(novos.map(id=>{for(const p of Object.values(P[id]))p.taxa=+(100*p.vitorias/p.jogos).toFixed(2);return [id,{preferido:E.estilos.slice().sort((a,b)=>P[id][b].taxa-P[id][a].taxa)[0],resultados:P[id]}];}));
const csv=['Naçao;Original;Ofensivo;Equilibrado;Controle;Partidas;Taxa geral'];
for(const id of novos){const v=Object.values(P[id]),n=v.reduce((s,p)=>s+p.jogos,0),w=v.reduce((s,p)=>s+p.vitorias,0);csv.push([D[id].pais.nome,...v.map(p=>p.taxa.toFixed(2).replace('.',',')),n,(100*w/n).toFixed(2).replace('.',',')].join(';'));}
fs.writeFileSync(path.join(root,'ferramentas/relatorio-dominios.csv'),'\uFEFF'+csv.join('\n')+'\n');
fs.writeFileSync(path.join(root,'ferramentas/relatorio-dominios-detalhes.json'),JSON.stringify({feitos,perfis,por},null,2));
console.log(feitos+' partidas, zero falhas. '+csv.join(' | '));
