/* Atualiza o torneio determinístico de 10.400 duelos ao alterar APENAS cartas de uma nação.
 * node ferramentas/recalibrar-nacao.js in arquivo-ajustes-anterior.js arquivo-perfis-anterior.js
 * Refaz os 800 confrontos afetados nas duas versões e aplica a diferença às contagens.
 * Não use se foram alterados motor, IA, regras globais ou mais de uma nação desde o relatório anterior. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ler=f=>fs.readFileSync(path.join(root,f),'utf8');
const [id,anterior,perfisPath]=process.argv.slice(2);if(!id||!anterior||!perfisPath)throw Error('Informe nação, ajustes antigos e perfis antigos.');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const carregar=antigo=>new Function('avisarErro','console',arquivos.map(f=>antigo&&f.endsWith('/balanceamento-expansao.js')?fs.readFileSync(anterior,'utf8'):ler(f)).join('\n')+'\nreturn {AR,IA:AR_IA,D:AR_DECKS,E:AR_EDITOR,C:AR_CARTAS}')(m=>{throw Error(m)},{...console,warn:()=>{}});
const antigos=carregar(true),novos=carregar(false),ids=Object.keys(novos.D),estilos=['original',...novos.E.estilos];
assert.ok(ids.includes(id));assert.deepEqual(Object.keys(antigos.D),ids);
for(const k of Object.keys(novos.C))if(novos.C[k].nacao!==novos.D[id].nacao)assert.equal(JSON.stringify(novos.C[k]),JSON.stringify(antigos.C[k]),'Carta externa alterada '+k);
const perfil=new Function(fs.readFileSync(perfisPath,'utf8').replace('globalThis.AR_PERFIS_DECKS=','return '))();
for(const k of ids)for(const e of estilos)assert.equal(perfil[k].resultados[e].jogos,(ids.length-1)*8);
function rodar(ctx,sinal){const {AR,IA,D,E}=ctx,listas=Object.fromEntries(ids.map(id=>[id,[null,...E.estilos.map(s=>E.construir(id,s))]]));let n=0;
  for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++)if([ids[a],ids[b]].includes(id))for(let x=0;x<4;x++)for(let y=0;y<4;y++)for(let k=0;k<2;k++){
    let d=[ids[a],ids[b]],s=[x,y],seed=(1978+a*100000+b*1000+x*100+y*10+k)>>>0;if((x+y+k+a+b)%2){d.reverse();s.reverse();}
    const g=AR.iniciar(...d,{ia:[true,true],nomes:['A','B'],semente:seed,listas:d.map((id,i)=>listas[id][s[i]])});let passos=0;
    while(g.vencedor===null&&++passos<=2500){if(g.pendente)throw Error('Escolha pendente: '+g.pendente.tipo);const p=g.jog[g.vez];if(!IA.instinto(p)&&g.vencedor===null)AR.passar(p);}
    assert.ok(g.vencedor===0||g.vencedor===1);perfil[d[g.vencedor]].resultados[estilos[s[g.vencedor]]].vitorias+=sinal;n++;
  }console.log(n+' partidas '+(sinal<0?'anteriores recalculadas':'atualizadas')+', sem falhas.');}
rodar(antigos,-1);rodar(novos,1);
const csv=['Nação;Original;Ofensivo;Equilibrado;Controle;Melhor personalizado;Partidas;Taxa geral'];let total=0;
for(const k of ids){const p=perfil[k].resultados;for(const e of estilos){assert.ok(p[e].vitorias>=0&&p[e].vitorias<=p[e].jogos);p[e].taxa=+(100*p[e].vitorias/p[e].jogos).toFixed(2);}perfil[k].preferido=novos.E.estilos.slice().sort((a,b)=>p[b].taxa-p[a].taxa)[0];const n=estilos.reduce((a,e)=>a+p[e].jogos,0),v=estilos.reduce((a,e)=>a+p[e].vitorias,0);total+=v;csv.push([novos.D[k].pais.nome,...estilos.map(e=>p[e].taxa.toFixed(2).replace('.',',')),perfil[k].preferido,n,(100*v/n).toFixed(2).replace('.',',')].join(';'));}
assert.equal(total,ids.length*(ids.length-1)/2*32);
fs.writeFileSync(path.join(root,'js/arena/perfis-decks.js'),'globalThis.AR_PERFIS_DECKS='+JSON.stringify(perfil)+';\n');fs.writeFileSync(path.join(root,'ferramentas/relatorio-variantes.csv'),'\uFEFF'+csv.join('\n')+'\n');console.log('Relatório recalibrado:',total,'duelos equivalentes.');
