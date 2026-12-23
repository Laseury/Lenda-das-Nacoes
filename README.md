# Lendas das Nações

Um jogo feito com IA, baseado nos países.

Jogo de cartas de duelo contra a CPU com personagens da cultura de dezenove povos.
Cada povo tem um deck de 40 cartas ou mais, com um Deck Extra, e um jeito de vencer que só ele tem.
Vence quem zerar os 8000 PV do rival (ou, com a Espanha, quem completar os 5 Palos e ativar El Duende; com o México, quem juntar 17 de Sol e usar O Quinto Sol).

## Como jogar

Abra `index.html` no navegador (dois cliques no arquivo). Não precisa instalar nada.
As regras completas estão na tela **Regras** do próprio jogo. Para jogar contra todos os países em sequência, use **Volta ao Mundo** no menu.

Para editar decks, cartas e números das regras, veja **[COMO-EDITAR.md](COMO-EDITAR.md)**.

## Pastas

```
index.html              a página do jogo (telas e textos das regras)
COMO-EDITAR.md          guia para editar à mão
Conferir decks.bat      confere os decks da Arena e joga partidas de teste
Atualizar artes.bat     atualiza a lista de imagens depois de pôr arte nova em arte/
arte/                   as imagens (cartas, cenários, eventos)
css/estilo.css          visual geral e do modo Clássico
css/arena.css           visual da Arena
js/comum/               artes.js (lista de imagens) e som.js
js/arena/dados/         ← AQUI SE EDITA A ARENA: ajustes.js, base.js, mundo.js, um arquivo por nação e conferir.js
js/arena/               o código da Arena: motor.js, ia.js, mapa.js, rede.js (online direto) e mesa.js (a tela)
js/classico/            o modo Clássico (cartas/, motor.js, ia.js, guia.js, interface.js)
ferramentas/            servidor.js (servidor local), conferir-decks.js, atualizar-artes.js
```

## Os decks

| País | Deck | Estilo de vitória |
|---|---|---|
| Brasil | Força do Brasil | **Tributo e Subjugação**: o Puxador vale 2 tributos e busca o grande; quem é oferecido rende (Sambista, Baiana); a passiva dá 1 Invocação-Tributo extra; Curupira e Boiúna subjugam; o Gaúcho laça e quem perfura atravessa |
| Japão | Caminho do Samurai | **Evolução em escada**: Camponês → Samurai Aspirante → Samurai → Xogum → Imperador, por três caminhos (Espada, Arco, Lança); Reencarnação, Juramento do Clã e Miko revivem do cemitério e evoluem na hora |
| Portugal | Saudade | **Cemitério**: enche o próprio cemitério e joga a partir dele, mas cada volta do além bane outras cartas de lá; Pedro desce da mão com Inês no cemitério e a traz de volta |
| Alemanha | Caçada Selvagem | **Banimento**: o Flautista, o Rei dos Elfos e o Krampus levam as cartas do rival para o Exílio |
| Argentina | La Hinchada | **Enxame**: lota o campo de Personagens e Fichas de Hincha; quase tudo cresce com o tamanho do campo |
| Espanha | Tablao Flamenco | **5 Palos e El Duende**: ativar os 5 Palos do Flamenco, mantê-los no cemitério e, com La Estrella del Tablao (Nível 10) no campo, El Duende vence o duelo |
| Roma | Império Romano | **Conquista**: toma o controle dos Personagens do rival até o fim do turno (ataque, tributo ou material; destruídos vão ao cemitério do dono). Só as Fusões, a Legião (XYZ) e Augusto (Ritual) seguram os conquistados por mais tempo, sob condições |
| Egito | Maldição do Faraó | **Maldições**: marcadores que tiram ATK e ferem o rival a cada turno; Cleópatra e a Pesagem do Coração acabam com os amaldiçoados |
| China | Zodíaco Imperial | **Zodíaco**: a Magia de Campo Templo do Céu desperta o Zodíaco; o duelista escolhe o ano entre os 12 signos (`M.escolherAno`), e cada ano dá um bônus a todos os duelistas (`M.ANOS`); seus Personagens daquele signo ganham 500 de ATK e de DEF e liberam a Bênção (`bencao`), um efeito ativo de Main Phase, uma vez por turno e uma vez por ano (`G.anoN`). Cada Personagem também tem um efeito ao ser invocado. A Roda e Sun Wukong escolhem o ano |
| México | Oferenda ao Sol | **Sol e Visita**: cada Personagem Mexicano que cai dá 1 de Sol, que paga os efeitos; os mortos voltam em Visita até o fim do turno |
| Irlanda | Sorte dos Irlandeses | **Sorte e Trevos**: cartas jogam moeda (`M.moeda`); cara faz o efeito forte, e cada Trevo refaz uma coroa |
| Itália | Renascimento | **Invenções**: Magias de Equipamento da série Invenção, equipadas direto do deck (`M.equipar`); os Italianos equipados ficam fortes e resistentes |
| Inglaterra | Távola Redonda | **Missões**: Magias Contínuas com progresso (`missao: { evento, alvo, recompensa }`) que dão recompensas enormes ao completar |
| Rússia | Inverno Russo | **Matrioska e Gelo**: Matrioskas destruídas trazem uma menor do deck; congelados (`M.congelar`) não atacam |
| Grécia | Heróis do Olimpo | **Glória**: Heróis ganham marcadores ao vencer batalhas (`M.darGloria`) que liberam poderes; com 8, o Semideus vence |
| França | Liberté | **Revolução**: com menos PV que o rival, as cartas Francesas ganham efeitos extras; os Mosqueteiros crescem juntos |
| Cuba | Ritmo de Havana | **Ritmo**: contador que cresce a cada carta Cubana tocada no seu turno e cai pela metade se você passar um turno sem tocar |
| Nórdicos | O Kraken | **Tentáculos**: 0 de ATK e sem dano de batalha; o Jovem busca Magias, o Espinhoso baixa Armadilhas, a Pedra Rúnica ergue a cada Armadilha; com o Mar do Norte o Tentáculo que cai traz outro; Marés evoluem o Tentáculo em Colossal e Primordial; a partir do 5º turno, com 8 no cemitério, o Kraken sobe |
| Velho Oeste | Duelo ao Meio-dia | **Duelo e Rapidez**: os dois Personagens rolam 1 dado e somam a Rapidez; quem tirar mais destrói o outro |

