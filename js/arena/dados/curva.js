/* Curva inicial por orçamento de poder, não por distribuição fixa de atributos.
 * Unidades frágeis/agressivas, defensores e cartas utilitárias conservam seus papéis. */
const AR_CURVA_INICIAL=Object.freeze({0:2,1:3,2:5,3:7,4:9});
const AR_CURVA_HABILIDADE=d=>!!(d.grito||d.ouvir||d.manual||d.efeito||d.bencao||d.kw?.some(k=>['barreira','robusto','elusivo','rapido','acelerado','regenera','drenar','furia','esmagar','ginga'].includes(k)));
(()=>{
  for(const d of Object.values(AR_CARTAS)){
    if(d.tipo!=='unidade'||!(d.custo in AR_CURVA_INICIAL)||d.peste||d.climax||d.desperto||d.heroi?.nivel>1)continue;
    const minimo=d.atk>0?1:0,orcamento=Math.max(minimo+1,AR_CURVA_INICIAL[d.custo]-Number(AR_CURVA_HABILIDADE(d)&&d.custo>=2));
    // Preserve o perfil dos atributos impressos, corte excessos sem criar uma série de clones.
    const proporcao=d.atk/Math.max(1,d.atk+d.vida);
    let a=Math.min(d.atk,d.custo+1),v=Math.min(d.vida,d.custo+2);
    while(a+v>orcamento){
      if(a>minimo&&(v<=1||(a/(a+v))>proporcao))a--;else if(v>1)v--;else a--;
    }
    d.atk=a;d.vida=Math.max(1,v);
  }
})();
