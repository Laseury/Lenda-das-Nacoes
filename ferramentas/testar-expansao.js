/* Testes e relatório da expansão: node ferramentas/testar-expansao.js [duelos por par] */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const raiz=path.join(__dirname,'..'),ler=f=>fs.readFileSync(path.join(raiz,f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',arquivos.map(ler).join('\n')+'\nreturn {AR,IA:AR_IA,D:AR_DECKS,C:AR_CARTAS,E:AR_EDITOR,P:Piratas,erros:AR_PROBLEMAS};')(msg=>{throw Error(msg)},{...console,warn:()=>{}});
const {AR,IA,D,C,E,P,erros}=load(),ids=Object.keys(D);
assert.equal(ids.length,23);
assert.equal(erros.filter(e=>e.grave).length,0);
assert.equal(Object.values(C).filter(c=>c.suporte).length,460);
const variantes={};
for(const id of ids){
  assert.equal(Object.values(C).filter(c=>c.suporte&&c.nacao===D[id].nacao).length,20,id);
  variantes[id]=E.estilos.map(s=>{const l=E.construir(id,s),v=E.validar(id,l);assert.ok(v.ok,id+' '+s+' '+v.erros);return l;});
  const d={nacao:id,nome:'Teste',cartas:variantes[id][0]};assert.deepEqual(E.importar(E.exportar(d)),d);
}
assert.ok(!E.validar('bs',[['a_br_sambista',3]]).ok);
assert.ok(!E.validar('bs',[['a_bs_navio',2]]).ok);
{
  const g=AR.iniciar('bs','br',{ia:[true,true],semente:47}),p=g.jog[0];
  const u=AR.invocar(p,'a_bs_recruta');assert.ok(u);
  const saldo=p.moedas;assert.ok(P.saquear(u,'saquear'));assert.equal(p.saques,1);
  // Primeiro marco da saga concede cura, mas nenhum ouro extra.
  assert.equal(p.moedas,saldo+1);
  assert.equal(P.saquear(u,'saquear'),false);assert.equal(p.moedas,saldo+1);
  assert.ok(P.pagar(p,1));assert.equal(p.moedas,saldo);
  assert.equal(P.pagar(p,100),false);
  g.rodada++;assert.ok(P.saquear(u,'saquear'));
}
{
  const g=AR.iniciar('bs','br',{ia:[true,true],semente:75}),[p,q]=g.jog;
  g.vez=g.estandarte=0;g.fase='acao';g.mundo=null;g.atacou=false;g.rodada=5;
  p.campo=[];q.campo=[];p.inf=10;q.inf=10;
  const u=AR.invocar(p,'a_bs_recruta');
  assert.ok(AR.atacar(p,[u]));
  if(g.fase==='bloqueio')assert.ok(AR.bloquear(q,{}));
  for(let k=0;k<10&&g.combate;k++)assert.ok(AR.passar(g.jog[g.vez]));
  assert.equal(p.moedas,1,'Saquear deve render uma moeda por dano direto.');
  assert.equal(p.saques,1);
  assert.ok(q.capital<20);
}
{
  const g=AR.iniciar('bs','br',{ia:[true,true],semente:75}),[p,q]=g.jog;
  g.vez=g.estandarte=0;g.fase='acao';g.mundo=null;g.atacou=false;g.rodada=5;
  p.campo=[];q.campo=[];p.inf=10;q.inf=10;
  const u=AR.invocar(p,'a_bs_bucaneiro'),b=AR.invocar(q,'a_br_sambista');
  assert.ok(AR.atacar(p,[u]));
  assert.ok(AR.bloquear(q,{[u.uid]:b}));
  for(let k=0;k<10&&g.combate;k++)assert.ok(AR.passar(g.jog[g.vez]));
  assert.ok(!AR.noCampo(b),'Bloqueador destruído');
  assert.ok(AR.noCampo(u),'Bucaneiro sobreviveu');
  assert.equal(p.moedas,1,'Abordagem deve render uma moeda.');
  assert.equal(p.saques,1);
}
{
  const x=load(),y=load(),listas=[variantes.bs[1],variantes.jp[2]],opt={ia:[false,false],semente:739,nomes:['A','B'],listas};
  const a=x.AR.iniciar('bs','jp',{...opt,online:{eu:0}}),b=y.AR.iniciar('bs','jp',{...opt,online:{eu:1}});
  assert.equal(x.AR.resumo(),y.AR.resumo());
  assert.deepEqual(a.jog.map(p=>p.deck.map(c=>c.id)),b.jog.map(p=>p.deck.map(c=>c.id)));
  x.AR.rede={enviar:m=>assert.equal(y.AR.receber(m),'ok')};y.AR.rede={enviar:m=>assert.equal(x.AR.receber(m),'ok')};
  x.AR.manterMao(a.jog[0]);y.AR.manterMao(b.jog[1]);
  assert.equal(x.AR.resumo(),y.AR.resumo());
}
console.log('23 decks nacionais, 460 suportes, 69 variantes válidas, importação/exportação, ouro e sincronização de listas: OK.');
const N=Number(process.argv[2]||2),v=Object.fromEntries(ids.map(id=>[id,0])),j=Object.fromEntries(ids.map(id=>[id,0]));
let total=0,vari=0;
for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++){
  if(process.argv[3] && ![ids[a],ids[b]].includes(process.argv[3]))continue;
  for(let k=0;k<N;k++){
    const [x,y]=k%2?[ids[b],ids[a]]:[ids[a],ids[b]],listas=k%3===0?null:[variantes[x][k%3],variantes[y][(k+1)%3]];
    const g=AR.iniciar(x,y,{ia:[true,true],nomes:['A','B'],semente:9471+a*10000+b*100+k,listas});
    let passos=0;while(g.vencedor===null&&++passos<=2500){
      if(g.pendente)throw Error('Escolha da CPU pendente: '+g.pendente.tipo+' '+x+' × '+y);
      const p=g.jog[g.vez];if(!IA.instinto(p)&&g.vencedor===null)AR.passar(p);
    }
    assert.ok(g.vencedor===0||g.vencedor===1,x+' × '+y+' travou.');
    v[g.jog[g.vencedor].deckId]++;j[x]++;j[y]++;total++;if(listas)vari++;
  }
}
console.log(total+' duelos concluídos ('+vari+' com variantes), 0 falhas.');
for(const id of ids.sort((a,b)=>v[b]/j[b]-v[a]/j[a]))console.log(D[id].pais.nome+': '+(100*v[id]/j[id]).toFixed(1)+'% ('+v[id]+'/'+j[id]+')');