## Deck Extra

- **Evolução** (Japão): um Personagem seu vira a forma seguinte do Deck Extra (`evolucao({ de })`, em que `de` pode ser uma lista de formas anteriores). A forma anterior fica embaixo como linhagem e cada carta da linhagem dá 200 de ATK.
- **Fusão**: cada deck com Fusão tem a sua **Polimerização própria** (`polimerizacao({ origens, depois })`, 3 cópias), que faz a Fusão e dá um bônus do deck. Cada um tem uma Fusão genérica (2 Personagens do país) e uma Fusão do chefe (o Personagem mais poderoso do deck + 1 Personagem do país).
- **XYZ**: sobreponha Personagens com a face para cima de mesmo Nível; eles viram matérias que pagam os efeitos.
- **Ritual**: uma vez por turno, se o oponente controla pelo menos tantos Personagens quanto você, ofereça Personagens da mão e/ou do campo cuja soma de Níveis alcance o Nível do Ritual (Fichas e XYZ não contam).

## Uma vez por turno por nome

Só vale para as cartas com `umaPorTurno: true`, marcadas por `marcarLimites()` (em `habilidades-europa.js`): Magias e Armadilhas que compram, buscam ou destroem vários Personagens, as Polimerizações e os Personagens que buscam no deck ao serem invocados. O motor guarda em `p.nomesTurno` o que já foi usado (`M.nomeUsado(p, chave)`). Uma carta pode fugir da regra com `umaPorTurno: false`.

## Cadeia e Magia de Campo

- **Cadeia**: uma Armadilha ou efeito de resposta pode ser respondido com uma Contra-armadilha (`gatilho: 'armadilha'`), e assim por diante; os elos resolvem do último para o primeiro. A **Anulação** (`ANULACAO`) entra com 1 cópia em todo deck.
- **Magia de Campo** (`sub: 'campo'`): fica numa zona própria (`p.campoM`), uma por duelista; ativar outra manda a anterior ao cemitério. Pode ter auras, `efeito` e os ganchos das Magias Contínuas.

## Volta ao Mundo (campanha)

Em `js/classico/cartas/campanha.js`: `CAMPANHA.ordem` define a ordem dos rivais (do mais fácil ao mais difícil), `pvPorEtapa` o bônus de PV da CPU por etapa e `CAMPANHA.premios` a carta de prêmio de cada país. Os prêmios entram no deck do jogador pelos `presentes` de `M.iniciarDuelo(..., { presentes, pvCPU, campanha })`. O progresso fica no `localStorage` (`ln-campanha`).

## Habilidades

Cada deck tem 2 habilidades (em `js/classico/cartas/habilidades.js` e `habilidades-europa.js`), e as duas ficam disponíveis no duelo: uma de uso único (`vezes: 'duelo'`) e uma passiva (`vezes: 'passiva'`), sempre ativa: `auraAtk`/`auraDef`/`auraRapidez` (p, carta) valem o tempo todo, e `quando(p, evento, dados, extra)` + `efeito(p, dados, extra)` disparam no máximo uma vez por turno com os eventos de `M.emitir` (inicioTurno, invocacao, magia, vitoria, dano, cemiterio, banidaRival, conquista, ritmo, duelo). Os tipos usados:

- **Lenda** (uma vez por duelo): `habLenda(...)` invoca um Personagem exclusivo criado com `lenda(...)`, que não está em deck nenhum e só entra pela Habilidade (`M.criarExclusivo`). Aparece na Coleção em Cartas de Habilidade.
- **Golpe único** (uma vez por duelo): por exemplo `habFusao(...)`, uma Invocação por Fusão sem Polimerização com materiais da mão, do campo ou do deck (Portugal usa o cemitério).
- **Repetível** (uma vez por turno): efeito menor com custo alto.

Custos: `{ pv }`, `{ metadePV }`, `{ descartar }`, `{ banir }` (do cemitério) ou `{ sol }` (México).

## Arquivos

- `js/classico/cartas/base.js`: nações, séries, registro de decks e atalhos de efeitos (`F.buscar`, `F.invocar`, `F.banirRival`, `F.fortalecer`...).
- `js/classico/cartas/brasil.js`, `japao.js`, `portugal.js`, `alemanha.js`, `argentina.js`, `espanha.js`, `roma.js`, `egito.js`, `china.js`, `mexico.js`, `oeste.js`, `irlanda.js`, `italia.js`, `inglaterra.js`, `russia.js`, `grecia.js`: as cartas, o Deck Extra e o deck de cada país.
- `js/classico/cartas/habilidades-europa.js`: as habilidades dos cinco decks europeus mais novos.
- `js/classico/cartas/franca.js`, `cuba.js`: os decks mais novos.
- `js/classico/cartas/extras.js`: as Fusões e XYZ extras que completam o Deck Extra de cada país em 15 cartas (`deckExtra(id, lista)`).
- `js/classico/cartas/nordicos.js`: o deck do Kraken.
- `js/classico/cartas/artefatos.js`: os Artefatos lendários.
- `js/classico/cartas/parceiros.js`: os decks parceiros e as Alianças.
- `js/classico/cartas/campos.js`: as Magias de Campo dos 8 primeiros decks e a Anulação em todos.
- `js/classico/cartas/campanha.js`: o modo Volta ao Mundo e as cartas de prêmio.
- `js/classico/motor.js`: regras do duelo (fases, invocações, Evolução, Fusão, XYZ, Ritual, banimento, Conquista, Maldições, Fichas, Zodíaco, Sol e Visita, Duelo, Magia de Campo, batalha e cadeia de respostas).
- `js/classico/guia.js`: o guia de mecânica de cada deck, aberto no duelo pelo botão 📖 Como joga (passos e estado atual).
- `js/classico/ia.js`: o oponente controlado pelo computador, com 3 dificuldades (`IA.nivel`: fácil, normal, difícil). A difícil também começa com 1 carta e 1000 PV a mais; a fácil, com 1500 PV a menos.
- `js/comum/som.js`: os sons do duelo, sintetizados com a Web Audio API (sem arquivos), com botão de mudo salvo no navegador.
- `js/classico/interface.js`: telas, desenho das cartas, tabuleiro, menus e janelas de escolha.
- `css/estilo.css`: visual.

