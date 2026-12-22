/* Testes direcionados: máscaras, ilhas, ofertas, previsão, edição e lockstep. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ler=f=>fs.readFileSync(path.join(root,f),'utf8');
const files=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|mapa))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',files.map(ler).join('\n')+'\nreturn {AR,N:Dominios,D:AR_DECKS,C:AR_CARTAS,E:AR_EDITOR,A:ARTES,M:AR_MAPA}')(m=>{throw Error(m)},{...console,warn:()=>{}});
const {AR,N,D,C,E,A,M}=load();
function inicio(id,a=AR,online=null){
  const g=a.iniciar(id,'br',{ia:online?[false,false]:[true,true],semente:981,online});
  if(g.pendente){a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);}
  g.rodada=3;g.fase='acao';g.vez=g.estandarte=0;g.atacou=false;g.mundo=null;g.passes=0;
  for(const p of g.jog){p.campo=[];p.mao=[];p.inf=p.maxInf=10;p.capital=14;}
  return g;
}
const emMao=(a,p,id)=>{a.paraMao(p,id);return p.mao.at(-1);};
function atribuir(g,p,k,u){g.vez=p.i;assert.ok(AR.acaoNacao(p,'dom-atribuir-'+k,u));}
for(const id of ['ng','id']){
  assert.equal(D[id].total,40);assert.ok(E.validar(id,D[id].cartas).ok);
  for(const estilo of E.estilos)assert.ok(E.validar(id,E.construir(id,estilo)).ok);
  assert.equal(Object.values(C).filter(d=>d.nacao===id.toUpperCase()&&d.suporte).length,20);
  assert.ok(M.PAISES[id]);
  if(process.argv.includes('--artes')){
    const keys=[...Object.values(C).filter(d=>d.nacao===id.toUpperCase()).map(d=>d.arte),'ce_'+id,'sg_'+id];
    assert.equal(new Set(keys).size,40);for(const k of keys){assert.ok(A.has(k),k);const b=fs.readFileSync(path.join(root,'arte',k+'.jpg'));assert.equal(b.readUInt16BE(0),0xffd8);}
  }
}
{
  const g=inicio('ng'),[p,r]=g.jog,solar=AR.invocar(p,'a_ng_3'),guardia=AR.invocar(p,'a_ng_1'),msg=AR.invocar(p,'a_ng_2');
  atribuir(g,p,'solar',solar);assert.equal(g.vez,1);assert.ok(AR.temKw(solar,'esmagar'));
  const atk=AR.atk(solar),preview=AR.preverCombate(p.i,[{a:solar,b:null}]);assert.equal(preview.capital,atk+2);assert.equal(AR.atk(solar),atk);
  g.vez=0;assert.ok(!AR.acaoNacao(p,'dom-atribuir-guardia',guardia));
  g.rodada++;atribuir(g,p,'guardia',guardia);g.rodada++;atribuir(g,p,'mensageira',msg);
  assert.equal(N.total(p),3);assert.ok(!N.pode(p,msg,'solar'));
  AR.darKw(guardia,'barreira');AR.dano(guardia,2);assert.equal(guardia.dano,0);assert.equal(p.efeitosDominio,undefined);
  AR.dano(guardia,2);assert.equal(guardia.dano,1);assert.equal(p.efeitosDominio,1);
  AR.dano(guardia,2);assert.equal(guardia.dano,3);assert.equal(p.efeitosDominio,1);
  AR.retirar(guardia,true);assert.equal(N.ocupante(p,'guardia'),null);assert.equal(N.total(p),2);
  g.rodada++;g.vez=0;assert.ok(AR.acaoNacao(p,'dom-escolher-solar'));const oferta=emMao(AR,p,'a_ng_0');
  const antes=p.capital;assert.ok(AR.ofertar(p,oferta,'nacional'));assert.equal(N.ocupante(p,'solar'),null);assert.equal(p.capital,Math.min(AR.capitalMax||99,antes+2));assert.ok(!p.mortos.includes(oferta.id));
}
{
  const g=inicio('ng'),[p,r]=g.jog,solar=AR.invocar(p,'a_ng_3'),guardia=AR.invocar(p,'a_ng_1'),msg=AR.invocar(p,'a_ng_2');
  atribuir(g,p,'solar',solar);g.rodada++;atribuir(g,p,'guardia',guardia);g.rodada++;atribuir(g,p,'mensageira',msg);
  for(let k=0;k<2;k++){g.rodada++;N.ataque(p,[solar]);N.guardar(guardia);N.atingir(msg);const n=p.efeitosDominio;N.ataque(p,[solar]);N.guardar(guardia);N.atingir(msg);assert.equal(p.efeitosDominio,n);}
  assert.equal(p.efeitosDominio,6);assert.equal(p.tiposDominio.size,3);assert.equal(p.saga.feitos.size,6);assert.equal(p.lider.nivel,2);assert.ok(p.mao.some(c=>c.id==='a_ng_17'));
}
{
  const g=inicio('id'),[p]=g.jog,a=AR.invocar(p,'a_id_0'),b=AR.invocar(p,'a_id_1'),c=AR.invocar(p,'a_id_2');
  const inf=p.inf;atribuir(g,p,'comercio',a);assert.equal(p.inf,inf-1);N.inicio(p);assert.equal(p.inf,inf-1);
  g.rodada++;N.inicio(p);assert.equal(p.inf,inf);N.inicio(p);assert.equal(p.inf,inf);
  g.vez=0;assert.ok(!AR.acaoNacao(p,'dom-atribuir-comercio',b));atribuir(g,p,'sagrada',b);
  g.rodada++;N.inicio(p);atribuir(g,p,'fortaleza',c);
  g.rodada++;N.inicio(p);assert.ok(AR.temKw(c,'barreira'));assert.equal(N.total(p),3);assert.equal(p.efeitosDominio,6);
  g.rodada++;N.inicio(p);assert.equal(p.efeitosDominio,9);assert.equal(p.saga.feitos.size,6);assert.equal(p.lider.nivel,2);assert.ok(p.mao.some(c=>c.id==='a_id_17'));
  AR.retirar(a,true);assert.equal(N.ocupante(p,'comercio'),null);const v=AR.invocar(p,'a_id_0');g.vez=0;p.inf=0;assert.ok(!AR.acaoNacao(p,'dom-atribuir-comercio',v));assert.ok(!AR.podePoder(p));
}
for(const id of ['ng','id']){
  const a=load(),b=load(),ga=inicio(id,a.AR,{eu:0}),gb=inicio(id,b.AR,{eu:1});const pa=ga.jog[0],pb=gb.jog[0];
  const u=a.AR.invocar(pa,'a_'+id+'_0'),v=b.AR.invocar(pb,'a_'+id+'_0');assert.equal(u.uid,v.uid);
  const slot=id==='ng'?'solar':'comercio';let msg;a.AR.rede={enviar:m=>{msg=m;}};
  assert.ok(a.AR.acaoNacao(pa,'dom-escolher-'+slot));assert.equal(b.AR.receber(msg),'ok');assert.equal(a.AR.resumo(),b.AR.resumo());
  assert.ok(a.AR.acaoNacao(pa,'dom-atribuir-'+slot,u));assert.equal(b.AR.receber(msg),'ok');assert.equal(a.AR.resumo(),b.AR.resumo());
}
console.log('Domínios: 2 decks de 40, 40 suportes, variantes, máscaras, ilhas, previsão, sagas, oferendas e lockstep: OK.');
