# Perfis de poder — análise dos 28 decks (rodadas)

## Critério

- **Aggro**: pressão nas rodadas 1–4; idealmente acelera nas rodadas 3–5 e perde força relativa depois. O jogo ainda tem abertura lenta, não se espera vitória na rodada 1.
- **Midrange**: estabelece o banco primeiro e deve atingir seu maior retorno nas rodadas 4–6, com capacidade de finalizar nas rodadas 5–8.
- **Combo/Controle**: prepara uma sequência, acumula recursos ou impede ataques; pico normalmente nas rodadas 7–10. Algumas condições, como as Barcas do Egito, são explicitamente tardias.

São classificações recomendadas de design, não rótulos absolutos. Decks híbridos foram classificados pelo plano de vitória que vale preservar. Não foram alteradas as estatísticas ou listas nesta revisão.

## Simulação

Executar `node ferramentas/analisar-arquetipos.js 1` para repetir 756 partidas (cada confronto em ambos os lados, 54 partidas por deck). O teste usa a IA Instinto, mão inicial mantida e sementes iguais em cada par espelhado; não treina nem modifica o progresso da IA. As faixas 1–3, 4–6, 7–10 e 11+ medem a variação líquida de Capital por rodada observada (inclui cura e dano à própria Capital); não representam dano puro nem força completa das Sagas. Especialmente nos decks com vitória alternativa, não se deve julgar o poder apenas pela Capital. As taxas variam com as sementes e o estilo de jogo humano.

| Nação | Arquétipo recomendado | Pico desejado | Vitória com nova Contramedida | Diagnóstico / recomendação |
|---|---|---|---:|---|
| Mongólia | Aggro | R3–5 | 72,2% | Pico inicial já existe; ajustar a explosão de cargas, sem tornar melhor o final. |
| Brasil | Aggro de bando | R3–5 | 64,8% | A Batucada mantém muita força tardia; reduzir o ganho tardio, sem perder a Ginga. |
| Bahamas | Aggro de saque | R3–5 | 29,6% | Ouro demora para virar pressão; melhorar recrutas e gasto precoce condicionado a ataques. |
| México | Aggro de tempo | R2–5 | 35,2% | Crédito adianta campo, mas cobrar dívida depois deve equilibrar; dar retorno imediato a oferendas sem tornar crédito gratuito. |
| Velho Oeste | Aggro de tempo | R3–5 | 35,2% | Recompensas e remoções precisam resultar em ataques rápidos, não só em valor reativo. |
| Nigéria | Aggro/Tempo | R2–5 | 51,9% | A Máscara Solar já dá pressão; manter a transição para cartas defensivas sem escala excessiva. |
| Japão | Midrange de evolução | R4–6 | 61,1% | Evoluções finais dominam; transferir parte do poder para o Samurai, reduzir exageros tardios. |
| Tailândia | Midrange de duelo | R4–6 | 50,0% | Arun deve ter janela sólida de combate no meio sem dispensar proteção. |
| Transilvânia | Midrange de ciclo | R4–6 | 53,7% | Noites fortes alternadas com Dias de preparação; evitar Drenar tornar toda partida longa. |
| Austrália | Midrange de recursão | R4–6 | 33,3% | Retorno de guardiões e Veios precisa gerar mais valor no meio. |
| Marrocos | Midrange de economia | R4–6 | 22,2% | Caravana vulnerável, entregas insuficientes; reforçar escolta e retorno da segunda entrega. |
| Países Baixos | Midrange de marés | R4–6 | 46,3% | Maré alta e frota devem criar janela clara de domínio no meio. |
| Índia | Midrange de valor | R5–7 | 70,4% | Votos e proteção escalam demais em R7–10; deslocar parte do retorno ao meio, diminuir excesso tardio. |
| Vietnã | Midrange ofensivo | R4–6 | 38,9% | Formação coordenada requer montagem; melhorar o primeiro retorno da formação, não todas as unidades iniciais. |
| Indonésia | Midrange de domínio | R5–7 | 38,9% | Ilhas têm retorno lento; melhorar ocupação/defesa no meio sem antecipar benefícios excessivos. |
| Espanha | Combo | R7–10 | 50,0% | Cinco Palos e El Duende; preservar sequência e contra-jogo. |
| Grécia | Combo de combate | R7–10 | 64,8% | Trabalhos vencem independentemente da Vida rival; examinar facilidade de completar vários de uma vez. |
| Nórdicos | Combo de crescimento | R7–10 | 66,7% | Agitar e Tentáculo escaláveis; reduzir aceleração explosiva ou excesso de crescimento, mantendo o Kraken. |
| Portugal | Combo/Controle de valor | R7–10 | 75,9% | Descobertas + Saudade/Fado sustentam vantagem por muito tempo; limitar geração acumulada e conversão repetida. |
| Pangeia | Controle/eventos | R7–10 | 59,3% | Eras têm retorno progressivo; garantir que o Clímax seja tardio, sem bloquear toda a abertura. |
| Irlanda | Combo de campeão | R7–10 | 55,6% | Cú Chulainn e Gáe Bulg; a ascensão da rodada 10 já define o pico. |
| China | Combo/valor do zodíaco | R7–10 | 48,1% | Bênçãos e desconto precisam montar uma sequência; preservar recompensa tardia. |
| Rússia | Controle de congelamento | R7–10 | 38,9% | Gelo segura o começo, mas precisa transformar controle em finalização no meio-final. |
| Incas | Combo de transformação | R7–10 | 59,3% | Pachakuti depende da aceleração solar; permitir retorno na janela tardia sem inflar as cartas iniciais. |
| Roma | Controle de expansão | R7–10 | 25,9% | Capturas/províncias devem dar vantagem acumulada e Triunfo confiável; não buffar todos os Legionários. |
| Egito | Controle tardio | R10+ | 68,5% | A Barca já tem condição clara na R10; evitar excesso de proteção e múltiplas finalizações fáceis. |
| Coreia do Sul | Combo de escrituras | R7–10 | 40,7% | Letras e ativação manual: facilitar montar sequências sem entregar potência gratuita antes disso. |
| Canadá | Combo/Controle de expedições | R7–10 | 42,6% | Recompensar retornos planejados e a defesa da rota. |

## Contramedida

Adotado: 5 de mana no total, dos quais pelo menos 2 devem estar na Reserva (capacidade máxima 3). A reação continua uma vez por rodada, anulável, e sem devolução de recursos. O motor, as dicas, glossário e IA foram atualizados. A IA Instinto prioriza uma proteção mais barata quando salvar a sua unidade é suficiente; a busca da IA usa o custo real do motor.

| Medida | Antes (3, mínimo 1 Reserva) | Depois (5, mínimo 2 Reserva) |
|---|---:|---:|
| Partidas espelhadas | 756 | 756 |
| Contramedidas ativadas | 366 | 209 |
| Ativações/partida | 0,48 | 0,28 |
| Rodada média final | 10,90 | 10,91 |

Redução de 42,9% nesta amostra, sem modificar os decks ou a duração média. Resultados da IA Instinto, não garantia de experiência humana. Alternativas para teste futuro: (1) custo 4 com 2 de Reserva para um nerf moderado; (2) custo 5 com 3 de Reserva para consumir toda a reserva; (3) limitar a uma reação a cada duas rodadas; ou (4) restringir a reação universal a Táticas, deixando poderes nacionais anuláveis somente por cartas específicas. Não combinar todos os nerfs sem testar, pois Controle precisa responder a finalizações e Aggro poderia ficar mais forte.