## Artefatos lendários

Em `js/classico/cartas/artefatos.js` (`ARTEFATOS`): Magias neutras escolhidas antes do duelo. Ficam fora do deck: a Habilidade de duelo oferece invocar a Lenda ou pegar o Artefato na mão, sem custo (`M.usarHabilidade(p, h, 'artefato')`). Depois de usado, o Artefato some.

## Conquistas e variantes douradas

As conquistas ficam na tela Recordes. Vencer 3 duelos com um país libera a moldura dourada em todas as cartas dele.

## Decks parceiros

Em `js/classico/cartas/parceiros.js` (`PARCEIROS`): dois países no mesmo deck (`nacoes: [A, B]`), com a Habilidade de duelo de um deles e uma passiva de Aliança própria. O motor liga as mecânicas de cada país do deck (`M.usaNacao(p, n)`).

| Deck | Países | Aliança |
| --- | --- | --- |
| Lusofonia | Portugal + Brasil | Invocação-Tributo extra, +500 de ATK para quem chega por Tributo, Portugueses valem 2 tributos, e cada tributo traz um Português do cemitério |
| Tango e Flamenco | Espanha + Argentina | Cada Palo cria 2 Fichas em defesa; batalhas com Fichas não tiram PV; +100 de ATK por Palo; com 3 Fichas, El Duende dispensa o Nível 10 |
| Greco-Romana | Grécia + Roma | Conquista o mais fraco do rival todo turno; conquistados +500 de ATK; cada conquista dá 2 de Glória |
| Inverno do Norte | Rússia + Nórdicos | Com um Tentáculo, o mais forte do rival congela todo turno; congelados perdem 500 de ATK |
| Ocultismo | Egito + Alemanha | Cada carta do rival banida amaldiçoa o Personagem mais forte dele |
| Fronteira | Velho Oeste + México | Cada Duelo vencido dá 1 de Sol; com 4 de Sol, +1 de Rapidez para todos |

## Editor de decks

Menu ou aba Meus decks na escolha: o deck parte de uma base (país ou parceria), usa as cartas dos países dela e as Habilidades dela. Regras: 40 a 50 cartas, até 15 no Deck Extra, até 3 cópias de cada. Fica salvo no navegador (`ln-decks`).

## Destiny Draw

Habilidade geral de todo deck, uma vez por duelo (`destinyDraw` em `motor.js`). No início do turno, antes da compra: com menos de 4000 PV, o rival controlando Personagens e sem resposta maior (`M.semResposta`), o jogador pode pôr uma Carta do Destino (`M.cartasDoDestino(deck)`: os destaques do deck principal, completados pelos Personagens mais altos) no topo do deck e comprá-la. A tela anuncia "Destiny Draw".

## Modos de jogo

- **1x1 contra a CPU**.
- **2x2 em dupla** (`opcoes.dupla` em `M.iniciarDuelo`): regras de Duelo em Dupla. Cada lado é uma dupla com campo, cemitério, exílio e PV comuns; os membros revezam os turnos (`M.trocarMembro`), cada um com deck, mão, Deck Extra e Habilidades próprios.
- **1x1 online** (`opcoes.online`): lockstep. Os dois navegadores rodam o mesmo motor com a mesma semente (`M.rand`); as ações do jogador (as funções em `ACOES` no motor) e as decisões (escolher, confirmar, posição, resposta) viram mensagens e o outro lado repete igual. O transporte usa MQTT por WebSocket: cada jogador guarda na própria presença as jogadas ainda não confirmadas, numeradas, e o outro confirma com `ack`.

## Recordes

Cada duelo terminado é salvo no navegador (`ln-stats`): vitórias e derrotas por país, contra cada país e por dificuldade, sequências, vitória mais rápida e habilidades mais usadas. A tela Recordes, no menu, mostra tudo e permite zerar.

## Arte das cartas

O fundo da ilustração de cada carta é um cenário em SVG da nação (Pão de Açúcar, Monte Fuji, pirâmides, cúpulas de Moscou...), gerado em CSS como imagem embutida, com o ícone da carta na frente.

## Criar um deck novo

Num arquivo de país, declare as cartas e chame `deck({...})` com `id`, `nacao`, `nome`, `mecanica`, `resumo`, 3 `destaques`,
a lista `cartas` e a lista `extra` (ambas `[id, cópias]`). O deck principal precisa ter pelo menos 40 cartas e o Deck Extra no máximo 15;
o jogo avisa no console se algo estiver errado. Personagens do Deck Extra são criados com `evolucao({ de })`, `fusao({ materiais: [mat(...)] })`,
`xyz({ rank, materiais: { n, filtro } })` e `ritual({ nivel })`. Se houver Fusão, crie uma Polimerização própria com `polimerizacao({...})` e inclua 3 cópias no deck principal.

## Criar um país novo

1. Registre o país em `NACOES` no `js/classico/cartas/base.js`.
2. Crie `js/classico/cartas/<pais>.js` com as cartas (o id começa com o código do país, por exemplo `it_gondoleiro`) e o deck.
3. Inclua o arquivo no `index.html`, antes de `js/classico/cartas/campos.js` (e acrescente o país em `CAMPANHA.ordem` e um prêmio em `campanha.js`). Cada id de carta precisa ser único: o jogo avisa se repetir.
4. Acrescente as cores da bandeira (`--it-1`, `--it-2`, `--it-3` e a classe `.n-IT`) em `css/estilo.css` e o desenho em `bandeira()` no `js/classico/interface.js`.

