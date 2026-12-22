// node ferramentas/testar-centro.js — reproduz as ações da tela sem alterar o treino salvo.
const fs=require('fs'), vm=require('vm'), path=require('path'), assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=ler('treinamento.html'), storage=new Map();
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
function abrir(){
  const campo=()=>({replaceChildren(...xs){this.value=xs[0]?.value;},insertRow:campo,appendChild(){}});
  const elementos=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],campo()]));
  const ctx=vm.createContext({console,localStorage,performance,setTimeout:()=>0,clearTimeout(){},
    document:{getElementById:id=>elementos[id],createElement:campo},window:{addEventListener(){}},
    Option:class{constructor(nome,id){this.value=id;}}});
  for(const [,f] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g))
    vm.runInContext(ler(f),ctx,{filename:f});
  return {ui:elementos,e:ctx.AR_PROGRESSO};
}
const {ui,e}=abrir();
assert.ok(e.ids.length>=19);
assert.ok(e.jogos>=0);
assert.ok(e.geracoes.length<=10);
const perfil=vm.createContext({localStorage});
vm.runInContext(ler('js/arena/politica.js')+ler('js/arena/perfil-local.js'),perfil);
if(e.ativa)assert.equal(JSON.stringify(perfil.AR_POLITICA),JSON.stringify(e.ativa));
ui.iniciar.onclick();
ui.pausar.onclick();
const salvo=()=>JSON.parse(storage.get('arena.centro.v1'));
const n=salvo().jogos;
assert.ok(n>0 && n%2===0);
const outra=abrir().ui;
assert.equal(outra.barra.value,n);
outra.iniciar.onclick();
outra.pausar.onclick();
assert.ok(salvo().jogos>n);
assert.equal(salvo().ids.length,23);
assert.equal(salvo().total,25300);
if(e.ativa)assert.equal(JSON.stringify(salvo().base),JSON.stringify(e.ativa));
console.log('Perfil, 253 confrontos, painel, pausa, salvamento e retomada verificados.');
