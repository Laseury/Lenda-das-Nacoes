/* Regressão das lições e das reanimações manuais: node ferramentas/testar-academia.js */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const arquivos=[...ler('index.html').matchAll(/src="(js\/(?:comum\/artes|arena\/(?:dados\/[^"?]+|motor|politica|ia|tutorial))\.js)(?:\?[^"\s]*)?"/g)].map(m=>m[1]);
function carregar(){
  const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  return new Function('avisarErro','console','localStorage',arquivos.map(ler).join('\n')+'\nreturn {AR,D:AR_DECKS,C:AR_CARTAS,IA:AR_IA,T:AR_TUTORIAL,auPodeReanimar};')(m=>{throw Error(m)},{...console,warn:()=>{}},localStorage);
}

const {AR,D,C,T}=carregar(),ids=Object.keys(D);
assert.deepEqual(Object.keys(T.nacional).sort(),ids.slice().sort());
let etapas=0,manuais=0;
for(const id of ids){
  const abertura=T.maoInicial(id);assert.equal(abertura.length,4,id+' mão de estudo');
  const t=T.iniciar(id,false);
  for(let idx=0;idx<t.metas.length;idx++){
    const m=t.metas[idx];let g,p,r;
    AR.ouvinte=null;
    g=AR.iniciar(id,id==='br'?'mn':'br',{ia:[false,true],semente:Number(process.env.SEMENTE||818),tutorial:true,maoTreino:abertura});
    p=g.jog[0];r=g.jog[1];
    T.preparar(t,g);AR.ouvinte=(k,d)=>T.observar(t,k,d,0);
    const msg=id+' / '+m.titulo;
    const atual=()=>T.atualizar(t,p,g);
    assert.equal(atual().pronto,false,msg+' não conclui ao montar o cenário');
    function al(x){return x==null?null:x[0]==='a'?p.campo[+x.slice(1)]:r.campo[+x.slice(1)];}
    function pend(){
      const q=g.pendente;if(!q)return false;
      if(q.tipo==='descobrir')return AR.escolherDescoberta(p,q.opcoes[0]);
      if(q.tipo==='evento')return AR.escolherEvento(p,q.opcoes[0]);
      if(q.tipo==='ano')return AR.responderAno(p,q.opcoes[0]);
      if(q.tipo==='troca')return AR.manterMao(p);
      if(q.tipo==='mao')return AR.responderMao(p,p.mao.slice(0,q.n).map(c=>c.uid));
      if(q.tipo==='heroi')return AR.escolherHeroi(p,q.opcoes[0]);
      throw Error(msg+' pendência '+q.tipo);
    }
    function passo(){
      if(g.pendente)return pend();
      const q=g.jog[g.vez];
      if(q.i===1)return T.treinar(t,q,g);
      if(g.fase==='bloqueio')return AR.bloquear(p,{});
      return AR.passar(p);
    }
    function ate(fn){let n=0;while(!fn()&&g.vencedor===null&&n++<40){assert.ok(passo(),msg+' passo '+g.fase);atual();}assert.ok(fn(),msg+' tempo de espera');}
    function vez(){ate(()=>g.vez===0&&!g.pilha.length&&g.fase==='acao'&&!g.pendente);}
    const play=(id,a,op={})=>{
      const c=p.mao.find(x=>x.id===id);assert.ok(c,msg+' carta '+id);
      if(a==null&&c.d.alvo&&!c.d.alvo.opcional)a=AR.alvos(p,c.d.alvo)[0];
      assert.ok(AR.jogar(p,c,a,null,op),msg+' jogar '+id);
    };
    const roteiro=idx===0?[['manter']]:idx===1?[['primeira']]:m.roteiro;
    for(const [k,a,b,c] of roteiro){
      if(k==='manter'){assert.ok(AR.manterMao(p));}
      else if(k==='descobrir'||k==='evento'){ate(()=>!!g.pendente);assert.equal(g.pendente.tipo,k==='evento'?'evento':'descobrir');assert.ok(pend());}
      else if(k==='rodada'){const n=g.rodada;ate(()=>g.rodada>n);}
      else if(k==='bloquear'){ate(()=>g.vez===0&&g.fase==='bloqueio');const x=g.combate.pares[0];assert.ok(AR.bloquear(p,{[x.a.uid]:p.campo[0]}));}
      else {
        vez();
        if(k==='primeira')play(p.mao[0].id,null);
        if(k==='jogar')play(a,al(b),c);
        if(k==='poder'){const d=AR.poderAtual(p);assert.ok(AR.usarPoder(p,al(a)||(d.alvo&&!d.alvo.opcional?AR.alvos(p,d.alvo)[0]:null),b),msg+' líder');}
        if(k==='atacar')assert.ok(AR.atacar(p,a.map(i=>p.campo[i])),msg+' ataque');
        if(k==='bencao'){const u=p.campo[a];assert.ok(AR.usarBencao(p,u,AR.alvosBencao(p,u)[0]||null),msg+' bênção');}
        if(k==='nacao')assert.ok(AR.acaoNacao(p,a,b==null?null:p.campo[b]),msg+' comando '+a);
        if(k==='manual'){
          const ops=AR.ativacoes(p),x=ops.find(x=>x.fonte.id===a&&(!b||x.k.endsWith('-'+b)));assert.ok(x,msg+' fonte '+a+' indisponível');
          assert.ok(AR.acaoNacao(p,x.k,x.alvo),msg+' manual');assert.equal(AR.acaoNacao(p,x.k,x.alvo),false,msg+' repetição');manuais++;
        }
        if(k==='escritura'){assert.ok(p.escrituras.length,msg+' escritura não composta');const c=p.escrituras[0];assert.ok(AR.jogar(p,c),msg+' ativação escritura');}
        if(k==='oferta')assert.ok(AR.ofertar(p,p.mao.find(x=>x.id===a),b),msg+' oferenda');
      }
      atual();
    }
    if(!t.pronto)ate(()=>atual().pronto);
    assert.ok(atual().pronto,msg+' conclusão');assert.equal(t.feitas.size,idx+1,msg+' conta só uma etapa');
    if(idx<t.metas.length-1)assert.ok(T.avancar(t));else assert.ok(t.completo&&T.concluido(id));
    etapas++;console.log('OK '+msg);
  }
}
// O modo local não altera a abertura online.
{
  const x=carregar(),y=carregar(),op={ia:[false,false],semente:881,online:{eu:0}};
  x.AR.iniciar('jp','br',op);const g=y.AR.iniciar('jp','br',{...op,tutorial:true,maoTreino:T.maoInicial('jp')});
  assert.equal(x.AR.resumo(),y.AR.resumo());assert.throws(()=>y.T.preparar(y.T.iniciar('jp'),g));
}
assert.equal(manuais,Object.values(C).filter(c=>c.manual).length);
console.log('Academia: '+ids.length+' nações, '+etapas+' etapas, '+manuais+' fontes manuais.');