Ganchos de efeito disponíveis: `aoInvocar`, `aoRevelar`, `aoSerDestruido`, `aoIrAoCemiterio`, `aoSerMoido`, `aoDestruirEmBatalha`, `aoCausarDano`,
`aoAtivarArmadilha`, `aoAtivarMagia`, `aoAliadoInvocado`, `aoConquistar`, `noInicioDoTurno`, `aoAliadoEvoluir`, `aoCartaBanida`, `aoSerMateria`, `atkProprio`, `auraAtk`, `atkBatalha`,
`efeito` (uma vez por turno; `custoMateria` para XYZ e Evolução), `efeitoCemiterio`, `invocacaoMao`, `noCemiterio`, `aoSerAtacado`, `subjuga`, `perfura`,
`baneVitimas`, `protegeOutros`, `protegeBatalha`, `naoPodeSerAtacado`, `ataqueDiretoSe`, `tributoDuplo`, `niveisXyz`, `signo`, `rapidez`, `rapidezPropria`, `auraRapidez`, `venceEmpates`, `aoVencerDuelo`, `ficha: true` e `normal: true`.
Para Conquista e Maldições, use `M.anexar(humano, jogador, ficaSe)` (sem `ficaSe` o Personagem volta no fim do turno; `mantemConquistas: true` num Personagem segura todos) e `M.amaldicoar(humano, n)`. Para as mecânicas novas: `M.rolarZodiaco(p)`, `M.irParaSigno(id)`, `ativaZodiaco: true`, `M.ganharSol(p, n)`, `M.gastarSol(p, n)`, `M.invocarVisita(c, pos)`, `M.duelo(a, b)` e `M.mandarCemiterio(c)`.

## Arena: o modo principal (sistema Estandarte)

Dados em `js/arena/dados/`: `ajustes.js` (`AR_AJUSTES`, os números das regras), `base.js` (palavras-chave, registros e as funções que criam cartas, Heróis e Fusões), `mundo.js` (Eventos, Peste, Mercado), um arquivo por nação (deck, Líder, Saga, cartas, Heróis e Fusões) e `conferir.js` (procura erros de edição, mostra a faixa vermelha e tira da lista o deck com erro).
Código em `js/arena/`: `motor.js` (`AR`, motor síncrono por ações), `ia.js` (`AR_IA`: instinto e raciocínio por simulação), `mapa.js` (`AR_MAPA`, o mapa-múndi), `rede.js` (`AR_REDE`, online direto) e `mesa.js` (`AR_MESA`, a tela). Visual em `css/arena.css`.

- Capital de 20; Influência sobe 1 por rodada até 10; o que sobra vai para a Reserva (até 3, só para Táticas).
- Rodadas com ações alternadas; o Estandarte (direito de atacar) troca de lado a cada rodada; dois passes seguidos encerram a rodada. O dano nas unidades fica.
- Saga da Nação: 5 Marcos, cada um com uma Lei; no 3º o Líder ascende, no 5º vem o Clímax.
- Mão inicial: dá para devolver tudo e comprar 1 a menos, até ficar com 3. Oferenda Tática: a partir da rodada 3, uma vez por rodada, descarte uma carta não lendária, escolha Oferenda Nacional, Ofensiva (+2/+0), Proteção (+0/+2) ou Renovação (compre 1) e passe a vez. Bônus temporários até o fim da rodada; a carta sai do jogo, sem entrar no cemitério. Estilhaços de Gelo não podem ser oferecidos.
- Heróis: até 2 por deck (`arHeroi({ niveis, assinatura, missao, facil })`, 3 níveis, XP em campo, Assinatura no nível 3; ficam no deck e chegam pela compra normal, com o Chamado desligado em `ajustes.js`).
- Mercado Mundial, Eventos Mundiais, Pilha, Segredos e Contínuas. A Fusão foi retirada (`fusao: false` em `ajustes.js`).
- 28 decks: Brasil (Ginga), Japão (Evolução), Espanha (Palos), Grécia (Trabalhos), Nórdicos (Agitar), Portugal (Descobrir), Pangeia (Clima), Irlanda (Campeão), China (Ano do Animal), Rússia (Gelo), Velho Oeste (Recompensa), Incas (Sol regressivo), Tailândia (Muay Thai), Transilvânia (Dia e Noite), Roma (Expansão e Captura), Austrália (Opalas), Marrocos (Caravanas), Mongólia (Cavalaria), Egito (Décima Aurora), Coreia do Sul (Elementos), Países Baixos (Marés), México (Oferendas) Bahamas (Moedas de Ouro), Índia (Consagração), Canadá (Expedições), Vietnã (Formações), Nigéria (Máscaras Ancestrais) e Indonésia (Ilhas Espirituais).

### Online da Arena

Lockstep como no Clássico: cada tela roda o motor inteiro com a mesma semente (`api.rand`); só as ações viajam, numeradas e com `ack`, na presença da sala, com um resumo do estado (`AR.resumo()`) para acusar diferença. Ação nova que o jogador toma precisa estar em `ACOES` e nunca usar `Math.random` no motor.
A Arena e o Clássico usam `AR_REDE` com MQTT por WebSocket. Os servidores são consultados em paralelo, inclusive pela porta 443. Antes de exibir o código, o anfitrião testa a comunicação com uma segunda conexão. Os jogadores trocam presença no tópico `lendas-das-nacoes/<modo>/v2/<codigo>/<id>`. Na Arena, o Convite direto por WebRTC continua disponível se a rede bloquear as salas.

