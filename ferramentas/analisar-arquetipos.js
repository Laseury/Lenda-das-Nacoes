/* Perfil temporal dos 28 decks em partidas espelhadas, sem treinar a IA nem alterar listas.
 * node ferramentas/analisar-arquetipos.js [repetições por lado, padrão 1] */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const {AR,IA,D,C}=new Function('avisarErro',arquivos.map(ler).join('\n')+'\nreturn {AR,IA:AR_IA,D:AR_DECKS,C:AR_CARTAS};')(m=>{throw Error(m)});
const ids=Object.keys(D), reps=Number(process.argv[2]||1);assert.ok(Number.isInteger(reps)&&reps>0);
const branco=()=>({jogos:0,vitorias:0,rodadas:0,faixas:[0,0,0,0].map(()=>({rodadas:0,saldo:0,vit:0,partidas:0,contra:0}))});
const stats=Object.fromEntries(ids.map(id=>[id,branco()]));
const fx=r=>r<=3?0:r<=6?1:r<=10?2:3;
let jogos=0,ctr=0,rodadas=0;
function duelo(x,y,semente){
 const g=AR.iniciar(x,y,{nomes:['A','B'],ia:[true,true],semente}),ss=[stats[x],stats[y]];let passos=0;
 const rodadasVistas=new Set(),faixasVistas=new Set();
 while(g.vencedor===null&&passos++<3000){
  const r=g.rodada, k=fx(r),p=g.jog[g.pendente?.p??g.vez],P=g.pendente;
  if(r>0){
   if(!rodadasVistas.has(r)){rodadasVistas.add(r);ss.forEach(s=>s.faixas[k].rodadas++);}
   if(!faixasVistas.has(k)){faixasVistas.add(k);ss.forEach(s=>s.faixas[k].partidas++);}
  }
  const antes=g.jog[0].capital-g.jog[1].capital,anulou=p.anulou;
  if(P){const op=P.opcoes?.[0];if(P.tipo==='troca')AR.manterMao(p);else if(P.tipo==='descobrir')AR.escolherDescoberta(p,op);else if(P.tipo==='evento')AR.escolherEvento(p,op);else if(P.tipo==='ano')AR.responderAno(p,op);else if(P.tipo==='heroi')AR.escolherHeroi(p,op);else if(P.tipo==='cartaMundo')AR.escolherCartaMundo(p,op);else if(P.tipo==='mao')AR.responderMao(p,p.mao.slice(0,P.n).map(c=>c.uid));else throw Error(P.tipo);}
  else if(!IA.instinto(p)&&g.vencedor===null)AR.passar(p);
  const delta=g.jog[0].capital-g.jog[1].capital-antes,kk=r===0?0:k;
  ss[0].faixas[kk].saldo+=delta;ss[1].faixas[kk].saldo-=delta;
  if(p.anulou!==anulou&&p.anulou===r){ctr++;ss[p.i].faixas[k].contra++;}
 }
 assert.notEqual(g.vencedor,null,x+' x '+y);jogos++;rodadas+=g.rodada;ss.forEach(s=>{s.jogos++;s.rodadas+=g.rodada;});
 if(g.vencedor>=0){let s=ss[g.vencedor];s.vitorias++;s.faixas[fx(g.rodada)].vit++;}
}
for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)for(let r=0;r<reps;r++){const seed=20261223+i*1009+j*31+r;duelo(ids[i],ids[j],seed);duelo(ids[j],ids[i],seed);}
console.log(JSON.stringify({jogos,contramedidas:ctr,contramedidasPorDuelo:+(ctr/jogos).toFixed(2),mediaRodadas:+(rodadas/jogos).toFixed(2)},null,2));
console.log('País;Vitórias%;Rodadas médias;Saldo/R1-3;Saldo/R4-6;Saldo/R7-10;Saldo/R11+;Vit R1-3;Vit R4-6;Vit R7-10;Vit R11+;Unidades custo<=2;Unidades totais');
for(const id of ids){const s=stats[id],u=D[id].cartas.flatMap(([cid,n])=>Array(n).fill(C[cid])).filter(c=>c.tipo==='unidade');console.log([D[id].pais.nome,(100*s.vitorias/s.jogos).toFixed(1),(s.rodadas/s.jogos).toFixed(1),...s.faixas.map(f=>(f.saldo/Math.max(1,f.rodadas)).toFixed(2)),...s.faixas.map(f=>f.vit),u.filter(c=>c.custo<=2).length,u.length].join(';'));}
