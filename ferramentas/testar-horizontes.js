// node ferramentas/testar-horizontes.js
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|mapa))\.js)(?:\?[^"]*)?"/g)].map(m=>m[1]);
const {AR,H,C,D,M}=new Function('avisarErro',arquivos.map(ler).join('\n')+'\nreturn {AR,H:Horizontes,C:AR_CARTAS,D:AR_DECKS,M:AR_MAPA};')(msg=>{throw Error(msg)});
const artes=new Set();
for(const id of ['kr','nl','mx']){
  const [x,y]=M.PAISES[id].m;
  assert.ok(x>=28&&x<=972&&y>=20&&y<=530);
  for(const [outro,p] of Object.entries(M.PAISES))if(outro!==id)
    assert.ok(Math.hypot(x-p.m[0],y-p.m[1])>60,id+' sobre '+outro);
  assert.equal(D[id].total,40);
  for(const d of Object.values(C).filter(x=>!x.suporte&&x.id.startsWith('a_'+id+'_')))artes.add(d.arte);
  artes.add('ce_'+id);artes.add('sg_'+id);
}
assert.equal(artes.size,79);
for(const id of artes){
  const bytes=fs.readFileSync(path.join(__dirname,'../arte/'+id+'.jpg'));
  assert.equal(bytes.readUInt16BE(0),0xffd8,id);
  assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9,id);
}
const iniciar=(a,b)=>AR.iniciar(a,b,{ia:[true,true],nomes:['A','B'],semente:101});
{
  const g=iniciar('kr','nl'),[p,q]=g.jog;
  AR.manterMao(p);AR.manterMao(q);g.vez=p.i;g.fase='acao';
  p.mao=[];
  const u=AR.invocar(p,'a_kr_5');
  for(const [i,seq] of H.receitas.entries()){
    if(i<6)p.mao=[];
    for(const s of seq)H.escrita(p,s);
    assert.ok(AR.acaoNacao(p,'compor-escritura'));
    assert.ok(p.escrituras.some(c=>c.id===H.cartasReceita[i]));
  }
  assert.equal(u.id,'a_kr_21');
  assert.equal(AR.atk(u),10);
  assert.equal(p.lider.nivel,2);
  assert.ok(p.mao.some(c=>c.id==='a_kr_20'));
  const navio=AR.invocar(q,'a_nl_4');
  H.mare(4);
  assert.equal(AR.atk(navio),navio.d.atk+1);
  assert.equal(AR.vida(navio),navio.d.vida+1);
  const terra=Array.from({length:3},()=>AR.invocar(p,'a_kr_1'));
  assert.equal(AR.filtrarMare([...terra,navio]).length,3);
  q.mortos.push('a_nl_7');
  p.mao=[]; // mantenha espaço para a devolução causada pela cheia
  H.mare(1);
  assert.equal(g.mare,2);
  assert.equal(AR.vida(q.campo.find(x=>x.id==='a_nl_7')),3);
  assert.equal(p.campo.length,3);
  q.mortos.push('a_nl_7');
  H.mare(3);H.mare(3);
  assert.equal(q.campo.filter(x=>x.id==='a_nl_7').length,1);
  assert.ok(q.flutuante);
}
{
  const g=iniciar('mx','nl'),[p,q]=g.jog;
  g.vez=p.i;p.mao=[];p.inf=1;
  AR.paraMao(p,'a_mx_1');
  assert.ok(AR.jogar(p,p.mao[0]));
  assert.equal(p.inf,0);assert.equal(p.divida,2);
  g.vez=p.i;
  assert.ok(AR.acaoNacao(p,'ritual',p.campo[0]));
  assert.equal(p.divida,0);
  H.divida(p,7);H.divida(p,-7);
  assert.ok(p.coroa);
  assert.ok(p.campo.some(u=>u.id==='a_mx_7'));
  p.capital=1;
  const a=AR.invocar(q,'a_nl_7');
  assert.equal(AR.preverCombate(q.i,[{a,b:null}]).restante,1);
  assert.ok(p.coroa);
  AR.danoCapital(p,10);
  assert.equal(p.capital,1);assert.equal(p.coroa,false);
  H.divida(p,3);H.divida(p,-3);
  assert.equal(p.lider.nivel,2);
  H.divida(p,9);assert.equal(g.vencedor,q.i);
}
{
  const criar=()=>new Function('avisarErro',arquivos.map(ler).join('\n')+'\nreturn AR;')(msg=>{throw Error(msg)});
  const motores=[criar(),criar()];
  motores.forEach((a,i)=>{
    const g=a.iniciar('kr','nl',{ia:[true,true],nomes:['A','B'],semente:76});
    g.vez=0;g.online={eu:i};
    a.rede={enviar:msg=>assert.equal(motores[1-i].receber(JSON.parse(JSON.stringify(msg))),'ok')};
  });
  const [a,b]=motores;
  assert.ok(a.acaoNacao(a.estado().jog[0],'V'));
  assert.equal(b.estado().jog[0].tinta,'V');
  assert.equal(a.resumo(),b.resumo());
}
console.log('79 artes, mapa, 20 receitas, transformação, maré, crédito, sacrifício, ascensões e Coroa OK.');