Execute `node ferramentas/testar-rede.js` para testar os dois modos com transporte simulado. Com Node 24, use `node ferramentas/testar-rede.js --online` para também criar, localizar e fechar uma sala temporária pela internet.

Para um deck novo, siga o roteiro em COMO-EDITAR.md: arquivo da nação em `js/arena/dados/` e a linha no `index.html`; regras próprias em `motor.js`; dicas em `ia.js`; bandeira (`BAND`) e contador em `mesa.js`; contorno em `PAISES` de `mapa.js`; artes `a_xx_*`, `sg_*` e o cenário `ce_xx` em `arte/` (e `Atualizar artes.bat`). Eventos têm a arte da carta (`ev_*`) e o panorama do tabuleiro (`ew_*`).

## Expansão da Arena — República dos Piratas e Construtor

A Arena inclui Bahamas (Nassau), 28 nações e 20 suportes inéditos por nação (560 cartas).
Os decks predefinidos continuam disponíveis.

- Escolha a nação no mapa e clique em **Construir deck**. Monte 40 cartas ou use os modelos Ofensivo, Equilibrado e Controle. Arraste as cartas ou use os botões +/−.
- O editor valida nação, quantidade, raridade e limite de lendárias/heróis. Salve até dez listas por nação; o código de exportação permite copiar e importar listas.
- **Salvar e usar** ativa a lista no duelo contra a CPU ou online. **Usar original** restaura o predefinido. A Conquista Mundial continua usando os decks originais.
- No online, ambos devem estar na mesma versão do jogo (versão de protocolo 12). As listas customizadas são validadas e sincronizadas antes da partida.
- Bahamas — Moedas de Ouro: Saquear (dano de combate à Capital, incluindo excedente de Esmagar) e Abordagem (derrubar bloqueador e sobreviver) rendem exatamente uma moeda de ouro, no máximo uma vez por rodada por unidade. As moedas são gastas automaticamente quando a carta especifica um efeito pago e há saldo. A Saga conta saques e abordagens; moedas dadas por outras cartas não contam.
- A Irlanda continua sendo a nação de campeão único: as cartas de suporte com nomes de figuras lendárias são Táticas de auxílio a Cú Chulainn.
- Em dificuldades superiores, a CPU pode montar uma das três estratégias. O Centro de Treinamento testa as listas originais e personalizadas em 378 confrontos (37.800 duelos por ciclo).

Verificação: `node ferramentas/testar-expansao.js 10` (10 duelos por confronto) e `node ferramentas/treinar-ia.js --novo` (ciclo completo).

O relatório de desempenho por nação e construção é `ferramentas/relatorio-variantes.csv`. Para repetir a comparação com duas amostras por combinação, execute `node ferramentas/treinar-decks.js 2`.

Resultado da calibragem anterior à Oferenda Tática: ciclo 2 de 25.300 duelos concluído antes da revisão final de atributos e modelos; o perfil tático anterior foi mantido (2.530 vitórias e 2.530 derrotas na validação). Naquela revisão, o torneio de 8.096 duelos (704 partidas por nação) registrou taxas gerais entre 43,75% e 58,95%, sem erros. As taxas individuais de cada variante podem ficar fora dessa faixa; consulte o CSV.

### Oferenda Tática — efeitos nacionais

| Nação | Efeito |
|---|---|
| Brasil | Dê +1/+0 aos dois aliados de maior Ataque nesta rodada. |
| Japão | Sua próxima evolução nesta rodada custa 1 a menos (não vale para jogar direto). |
| Espanha | Dê Golpe Rápido ao aliado de maior Ataque que ainda não o tenha, nesta rodada. |
| Grécia | Dê Desafio ao aliado de maior Ataque que ainda não o tenha, nesta rodada. |
| Nórdicos | Agite 1. |
| Portugal | Cure até 3 da Capital: 1 + sua Saudade. |
| Pangeia | Cure 1 da Capital por Era vivida, até 3. |
| Irlanda | Cure 2 de Cú Chulainn. |
| China | Busque uma carta do signo do ano atual no deck. |
| Rússia | Crie um Estilhaço de Gelo de valor 1 na mão rival (ou some a um desta rodada). |
| Velho Oeste | Marque como Procurado o inimigo de maior Ataque ainda não procurado. |
| Incas | Acelere o Sol em 1. |
| Tailândia | Cure 2 de Arun. |
| Transilvânia | À noite, ganhe 1 Sangue. De dia, cure 1 da Capital. |
| Roma | Dê +1/+1 ao aliado romanizado de maior Ataque nesta rodada. |
| Austrália | Busque um guardião de Opala de espécie ainda não registrada. |
| Marrocos | Avance uma etapa da sua caravana mais adiantada. |
| Mongólia | Dê Esmagar ao aliado de maior Ataque que ainda não o tenha, nesta rodada. |
| Egito | Cure 2 da Capital. |
| Coreia do Sul | Componha um símbolo da tinta selecionada. |
| Países Baixos | Altere a Maré em 1 conforme a direção selecionada. |
| México | Reduza sua Dívida Espiritual em 1. |
| Bahamas | Receba uma Moeda de Ouro para gastar em habilidades piratas. |
| Índia | Barreira no aliado de maior Ataque que ainda não a tenha. |
| Canadá | Adiante uma expedição de duas rodadas (retorno no mínimo na próxima rodada). |
| Vietnã | +1/+1 ao primeiro atacante no próximo ataque desta rodada. |

Os efeitos sem alvo válido ficam indisponíveis; a seleção pode ser cancelada sem sacrificar a carta. Os efeitos nacionais são executados deterministicamente. Na Coreia, a tinta escolhida define o símbolo; nos Países Baixos, a direção escolhida define a Maré.

Teste específico: `node ferramentas/testar-oferenda.js` (23 efeitos, limites, alvos, cemitério e sincronização).

