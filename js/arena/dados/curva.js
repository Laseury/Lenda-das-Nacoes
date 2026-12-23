/* Curva de abertura, após a calibração nacional. Reduz os valores impressos,
 * não penaliza bônus conquistados durante a partida nem transformações tardias. */
const AR_CURVA_INICIAL = Object.freeze({0:[1,1],1:[1,2],2:[2,3],3:[3,4],4:[4,5]});
(()=>{
  for(const d of Object.values(AR_CARTAS)){
    if(d.tipo!=='unidade'||!(d.custo in AR_CURVA_INICIAL)||d.peste||d.climax||d.desperto||d.heroi?.nivel>1)continue;
    const [atk,vida]=AR_CURVA_INICIAL[d.custo];
    d.atk=Math.min(atk,Math.max(d.atk>0?1:0,d.atk-1));
    d.vida=Math.min(vida,Math.max(1,d.vida-1));
  }
})();