// Controladores da faixa guiada, progresso real e transição sem perder a lição.
{
  const x=carregar(),a=x.AR,T=x.T;
  const t=T.iniciar('kr',false);
  const g=a.iniciar('kr','br',{ia:[false,true],tutorial:true,maoTreino:T.maoInicial('kr'),semente:51});
  T.preparar(t,g);
  const p=g.jog[0],E={tutorial:t,replay:null,leituras:[]};
  const elem=()=>({hidden:false,innerHTML:'',dataset:{},classList:{remove(){},add(){},toggle(){}},style:{setProperty(){}},getClientRects(){return [1]},querySelectorAll(){return []}});
  const els={'#ar-tutorial':elem(),'#ar-jogo':elem(),'#ar-fim':elem(),'#ar-nacao':elem(),'#ar-cemiterio':elem()};
  let aberta=null;const tela=ler('js/arena/mesa.js'),ini=tela.indexOf('  function renderTutorial(){'),fim=tela.indexOf('  function renderMercado()',ini);
  const ctl=new Function('$','G','eu','E','EU','AR','AR_TUTORIAL','AR_MAPA','nomePais','esc','bandeira','document','podeAgir','parar','iniciarPartida',tela.slice(ini,fim)+'\nreturn {renderTutorial,novaEtapa};')(
    k=>els[k],()=>g,()=>p,E,0,a,T,{PAISES:{kr:{cor:'#fff'}}},()=> 'Coreia',x=>x,()=>'',{querySelectorAll:()=>[]},()=>a.minhaVez(p),()=>{},(decks,op)=>aberta={decks,op}
  );
  ctl.renderTutorial();assert.match(els['#ar-tutorial'].innerHTML,/Mão inicial/);
  assert.match(els['#ar-tutorial'].innerHTML,/Recomeçar etapa/);
  assert.ok(a.manterMao(p));ctl.renderTutorial();assert.match(els['#ar-tutorial'].innerHTML,/Próxima etapa/);
  assert.equal(T.iniciar('kr').idx,1,'retoma na etapa seguinte');
  ctl.novaEtapa();assert.equal(t.idx,1);assert.equal(aberta.op.licao,t);assert.equal(aberta.op.tutorial,true);
  ctl.novaEtapa(true);assert.equal(t.idx,1,'reiniciar a etapa não avança');
  assert.equal(t.feitas.size,1);
}
// Fixtures iguais em ambos os motores, incluindo as fontes preparadas.
function opala(ctx,online){
  const a=ctx.AR,g=a.iniciar('au','br',{ia:[false,false],semente:381,online});
  a.manterMao(g.jog[0]);a.manterMao(g.jog[1]);const p=g.jog[0];
  g.vez=0;g.rodada=5;g.fase='acao';g.pilha=[];p.campo=[];p.saga.leis.add('au_leito');
  p.auVeios=['a_au_cucaburra','a_au_vombate','a_au_canguru'];
  const galeria={id:'a_au_galeria',d:ctx.C.a_au_galeria,dono:0,uid:900};p.continuas.push(galeria);
  p.saga.d.ouvir(p,'rodada',{});galeria.d.ouvir(galeria,p,'rodada',{});
  return {g,p};
}
{
  const x=carregar(),y=carregar(),{g,p}=opala(x,{eu:0}),b=opala(y,{eu:1});
  assert.equal(p.campo.length,0,'início não revive automaticamente');assert.equal(p.auVeios.length,3);
  assert.equal(x.AR.resumo(),y.AR.resumo());
  assert.ok(x.AR.podeReanimarOpala(p,'leito')&&x.AR.podeReanimarOpala(p,'galeria'));
  g.vez=1;assert.equal(x.AR.acaoNacao(p,'opala-leito'),false);g.vez=0;
  g.pilha.push({p:1});assert.equal(x.AR.acaoNacao(p,'opala-leito'),false);g.pilha=[];
  x.AR.rede={enviar:m=>assert.equal(y.AR.receber(m),'ok')};
  assert.ok(x.AR.acaoNacao(p,'opala-galeria'));assert.equal(g.vez,0,'não perde a prioridade');
  assert.equal(p.campo[0].id,'a_au_cucaburra');assert.equal(p.auVeios.length,2);
  assert.equal(x.AR.acaoNacao(p,'opala-galeria'),false,'uma por rodada');
  assert.ok(x.AR.acaoNacao(p,'opala-leito'));assert.equal(p.campo[1].id,'a_au_vombate');assert.equal(p.auVeios.length,1);
  assert.equal(x.AR.resumo(),y.AR.resumo());assert.equal(b.p.auVeios.length,1);
  g.rodada++;assert.equal(x.AR.podeReanimarOpala(p,'leito'),false,'expira sem nova preparação');
}
{
  const x=carregar(),{g,p}=opala(x,null),a=x.AR;
  while(p.campo.length<a.CAMPO_MAX)a.invocar(p,'a_au_cucaburra');
  assert.equal(a.acaoNacao(p,'opala-leito'),false);assert.equal(p.auVeios.length,3,'não gasta com banco cheio');
  a.retirar(p.campo[0],true);p.auVeios=['a_au_vombate'];
  assert.equal(a.acaoNacao(p,'opala-galeria'),false);assert.equal(p.auVeios.length,1,'Galeria exige dois Veios');
  // A IA conhece o novo comando e o usa no instinto quando permitido.
  assert.ok(x.IA.instinto(p));assert.equal(p.auVeios.length,0);assert.equal(g.vez,0);
}