Após implementar a Oferenda Tática: primeiro torneio de 8.096 duelos (Tailândia 64,91%; Coreia do Sul 32,67%). Após revisar o suporte tailandês, reforçar as unidades coreanas e melhorar a escolha da tinta pela IA, o segundo torneio de 8.096 duelos terminou sem falhas, com Tailândia em 54,83% e Coreia do Sul em 49,15%. Taxas gerais das 23 nações entre 40,91% e 58,95%. Relatório atual em ferramentas/relatorio-variantes.csv; histórico anterior à Oferenda e antes do ajuste preservado em CSVs separados.

Correção de Bahamas: o Poder Moedas de Ouro custa 1 de Influência e, ao resolver, concede 1 moeda; o aliado é opcional e recebe Saquear nesta rodada. Ao ascender, Tesouro do Almirante custa 0, continua concedendo uma moeda e o aliado opcional também ganha +1/+0. Mesmo ao selecionar um aliado que já tem Saquear ou jogar sem alvo, a moeda é concedida. Nenhuma moeda direta conta como saque/abordagem. Painel com paleta e fundo opaco próprios das Bahamas.

Reteste após Moedas de Ouro: 8.096 duelos entre variantes, sem falhas. Bahamas: 51,42% em 704 partidas (antes: 51,28%). Original: 58,52%; Ofensivo: 49,43%; Equilibrado: 52,27%; Controle: 45,45%. O relatório anterior foi preservado em ferramentas/relatorio-variantes-pre-moedas.csv. Teste específico: node ferramentas/testar-poder-bahamas.js.

Saquear + Esmagar: qualquer dano de combate que efetivamente reduza a Capital rival (inclusive o excedente contra um bloqueador) rende 1 moeda, desde que a unidade tenha Saquear. Se Saquear e Abordagem dispararem juntos, o limite compartilhado de uma moeda por unidade por rodada prevalece. Foram adicionadas ao predefinido das Bahamas 2 Capitãs das Ilhas (4 de Influência, 5/4, Saquear e Esmagar, Grito de Guerra: 1 de dano ao inimigo mais forte) e 2 Guardiões do Galeão (5, 6/6, Saquear e Esmagar, Grito de Guerra: compre 1 carta). São cartas de suporte com arte já existente; para manter 40 cartas, saíram 2 Canhoneiros, 1 Capitão Amaldiçoado e 1 Rum dos Marinheiros. Teste: node ferramentas/testar-saque-esmagar.js.

Torneio após Saquear + Esmagar: 8.096 duelos, 0 falhas. Bahamas venceu 56,96% das 704 partidas (antes 51,42%); original 58,52%, Ofensivo 54,55%, Equilibrado 55,11%, Controle 59,66%. Histórico anterior preservado em ferramentas/relatorio-variantes-pre-esmagar.csv.

### Coreia do Sul — Escrituras manuais e ressurreição
Cada sequência de três símbolos prepara uma magia pública na área **Escrituras**, fora da mão. Clique no painel do tabuleiro e em Ativar na sua vez, com a Pilha vazia. O custo é pago uma vez na ativação (a Reserva também pode ser usada), e a magia segue as regras normais da Pilha. As magias prontas não se perdem com a mão cheia. A receita exata concede a compra extra; a inexata cria a magia básica do primeiro elemento. Imugi transforma com 6 obras distintas mesmo com 12 receitas disponíveis; a Saga também mantém 6 capítulos. As novas magias usam artes já existentes da coleção coreana.

Receitas: FFF Cometa Rubro (2); AAL Chuva de Jade (1); VFV Vendaval de Brasas (3); TTL Escudos Gêmeos (2); SSS Eclipse Negro (2); LFA Lótus do Retorno (2); FAF Chama do Tigre (2); AAA Fonte de Jade (2); VVV Passo das Nuvens (2); TTT Fortaleza de Pedra (2); SLS Selo da Lua Negra (3); LLL Aurora Celestial (3).

Espelho de Prata e Lótus do Retorno: escolha a unidade no cemitério antes de pagar. Ela retorna com até 2 de Vida e reativa Grito de Guerra. O Decreto Celestial também permite escolher os alvos se repetir Lótus. Campo cheio ou cemitério vazio impedem o uso direto. Cancelar não consome a carta ou os recursos. A seleção via ID e as escrituras via UID são sincronizadas no online (protocolo 12). Teste: node ferramentas/testar-escrituras.js.

Torneio: 8.096 duelos sem falhas. Coreia do Sul 58,81% em 704 partidas (antes 48,86%); Original 59,66%, Ofensivo 55,11%, Equilibrado 61,93%, Controle 58,52%. A variante Equilibrada merece acompanhamento; histórico preservado em ferramentas/relatorio-variantes-pre-escrituras.csv.

## Expansão — Novas Rotas

Índia, Canadá e Vietnã possuem listas originais de 40 cartas, líderes e sagas próprias, três construções automáticas válidas e 20 suportes de coleção para cada nação. O pacote contém 120 pinturas novas (114 artes de cartas e seis artes de capital/saga), todas registradas em `js/comum/artes.js`.

- **Índia — Santuário dos Quatro Votos:** a Consagração dispara ao realizar a Oferenda Tática com uma carta que tenha esse efeito. O limite continua sendo uma Oferenda por rodada, desde a rodada 3, consumindo a ação, sem envio ao cemitério e sem cartas lendárias. O painel mostra Votos e o Ritual de Preparação; o Guerreiro recebe seus bônus por cada Oferenda. Asha ascende após quatro; a Saga termina com seis.
- **Canadá — Exploradores da Aurora:** abra o painel de Expedições, escolha uma unidade e uma rota. Floresta: uma rodada e +1/+1 permanente. Montanhas: duas rodadas, +2/+2 permanente e Esmagar. Tundra: uma rodada, cura total e compra de uma carta. Uma partida por rodada, dois viajantes simultâneos. A unidade fica fora do campo, conserva sua identidade e bônus permanentes e retorna no início da rodada sem ativar Grito de Guerra; se não houver vaga, aguarda. O poder adianta o retorno no mínimo para a próxima rodada. Ethan ascende após quatro retornos; a Saga exige seis retornos e as três rotas.
- **Vietnã — A Rebelião dos Dragões:** selecione atacantes na ordem desejada. A Vanguarda na primeira posição ganha +0/+2, Flanco depois de Vanguarda ganha Golpe Rápido, Retaguarda após Flanco ganha Esmagar. Uma sequência consecutiva Vanguarda → Flanco → Retaguarda dá +1/+0 para todos os atacantes nesta rodada, uma vez por declaração. Escolha a função no painel antes de usar o poder de Minh ou a tática Reorganizar as Fileiras. Minh ascende com três formações; a Saga exige cinco.

