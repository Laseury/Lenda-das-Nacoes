// node ferramentas/treinar-ia.js [--novo]  |  Ctrl+C salva o progresso.
const fs=require('fs'),path=require('path');
process.chdir(path.join(__dirname,'..'));
const ler=f=>fs.readFileSync(f,'utf8');
const scripts=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|ia))\.js)(?:\?[^"]*)?"/g)];
const fonte=scripts.map(m=>ler(m[1])).join('\n')+'\n'+ler('js/arena/treino.js');
const T=new Function('avisarErro',fonte+'\nreturn Treino;')(msg=>{throw Error(msg)});
const arquivo='js/arena/progresso.js', prefixo='globalThis.AR_PROGRESSO=';
function salvar(f,txt){
  fs.writeFileSync(f+'.tmp',txt);
  fs.renameSync(f+'.tmp',f);
}
let e=fs.existsSync(arquivo)?JSON.parse(ler(arquivo).slice(prefixo.length)):T.iniciar();
if(process.argv.includes('--novo') && e.fim)e=T.iniciar(e.ciclo+1,e.ativa);
if(e.ids.join()!==T.ids.join()){
  const historico=arquivo.replace('.js','-'+e.ids.length+'-nacoes.js');
  if(!fs.existsSync(historico))fs.copyFileSync(arquivo,historico);
  e=T.iniciar(e.ciclo+1,e.ativa||e.melhor||e.base);
  console.log('Novo ciclo com '+T.ids.length+' nações; histórico preservado.');
}
function gravar(){
  e.atualizado=Date.now();
  salvar(arquivo,prefixo+JSON.stringify(e));
  if(e.fim)salvar('js/arena/politica.js','globalThis.AR_POLITICA='+JSON.stringify(e.ativa)+';\n');
}
process.on('SIGINT',()=>{gravar();process.exit(0);});
function lote(){
  const t=Date.now();
  while(e.jogos<T.total && Date.now()-t<800) T.passo(e);
  gravar();
  if(!e.fim)setImmediate(lote);
  else console.log('Resultado',e.jogos,e.validacao,e.aprovada,e.ativa);
}
lote();
