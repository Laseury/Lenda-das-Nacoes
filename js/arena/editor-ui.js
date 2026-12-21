/* Interface do construtor da Arena. Um deck customizado mantém líder, saga e nação. */
const AR_EDITOR_UI=(()=>{
  const $=s=>document.querySelector(s);
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let dlg,id,nome,uid,lista,callback,filtro,tipos,raras,msg='';
  const rótulos={comum:'Comum',rara:'Rara',epica:'Épica',lendaria:'Lendária',unidade:'Personagem',tatica:'Tática',segredo:'Segredo',continua:'Contínua',equipamento:'Equipamento'};
  function selecionado(id){
    try{const k=localStorage.getItem('arena-lista-'+id);return AR_EDITOR.carregar().find(d=>d.nacao===id&&d.uid===k)||null;}catch{return null;}
  }
  function selecionar(id,key){
    try{localStorage.setItem('arena-lista-'+id,key||'');}catch{}
  }
  const listas=id=>{const d=selecionado(id);return d?d.cartas:null;};
  function bloco(id){
    const d=selecionado(id);
    return '<div class="ar-bloco ar-custom"><span>Seu deck</span><div class="ar-ops"><button class="ar-op" data-ar="editor-arena">🛠 '+esc(d?d.nome:'Construir deck')+'</button>'+(d?'<button class="ar-op" data-ar="deck-original">Usar original</button>':'')+'</div></div>';
  }
  function abrir(nacao,onchange){
    id=nacao;callback=onchange;const d=selecionado(id);
    nome=d?.nome||AR_DECKS[id].nome+' — personalizado';uid=d?.uid||null;lista=new Map(d?.cartas||AR_EDITOR.construir(id));filtro='';tipos='';raras='';msg='';
    if(!dlg){
      dlg=document.createElement('dialog');dlg.className='ar-editor';dlg.setAttribute('aria-label','Editor de decks da Arena');document.body.append(dlg);
      dlg.addEventListener('click',clicar);
      dlg.addEventListener('input',e=>{if(e.target.id==='ar-ed-nome')nome=e.target.value;if(e.target.id==='ar-ed-busca'){filtro=e.target.value;renderCartas();}});
      dlg.addEventListener('change',e=>{
        if(e.target.id==='ar-ed-tipo'){tipos=e.target.value;renderCartas();}
        if(e.target.id==='ar-ed-raridade'){raras=e.target.value;renderCartas();}
        if(e.target.id==='ar-ed-custo'){renderCartas();}
      });
      dlg.addEventListener('dragstart',e=>{const x=e.target.closest('[data-cid]');if(x)e.dataTransfer.setData('text/plain',x.dataset.cid);});
      dlg.addEventListener('dragover',e=>{if(e.target.closest('.ar-ed-lista,.ar-ed-cartas'))e.preventDefault();});
      dlg.addEventListener('drop',e=>{if(!e.target.closest('.ar-ed-lista,.ar-ed-cartas'))return;e.preventDefault();const cid=e.dataTransfer.getData('text/plain');alterar(cid,e.target.closest('.ar-ed-lista')?1:-1);});
    }
    render();dlg.showModal();
  }
  function render(){
    const D=AR_DECKS[id], saved=AR_EDITOR.carregar().filter(d=>d.nacao===id);
    dlg.innerHTML='<header><div><h2>Construtor de decks</h2><p>'+esc(D.pais.nome)+' · '+esc(D.nome)+'</p></div><button class="btn" data-ed="fechar">Fechar ✕</button></header>'+
      '<div class="ar-ed-top"><label>Nome do deck<input id="ar-ed-nome" maxlength="60" value="'+esc(nome)+'"></label><label>Meus decks<select id="ar-ed-salvos"><option value="">Selecionar…</option>'+saved.map(d=>'<option value="'+esc(d.uid)+'" '+(uid===d.uid?'selected':'')+'>'+esc(d.nome)+'</option>').join('')+'</select></label><button class="btn" data-ed="novo">Novo</button><button class="btn" data-ed="abrir">Abrir</button><button class="btn" data-ed="duplicar">Duplicar</button><button class="btn" data-ed="excluir">Excluir</button></div>'+
      '<div class="ar-ed-top"><strong>Construção automática:</strong>'+AR_EDITOR.estilos.map(e=>'<button class="btn pequeno" data-ed="'+e+'">'+e.charAt(0).toUpperCase()+e.slice(1)+'</button>').join('')+'<button class="btn pequeno" data-ed="limpar">Limpar lista</button></div>'+
      '<div class="ar-ed-grid"><section><div class="ar-ed-filtros"><input id="ar-ed-busca" type="search" placeholder="Pesquisar cartas" value="'+esc(filtro)+'"><select id="ar-ed-tipo" aria-label="Tipo"><option value="">Todos os tipos</option>'+['unidade','tatica','segredo','continua','equipamento'].map(t=>'<option value="'+t+'" '+(tipos===t?'selected':'')+'>'+rótulos[t]+'</option>').join('')+'</select><select id="ar-ed-raridade" aria-label="Raridade"><option value="">Todas raridades</option>'+['comum','rara','epica','lendaria'].map(t=>'<option value="'+t+'" '+(raras===t?'selected':'')+'>'+rótulos[t]+'</option>').join('')+'</select><select id="ar-ed-custo" aria-label="Custo"><option value="">Qualquer custo</option>'+Array.from({length:11},(_,i)=>'<option>'+i+'</option>').join('')+'</select></div><div class="ar-ed-cartas"></div></section><section class="ar-ed-deck"><div class="ar-ed-resumo"></div><div class="ar-ed-lista"></div></section></div>'+
      '<footer><div><button class="btn" data-ed="importar">Importar código</button><button class="btn" data-ed="exportar">Exportar código</button></div><span role="status" id="ar-ed-msg">'+esc(msg)+'</span><button class="btn primario" data-ed="salvar">Salvar e usar</button></footer><textarea id="ar-ed-codigo" hidden rows="4" placeholder="Cole ou copie o código do deck"></textarea>';
    renderCartas();renderLista();
  }
  function htmlCarta(d){
    const img=d.arte&&typeof ARTES!=='undefined'&&ARTES.has(d.arte),num=lista.get(d.id)||0,rar=AR_EDITOR.raridade(d);
    return '<article class="ar-ed-carta '+rar+'" draggable="true" data-cid="'+d.id+'"><div class="ar-ed-img" '+(img?'style="background-image:url(arte/'+d.arte+'.jpg)"':'')+'>'+(!img?esc(d.icone||'⚔️'):'')+'<b>💎'+d.custo+'</b><small>'+esc(rótulos[rar])+'</small></div><strong>'+esc(d.nome)+'</strong><small>'+esc(rótulos[d.tipo])+(d.tipo==='unidade'?' · '+d.atk+'/'+d.vida:'')+'</small><p>'+esc((d.kw||[]).map(k=>AR_KW[k]?.nome).join(' · ')+(d.texto?' · '+d.texto:''))+'</p><button class="btn pequeno" data-ed="add" data-cid="'+d.id+'" '+(num>=AR_EDITOR.limite(d)?'disabled':'')+'>＋ '+num+'/'+AR_EDITOR.limite(d)+'</button></article>';
  }
  function renderCartas(){
    const custo=dlg.querySelector('#ar-ed-custo')?.value||'';
    const a=AR_EDITOR.colecao(id).filter(d=>(!tipos||d.tipo===tipos)&&(!raras||AR_EDITOR.raridade(d)===raras)&&(!custo||d.custo===+custo)&&(!filtro||(d.nome+' '+(d.texto||'')+' '+(d.kw||[]).map(k=>AR_KW[k]?.nome).join(' ')).toLocaleLowerCase('pt-BR').includes(filtro.toLocaleLowerCase('pt-BR')))).sort((a,b)=>a.custo-b.custo||a.nome.localeCompare(b.nome));
    dlg.querySelector('.ar-ed-cartas').innerHTML=a.map(htmlCarta).join('')||'<p>Nenhuma carta encontrada.</p>';
  }
  function renderLista(){
    const v=AR_EDITOR.validar(id,[...lista]),curva=Array(11).fill(0),categorias={};
    for(const [cid,n] of lista){const d=AR_CARTAS[cid];curva[Math.min(10,d.custo)]+=n;categorias[d.tipo]=(categorias[d.tipo]||0)+n;}
    dlg.querySelector('.ar-ed-resumo').innerHTML='<h3>Meu deck <span class="'+(v.ok?'ok':'')+'">'+v.total+'/40</span></h3><div class="ar-ed-curva" aria-label="Curva de Influência">'+curva.map((n,i)=>'<div title="'+i+': '+n+' cartas"><b>'+n+'</b><i style="height:'+Math.max(2,n*3)+'px"></i><span>'+i+'</span></div>').join('')+'</div><small>'+Object.entries(categorias).map(([t,n])=>n+' '+rótulos[t]).join(' · ')+'</small><p class="'+(v.ok?'ok':'')+'">'+(v.ok?'✓ Válido':esc(v.erros.join(' ')))+'</p>';
    dlg.querySelector('.ar-ed-lista').innerHTML=[...lista].sort((a,b)=>AR_CARTAS[a[0]].custo-AR_CARTAS[b[0]].custo).map(([cid,n])=>'<div draggable="true" data-cid="'+cid+'"><span>💎'+AR_CARTAS[cid].custo+'</span><strong>'+esc(AR_CARTAS[cid].nome)+'</strong><b>×'+n+'</b><button class="btn pequeno" data-ed="sub" data-cid="'+cid+'" aria-label="Remover '+esc(AR_CARTAS[cid].nome)+'">−</button></div>').join('');
    dlg.querySelector('[data-ed=salvar]').disabled=!v.ok;
  }
  function alterar(cid,n){if(!AR_EDITOR.colecao(id).some(d=>d.id===cid))return;const atual=lista.get(cid)||0;if(n>0&&(atual>=AR_EDITOR.limite(AR_CARTAS[cid])||[...lista.values()].reduce((a,b)=>a+b,0)>=40))return;if(atual+n>0)lista.set(cid,atual+n);else lista.delete(cid);renderCartas();renderLista();}
  function status(s){msg=s;dlg.querySelector('#ar-ed-msg').textContent=s;}
  function clicar(e){
    const b=e.target.closest('[data-ed]');if(!b)return;const k=b.dataset.ed;
    try{
      if(k==='fechar'){dlg.close();return;}
      if(k==='add'||k==='sub'){alterar(b.dataset.cid,k==='add'?1:-1);return;}
      if(AR_EDITOR.estilos.includes(k)){lista=new Map(AR_EDITOR.construir(id,k));nome=AR_DECKS[id].pais.nome+' — '+k;uid=null;render();return;}
      if(k==='novo'){uid=null;nome=AR_DECKS[id].pais.nome+' — novo';lista=new Map();render();return;}
      if(k==='limpar'){lista.clear();renderCartas();renderLista();return;}
      if(k==='duplicar'){uid=null;nome=(nome+' (cópia)').slice(0,60);render();return;}
      if(k==='abrir'||k==='excluir'){
        const d=AR_EDITOR.carregar().find(x=>x.uid===dlg.querySelector('#ar-ed-salvos').value&&x.nacao===id);
        if(!d){status('Selecione um deck salvo.');return;}
        if(k==='excluir'){if(!confirm('Excluir '+d.nome+'?'))return;AR_EDITOR.excluir(d.uid);if(selecionado(id)?.uid===d.uid)selecionar(id,'');uid=null;callback?.();render();return;}
        uid=d.uid;nome=d.nome;lista=new Map(d.cartas);render();return;
      }
      const code=dlg.querySelector('#ar-ed-codigo');
      if(k==='exportar'){code.hidden=false;code.value=AR_EDITOR.exportar({nacao:id,nome,cartas:[...lista]});code.select();status('Copie o código selecionado.');return;}
      if(k==='importar'){if(code.hidden){code.hidden=false;code.focus();status('Cole o código abaixo e clique Importar novamente.');return;}const d=AR_EDITOR.importar(code.value);if(d.nacao!==id)throw Error('Selecione a nação '+d.nacao+' no mapa antes de importar.');uid=null;nome=d.nome;lista=new Map(d.cartas);render();return;}
      if(k==='salvar'){
        if(!nome.trim())throw Error('Dê um nome ao deck.');
        const d={uid:uid||('d'+Date.now().toString(36)+Math.random().toString(36).slice(2)),nacao:id,nome:nome.trim().slice(0,60),cartas:[...lista]};
        AR_EDITOR.salvar(d);selecionar(id,d.uid);dlg.close();callback?.();
      }
    }catch(err){status(err.message);}
  }
  return{abrir,bloco,listas,selecionar};
})();