Os novos capítulos contam eventos reais, sem duplicação por Fôlego. Os líderes são recebidos pela ascensão, não aparecem na lista inicial. A versão 12 do protocolo online inclui o estado de Oferendas, viagens pendentes, funções temporárias e formações no resumo sincronizado.

Testes: `node ferramentas/testar-novas-rotas.js`, `node ferramentas/testar-oferenda.js`, `node ferramentas/testar-expansao.js 2`. O torneio de balanceamento compara as quatro construções por nação com a IA de instinto, alternando os lados: `node ferramentas/treinar-decks.js 2` (10.400 duelos, 800 por nação). As taxas por variante constam no CSV; as simulações não substituem partidas humanas ou uma conexão real entre dois computadores.

**Resultado final:** 26 nações dentro do intervalo de 40%–60% de vitórias gerais (México 41,38% a Índia 58,38%). Índia 58,38%, Canadá 54,38%, Vietnã 52,88%. Após o último ajuste exclusivo da Índia, seus 800 jogos foram recalculados com as mesmas sementes antes/depois, atualizando as contagens das 26 nações sem repetir os pares não afetados. O CSV final contém 10.400 duelos equivalentes e zero falhas de execução. Variantes individuais ainda podem ultrapassar os limites gerais: por exemplo, Índia Controle 61,50% e México Controle 30,00%; são alvos para testes futuros de construção de listas.

## Núcleos Nacionais no tabuleiro

Cada uma das 28 nações tem um espaço temático independente, tanto para o jogador quanto para o rival. Clique no núcleo para consultar os recursos, progresso, capítulos da Saga e regras. As artes das capitais existentes compõem os fundos dos painéis, com cores e indicadores específicos: escritura e receitas da Coreia, escala da Dívida do México, níveis da Maré, moedas piratas, filas e expedições, entre outros. As ações existentes continuam sujeitas às regras do motor: em geral, apenas o dono pode operá-las; drenar a Maré adversária permanece disponível conforme a regra original. Em tela horizontal baixa, os dois atalhos aparecem junto à zona de combate.

Alteração visual e de acesso às ações; não modifica cartas, custos, equilíbrio ou protocolo online. Regressão: `node ferramentas/testar-nucleos.js` e `node ferramentas/testar-escrituras.js`.

### Expansão: Domínios Espirituais

- Nigéria: Altar das Máscaras (Solar, Guardiã e Mensageira), poder Ritual Ancestral, saga O Despertar dos Ancestrais e Rei das Máscaras.
- Indonésia: Mapa das Ilhas (Comércio, Sagrada e Fortaleza), ocupação por 1 Influência, saga A Unificação das Ilhas e Espírito do Arquipélago.
- As duas nações têm lista original de 40 cartas, 20 suportes cada, três variantes personalizáveis, artes para cartas, capital e saga, núcleo interativo, Oferendas Nacionais e lógica específica de IA.
- Simulação focada em todos os pares que envolvem as duas novas nações, com as quatro listas (original, ofensiva, equilibrada e controle), quatro sementes por combinação: 3.392 duelos sem falhas. Nigéria 53,30% e Indonésia 47,69% de vitórias gerais. Consulte `ferramentas/relatorio-dominios.csv` e `ferramentas/relatorio-dominios-detalhes.json`. São resultados da IA de simulação, não estatísticas humanas ou uma promessa de equilíbrio perfeito.
- Para repetir: `node ferramentas/treinar-dominios.js 4`. Regressão: `node ferramentas/testar-dominios.js --artes`.

## Academia das Nações — partida guiada

- No menu principal, selecione **Academia das Nações** (ou modo Academia na Arena). Escolha uma das 28 nações. A mão inicial usa quatro cartas pedagógicas da lista original e pode ser trocada normalmente.
- As 170 etapas incluem início de partida, primeira carta, ataque, bloqueio, mecânicas nacionais e as 26 fontes com poderes preparados. Há exercícios específicos de recursos opcionais (Ouro e Veios), reanimações, Escrituras, Maré, Dívida, Expedições e vínculos. Cada etapa posterior monta uma posição de estudo controlada; as jogadas são executadas pelas APIs normais do motor. A progressão depende da ação ou resultado correto, não da vitória.
- A faixa de instruções indica a etapa, destaca controles, permite recomeçar sem perder etapas anteriores e apresenta o roteiro. Após o objetivo, a partida guiada pausa até selecionar **Próxima etapa**. O rival passa e bloqueia de forma previsível; não consulta a mão oculta do aprendiz.
- A conclusão e o progresso parcial ficam no navegador em `arena.academia.v2`. O progresso antigo permanece no armazenamento anterior, mas não é tratado como conclusão das novas etapas. O modo não modifica listas, regras de combate, balanceamento, Conquista Mundial ou memória da IA. O preparo de cenários é exclusivo de partidas locais de Academia.
- Teste automatizado: `node ferramentas/testar-academia.js` percorre todas as etapas com ações legais reais e verifica os 26 poderes, bloqueios, escolhas de recursos e isolamento online. A variável de ambiente `SEMENTE` permite repetir com outras sementes.

### Teste no navegador e Visão do Futuro

