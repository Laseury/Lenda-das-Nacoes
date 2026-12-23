/* Regressão de Consagração, Expedição, Formação, assets e determinismo online. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),ler=f=>fs.readFileSync(path.join(root,f),'utf8');
const files=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|mapa))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
const load=()=>new Function('avisarErro','console',files.map(ler).join('\n')+'\nreturn {AR,N:NovasRotas,D:AR_DECKS,C:AR_CARTAS,M:AR_MAPA,A:ARTES,E:AR_EDITOR};')(m=>{throw Error(m)},{...console,warn:()=>{}});
const {AR,N,D,C,M,A,E}=load();
function iniciar(id,a=AR,online=null){const g=a.iniciar(id,'br',{ia:online?[false,false]:[true,true],semente:182,online});if(g.pendente){a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);}g.rodada=3;g.fase='acao';g.vez=g.estandarte=0;g.atacou=false;g.mundo=null;g.passes=0;for(const p of g.jog){p.campo=[];p.mao=[];p.inf=p.maxInf=10;p.capital=12;}return g;}
const carta=(a,p,id)=>{a.paraMao(p,id);return p.mao.at(-1);};
for(const id of ['in','ca','vn']){
  assert.equal(D[id].total,40);assert.ok(E.validar(id,D[id].cartas).ok);
  for(const estilo of E.estilos)assert.ok(E.validar(id,E.construir(id,estilo)).ok);
  const artes=[...Object.values(C).filter(d=>d.nacao===id.toUpperCase()).map(d=>d.arte),'ce_'+id,'sg_'+id];
  assert.equal(new Set(artes).size,40);
  for(const k of artes){assert.ok(A.has(k),k);const b=fs.readFileSync(path.join(root,'arte',k+'.jpg'));assert.equal(b.readUInt16BE(0),0xffd8);assert.equal(b.readUInt16BE(b.length-2),0xffd9);}
  const [x,y]=M.PAISES[id].m;assert.ok(x>=28&&x<=972&&y>=20&&y<=530);for(const [k,q] of Object.entries(M.PAISES))if(k!==id)assert.ok(Math.hypot(x-q.m[0],y-q.m[1])>60,id+' '+k);
}
{
  const g=iniciar('in'),[p,r]=g.jog,u=AR.invocar(p,'a_in_3');
  const c=carta(AR,p,'a_in_0');g.rodada=2;assert.ok(!AR.podeOfertar(p));g.rodada=3;
  assert.ok(AR.ofertar(p,c,'ofensiva',u));assert.equal(p.votos,1);assert.equal(p.capital,16);assert.equal(u.permAtk,1);assert.equal(u.permVida,1);assert.equal(u.tempAtk,2);assert.deepEqual(p.mortos,[]);assert.ok(!p.mao.includes(c));assert.equal(g.vez,1);
  g.vez=0;assert.ok(!AR.ofertar(p,carta(AR,p,'a_in_4'),'renovacao'));
  for(let n=4;n<=8;n++){g.rodada=n;g.vez=0;p.mao=[];const o=carta(AR,p,'a_in_4');assert.ok(AR.ofertar(p,o,'renovacao'));}
  assert.equal(p.votos,6);assert.equal(p.lider.nivel,2);assert.equal(p.saga.feitos.size,6);assert.ok(p.mao.some(c=>c.id==='a_in_17'));assert.ok(!AR.valeOferta(p,carta(AR,p,'a_in_6')));
}
{
  const g=iniciar('in'),[p]=g.jog,c=carta(AR,p,'a_in_4');
  assert.ok(AR.usarPoder(p));while(g.pilha.length)assert.ok(AR.passar(g.jog[g.vez]));
  g.vez=0;const n=p.mao.length;assert.ok(AR.ofertar(p,c,'renovacao'));assert.equal(p.mao.length,n+2); // -1 oferecida +1 renovação +1 consagração +1 ritual
  assert.equal(p.votoPreparado,0);
}
{
  const g=iniciar('ca'),[p,r]=g.jog,u=AR.invocar(p,'a_ca_0'),v=AR.invocar(p,'a_ca_2');
  assert.ok(AR.acaoNacao(p,'exp-montanha',u));assert.equal(g.vez,1);assert.ok(!AR.noCampo(u));assert.ok(!p.mortos.includes(u.id));assert.equal(p.expedicoes[0].volta,5);assert.ok(!AR.alvos(r,{quem:'inimigo'}).includes(u));
  g.vez=0;assert.ok(!AR.acaoNacao(p,'exp-floresta',v));assert.ok(AR.acaoNacao(p,'exp-selecionar',u));assert.ok(AR.podePoder(p));
  assert.ok(AR.usarPoder(p));while(g.pilha.length)assert.ok(AR.passar(g.jog[g.vez]));assert.equal(p.expedicoes[0].volta,4);
  g.rodada=4;const base=AR.foto();assert.equal(base.jog[0].expedicoes[0].u.uid,u.uid);N.retornar(p);assert.ok(AR.noCampo(u));assert.equal(u.permAtk,3);assert.equal(u.permVida,2);assert.ok(AR.temKw(u,'esmagar'));assert.equal(p.viagens,1);
  g.vez=0;assert.ok(AR.acaoNacao(p,'exp-tundra',v));v.dano=2;g.rodada=5;while(p.campo.length<AR.CAMPO_MAX)AR.invocar(p,'a_ca_1');N.retornar(p);assert.ok(!AR.noCampo(v));assert.equal(p.expedicoes.length,1);
  p.campo.pop();g.rodada=6;const n=p.mao.length;N.retornar(p);assert.ok(AR.noCampo(v));assert.equal(v.dano,0);assert.equal(p.viagens,2);assert.equal(p.mao.length,n+2);assert.equal(p.rotasVisitadas.size,2); // compra da Tundra + capítulo 2
  p.campo=[];g.vez=0;const et=AR.invocar(p,'a_ca_6');assert.ok(AR.acaoNacao(p,'exp-floresta',et));g.rodada=7;const m=p.mao.length;N.retornar(p);assert.equal(p.mao.length,m,'Retorno não ativa o Grito de Guerra de Ethan');assert.equal(p.rotasVisitadas.size,3);
  for(let i=0;i<3;i++){g.vez=0;p.mao=[];assert.ok(AR.acaoNacao(p,'exp-floresta',et));g.rodada++;N.retornar(p);}
  assert.equal(p.viagens,6);assert.equal(p.saga.feitos.size,6);assert.equal(p.lider.nivel,2);assert.ok(p.mao.some(c=>c.id==='a_ca_17'));
}
{
  const g=iniciar('vn'),[p,r]=g.jog,a=AR.invocar(p,'a_vn_0'),b=AR.invocar(p,'a_vn_1'),c=AR.invocar(p,'a_vn_2');
  const atk=AR.atk(a),vida=AR.vida(a);assert.ok(!N.analise([c,b,a]).completa);assert.ok(N.analise([a,b,c]).completa);assert.deepEqual(N.ordenar(p,[c,b,a]),[a,b,c]);
  const prev=AR.preverCombate(0,[a,b,c].map(a=>({a,b:null})));assert.equal(prev.capital,[a,b,c].reduce((s,u)=>s+AR.atk(u),0)+3);assert.equal(AR.atk(a),atk);assert.equal(AR.vida(a),vida);assert.equal(p.formacoes,undefined);
  assert.ok(AR.atacar(p,[a,b,c]));assert.equal(p.formacoes,1);assert.equal(AR.atk(a),atk+1);assert.equal(AR.vida(a),vida+2);assert.ok(AR.temKw(b,'rapido'));assert.ok(AR.temKw(c,'esmagar'));
}
{
  const g=iniciar('vn'),[p]=g.jog;g.rodada=5;const a=AR.invocar(p,'a_vn_0'),b=AR.invocar(p,'a_vn_1');
  const base=AR.atk(a)+AR.atk(b),av=AR.vida(a),bv=AR.vida(b);
  const pares=[a,b].map(a=>({a,b:null}));
  assert.equal(AR.preverCombate(0,pares).capital,base+2);assert.equal(AR.atk(a)+AR.atk(b),base);
  assert.ok(AR.atacar(p,[a,b]));assert.equal(AR.atk(a)+AR.atk(b),base+2);assert.equal(AR.vida(a),av+3);assert.equal(AR.vida(b),bv+1);assert.equal(p.formacoes,undefined);
}
{
  const g=iniciar('vn'),[p]=g.jog;g.rodada=8;const a=AR.invocar(p,'a_vn_0'),b=AR.invocar(p,'a_vn_1');
  const base=AR.atk(a)+AR.atk(b);assert.equal(AR.preverCombate(0,[a,b].map(a=>({a,b:null}))).capital,base);
  assert.ok(AR.atacar(p,[a,b]));assert.equal(AR.atk(a)+AR.atk(b),base);
}
{
  const g=iniciar('vn'),[p]=g.jog,u=AR.invocar(p,'a_vn_0');assert.equal(N.papel(u),'vanguarda');assert.ok(AR.acaoNacao(p,'papel-retaguarda'));assert.ok(AR.usarPoder(p,u));while(g.pilha.length)assert.ok(AR.passar(g.jog[g.vez]));assert.equal(N.papel(u),'retaguarda');g.rodada++;assert.equal(N.papel(u),'vanguarda');
}
for(const id of ['in','ca','vn']){
  const a=load(),b=load(),ga=iniciar(id,a.AR,{eu:0}),gb=iniciar(id,b.AR,{eu:1});
  const pa=ga.jog[0],pb=gb.jog[0];const u=a.AR.invocar(pa,'a_'+id+'_0'),v=b.AR.invocar(pb,'a_'+id+'_0');assert.equal(u.uid,v.uid);
  let msg;a.AR.rede={enviar:m=>{msg=m;}};
  if(id==='ca')assert.ok(a.AR.acaoNacao(pa,'exp-floresta',u));
  if(id==='vn')assert.ok(a.AR.acaoNacao(pa,'papel-flanco'));
  if(id==='in'){const c=carta(a.AR,pa,'a_in_0');carta(b.AR,pb,'a_in_0');assert.ok(a.AR.ofertar(pa,c,'renovacao'));}
  assert.equal(b.AR.receber(msg),'ok',id);assert.equal(a.AR.resumo(),b.AR.resumo(),id);
}
console.log('Novas Rotas: 3 decks de 40, 120 artes, mapa, variantes, Oferenda, retornos, formação, previsão e lockstep: OK.');
