/* Campanhas independentes por nação. Cada vitória abre uma escolha para a próxima expedição. */
function arConquista(origem, ids, armazenamento) {
  const chave='ln-conquista-v1-'+origem;
  const comuns=ids.filter(id=>id!==origem && id!=='pg');
  const total=comuns.length+1;
  const niveis=['normal','dificil','mestre','lendario','imperador'];
  const apoios=[
    {nome:'Caravana',id:'a_gl_rota',icone:'🧭'},
    {nome:'Arsenal',id:'a_gl_polvora',icone:'💣'},
    {nome:'Curandeiros',id:'a_gl_balsamo',icone:'✦'},
    {nome:'Cornetas',id:'a_gl_chifre',icone:'📯'}
  ];
  // Comércio, artilharia, proteção ou ofensiva. A afinidade não depende da ordem dos scripts.
  const afinidade={in:2,ca:0,vn:3,mx:1,nl:0,kr:2,ma:0,pt:0,cn:0,eg:0,es:0,oe:1,ru:1,dr:1,gr:1,br:2,au:2,jp:2,pe:2,pg:2,ie:3,no:3,mn:3,rm:3,th:3};
  const apoio=id=>apoios[afinidade[id]??0];
  let salvo=true, dados;
  try { dados=JSON.parse(armazenamento().getItem(chave)); } catch { salvo=false; }
  const terras=[...new Set(Array.isArray(dados?.terras)?dados.terras:[])].filter(id=>comuns.includes(id));
  if(terras.length===comuns.length && dados?.terras.includes('pg')) terras.push('pg');
  let reserva=Math.min(3,terras.length,Math.max(0,Number.isInteger(dados?.reserva)?dados.reserva:0));
  let premio=['escolha','alianca','explorar'].includes(dados?.premio) && terras.length && terras.length<total ? dados.premio : '';
  function salvar(){
    try { armazenamento().setItem(chave,JSON.stringify({terras,reserva,premio})); salvo=true; }
    catch { salvo=false; }
  }
  function alvos(){return terras.length===total?[]:terras.length===comuns.length?['pg']:comuns.filter(id=>!terras.includes(id));}
  function etapa(){
    const n=terras.length, final=n===comuns.length;
    const chefe=final || (n+1)%5===0;
    const nivel=final?'imperador':niveis[Math.min(3,Math.floor(n/5)+(chefe?1:0))];
    const aliado=premio==='alianca'?terras.at(-1):null;
    const evento=final?'Mundo primordial':chefe?'Capital fortificada':n%4===2?'Rota de comércio':'';
    return {nivel,chefe,final,evento,aliado,reserva,apoio:aliado?apoio(aliado).id:null,
      explorar:premio==='explorar',reforco:final?3:chefe?2:0,comercio:evento==='Rota de comércio'};
  }
  function vencer(id){
    if(premio==='escolha'||!alvos().includes(id))return false;
    terras.push(id);
    premio=terras.length===total?'':'escolha';
    salvar();
    return true;
  }
  function escolher(op){
    if(premio!=='escolha')return false;
    if(op==='reserva' && reserva<3){reserva++;premio='';}
    else if(op==='alianca'||(op==='explorar' && reserva===3))premio=op;
    else return false;
    salvar();
    return true;
  }
  return {terras,total,alvos,etapa,vencer,escolher,apoio,get salvo(){return salvo;},
    get escolherPremio(){return premio==='escolha';},
    reiniciar(){terras.length=0;reserva=0;premio='';salvar();}};
}