- A Academia ganhou painel de curso por nação, barra de progresso, roteiro detalhado e dicas contextuais de resolução. A visão do futuro também é indicada quando o aprendiz precisa resolver uma pilha.
- A **Visão do Futuro** (sigilo roxo na pilha) calcula o estado previsto ao deixar todos os efeitos atualmente na pilha resolverem, na ordem real (do topo para o fundo). Passe o mouse ou foque o símbolo; clique para manter a previsão, e pressione Esc ou clique fora para fechar. No celular, toque para abrir.
- O resultado mostra ataque/vida, entrada ou saída de personagens, mudanças de palavras-chave, Capital, recursos, Saga e outras alterações visíveis, além da sequência efeito por efeito. Nenhuma decisão ou gasto real é efetuado.
- A simulação usa uma cópia isolada, sem avançar a semente real nem enviar mensagens online. Não mostra identidades de cartas ocultas. Segredos desconhecidos, efeitos aleatórios e escolhas futuras são indicados como condicionais; algumas previsões não podem ser determinadas. A visão não antecipa respostas que ainda não foram jogadas.
- Regressões: `node ferramentas/testar-navegador.js` abre o jogo em uma instância privada e isolada do Microsoft Edge e atravessa as 170 etapas com cliques nos controles reais, além do teste de hover do oráculo. Pode testar uma lista de países (por exemplo, `br,kr`) ou somente o oráculo (`--visao`). `node ferramentas/testar-visao.js` verifica ordem, anulação, Barreira, alvos removidos, privacidade e preservação do estado.

### Austrália — escolha sua reanimação

O **Leito do Rio** (duas espécies registradas) e a **Galeria da Opala Viva** deixam de consumir Veios automaticamente no início da rodada. Cada um prepara uma reanimação independente: abra o Cofre dos Veios, escolha **Reanimar** na sua vez, com a Pilha vazia e uma vaga no banco. O Leito exige pelo menos um Veio, a Galeria dois; cada ativação usa apenas o Veio mais antigo. Não custa Influência nem passa a vez, e cada oportunidade expira ao mudar de rodada. Reviver por outras cartas mantém a regra original. A IA conhece as novas ações.

Protocolo online da Arena: **14** (ambos os jogadores devem atualizar). Regressão: `node ferramentas/testar-academia.js`, `node ferramentas/testar-nucleos.js` e `node ferramentas/testar-rede.js`. As simulações não substituem teste humano de usabilidade ou balanceamento.

## Revisão geral de ativações e balanceamento (28 nações)

O núcleo nacional agora exibe os poderes preparados, com escolha do momento, do alvo ou do sentido quando pertinente. São 26 fontes de ativação manual novas; as seis cartas de ouro das Bahamas e dois efeitos de lapidação da Austrália pedem escolha explícita de gasto. A IA de Instinto considera as circunstâncias, e o Mestre/Difícil pode simular as alternativas de ativação e consumo de recurso. Os demais gatilhos continuam automáticos quando são parte estrutural das regras.

O relatório completo, com a auditoria das 28 nações, está em [REVISAO-ATIVACOES.md](REVISAO-ATIVACOES.md). `ferramentas/relatorio-antes-ativacoes.csv` preserva a referência e `ferramentas/relatorio-variantes.csv` apresenta os resultados finais. O protocolo online atual é **15**. Regressões: `node ferramentas/testar-ativacoes.js`, `node ferramentas/testar-nucleos.js` e `node ferramentas/testar-ia.js`.

### Curva inicial e Mercado Negro

As unidades de custo 0–4 têm limites de Ataque/Vida de 1/1, 1/2, 2/3, 3/4 e 4/5. O ajuste reduz os atributos base, preservando o mínimo de Vida 1 e o Ataque 0 existente; Clímax, Peste, formas despertas e custo 5+ mantêm a progressão. O Mercado Negro abre na rodada 8 com uma oferta pública por rodada, mão de até 2 cartas, mínimo de 5 de Vida restante e intervalo de 3 rodadas entre compras. A compra paga Vida e a carta continua a exigir Influência para jogar. O Mercenário só aparece a partir da 9ª rodada e o Pacto da Ruína a partir da 11ª. A Ruína causa 5 de dano (não destruição automática).

Testes: `node ferramentas/testar-curva.js`, `node ferramentas/testar-curva.js --duelos` e `node ferramentas/testar-navegador.js --curva --visao`. No online, atualize os dois navegadores para a versão 18 da Arena.

### Ferramentas de aprendizagem e leitura

- Na Arena, abra a previsão de combate ao selecionar atacantes ou bloqueadores. Trata-se de uma estimativa dos golpes públicos, não de reações ou efeitos ocultos. A Visão do Futuro continua disponível na pilha.
- Uma carta indisponível explica a condição impeditiva ao ser inspecionada pelo mouse, clique ou teclado. O glossário pesquisável está no menu da partida e nas palavras-chave das cartas. O Conselheiro Estratégico é opcional e sua preferência fica no navegador.
- Selecione Laboratório de Combinações no mapa da Arena. É um duelo local controlado por você nos dois lados, com configuração de recursos, mão e unidades, sem progresso, campanha ou treino de IA.
- O relatório tático pós-partida destaca mudanças importantes de Capital e campo registradas pelo replay. O resumo de resolução ignora compras regulares e informações redundantes; compras extras permanecem e ocorrências iguais são agrupadas com contagem.
- Testes: node ferramentas/testar-assistencia.js, node ferramentas/testar-navegador.js --assist.

### Perfis dos decks e Contramedida

Consulte [ANALISE-ARQUETIPOS.md](ANALISE-ARQUETIPOS.md) para a classificação proposta dos 28 decks, janelas de força, recomendações e simulação espelhada. A Contramedida agora custa 5 de mana no total, com pelo menos 2 de Reserva; a IA e os avisos acompanham a regra. O protocolo online é **18**. Regressões: `node ferramentas/testar-conquista.js`, `node ferramentas/testar-ia.js`, `node ferramentas/testar-visao.js` e `node ferramentas/testar-navegador.js --contra`.
