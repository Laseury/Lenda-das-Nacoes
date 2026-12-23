# Revisão das 28 nações — decisões manuais e equilíbrio

## Princípio de design

Ativar manualmente quando o jogador pode ganhar algo escolhendo o alvo, a janela de uso ou a quantidade de um recurso escasso. Não transformar todo gatilho em um clique: palavras-chave, renda, metamorfoses, evolução da Saga, consequências e penalidades obrigatórias continuam automáticas.

Os poderes preparados das fontes abaixo ficam disponíveis quando a fonte está em campo no começo de uma rodada. Abra o Núcleo Nacional para escolher a ação. Cada fonte tem uma ativação independente, gratuita, na própria prioridade e com a Pilha vazia. A oportunidade expira no fim da rodada. Não é uma magia rápida e não passa a vez. O rival pode consultar a disponibilidade mas não pode ativá-la. A interface destaca as oportunidades disponíveis.

Gastos opcionais de ouro e opalas são declarados por carta/poder, antes de pagar a Influência: zero sempre é uma escolha válida. O navio das Bahamas permite de zero a cinco moedas. O gasto é consumido quando o efeito resolve, se ainda houver saldo; uma tática anulada não gasta esse recurso secundário. O custo normal de Influência continua pago. Gritos de Guerra reativados por outra carta sem uma declaração de gasto não consomem ouro ou opalas automaticamente.

## Auditoria das nações

| Nação | Mudança de controle | Preservado automaticamente |
|---|---|---|
| Brasil | Curupira nível 3 escolhe quem atordoar; relíquia de suporte prepara o bônus coletivo. | Ginga, Batucada e feitos do combate. |
| Japão | Evoluir ou jogar direto já são escolhas; preservadas. | Cálculo da evolução, Honra e avanço de heróis. |
| Espanha | Relíquia de suporte permite escolher quem recebe Golpe Rápido e quando. | Leis dos Palos ao completar a combinação. |
| Grécia | Relíquia permite escolher a unidade que ganha Desafio. | Trabalhos, resultados dos duelos e recompensas. |
| Nórdicos | Agitar permanece voluntário através de cartas e Ran. | Crescimento do Tentáculo, marcos e Kraken; teto de 50 preservado. |
| Portugal | Descobrir já permite selecionar a carta e o momento de jogar; mantido. | Saudade e sua progressão; curas fixas. |
| Pangeia | Guardião do Tempo e Senhora das Estações (níveis 2 e 3) preparam Eco; escolha o momento sob o clima atual. | Benefícios do clima, Eras e troca natural dos Eventos. |
| Irlanda | Investida, equipamento, proteção e Chamado já são escolhas. | Ascensão da lança ao atingir o requisito, efeitos do ataque e progresso de Cú Chulainn. |
| China | Relíquia prepara o avanço do ano, em vez de forçá-lo no início. | Giro natural, bônus de signo; Bênçãos já são manuais. |
| Rússia | Palácio de Inverno, Baba Yaga (níveis 2 e 3) e relíquia de suporte preparam Gelo com alvo selecionável. | Redução de Vida por Gelo, geração/consumo de Estilhaços e Saga. |
| Velho Oeste | Relíquia prepara a marca de Procurado em alvo escolhido. | Recompensa após abater e sobreviver. |
| Incas | Relíquia prepara a aceleração do Sol. | Contagem natural e transformação Pachakuti. |
| Tailândia | Relíquia prepara +2/+1 em aliado escolhido. | Aprendizado, feitos, evolução e palavras-chave. |
| Transilvânia | Relíquia permite escolher usar seu efeito de Dia ou de Noite. | Ciclo, sono dos vampiros, Sangue por combate, Mordida. |
| Roma | Relíquia prepara Desafio em aliado escolhido. | Captura, Romanização e renda; Tesouro já é manual. |
| Austrália | Clarão de Opala e Ler a Pedra pedem decisão explícita de lapidar. Leito e Galeria continuam manuais. | Registro de espécies, geração de Veios e marcos. |
| Marrocos | Relíquia prepara avanço das caravanas; IA escolhe a carga mais avançada para descarregar. | Avanço natural, perda de carga; entrega já é manual pelo líder. |
| Mongólia | Relíquia prepara +2 de Ataque em aliado escolhido. | Progressão por cavaleiros enviados ao combate. |
| Egito | Ataque e Barca já dependem da escolha do jogador. | Restrição até a rodada 10, Aurora e cura fixa. |
| Coreia do Sul | Relíquia prepara a letra F, para não interferir automaticamente na escritura em construção. | Registro dos símbolos; ativação de Escrituras prontas já é manual. |
| Países Baixos | Moinhos original e de suporte preparam uma subida ou descida de Maré. | Efeitos dos níveis e inundação quando se atinge 5. |
| México | IA evita sacrificar o melhor atacante e escolhe quando quitar/usar o líder. | Penalidades e limite fatal da dívida; quitá-la e rituais já são manuais. |
| Bahamas | Seis cartas permitem preservar ou gastar moedas: Contrabandista, Anne, Capitão, Vingança da Rainha Ana, Canhões e Motim. | Renda de Saquear, Abordagem, moedas ganhas e Saga. |
| Índia | Oferenda Tática e Consagração já exigem a escolha da carta; mantidas. | Benefícios de votos e cura de renda. |
| Canadá | Relíquia prepara o adiantamento da expedição. | Retorno natural e recompensas de rota; partida e seleção já são manuais. |
| Vietnã | Relíquia prepara o bônus de ataque coletivo. | Bônus da formação declarada e progressão. |
| Nigéria | Relíquia prepara fortalecimento do portador de máscara selecionado. | Efeitos das máscaras e devolução ao altar; atribuição já é manual. |
| Indonésia | Relíquia prepara fortalecimento do ocupante de ilha selecionado. | Produção das ilhas e retorno de vagas; domínio já é manual. |

## IA e construção de listas

- O Instinto valoriza abates por Gelo, oportunidade de ataque, clima, mudança de Maré, caravanas e demais condições nacionais. Com moedas ou Veios, evita pagar bônus desnecessários — por exemplo, Canhões não gasta ouro para matar um alvo com 3 de Vida.
- Difícil/Mestre enumeram os alvos e sentidos dos poderes e as quantidades válidas de recurso, inclusive zero. O estado preparado e o gasto declarado são incluídos no resumo do duelo e clonados nas previsões.
- As variantes automáticas preservam mais cartas do núcleo nacional, sobretudo as de Palos, Crédito, Gelo, Maré, Romanização, caravana e cavalaria. O teto de substituições é menor nos decks cuja sinergia estava sendo perdida.
- Os ajustes numéricos são visíveis nas cartas/poderes, em `js/arena/dados/balanceamento-expansao.js`. Não foram adicionados bônus secretos por nação, nem alterado o cálculo de evolução do Japão ou o limite de Tentáculo definido pelo projeto.

## Metodologia de equilíbrio

- 28 nações, 378 pares possíveis, 16 cruzamentos de variantes (Original, Ofensivo, Equilibrado e Controle).
- A referência usa uma semente determinística por cruzamento, totalizando 6.048 duelos e 432 jogos por nação. `ferramentas/relatorio-antes-ativacoes.csv`.
- O relatório final usa o motor e o Instinto atuais, sem acesso à mão oculta, alternando os lados entre as sementes. `ferramentas/relatorio-variantes.csv` contém as quatro taxas e a geral; `js/arena/perfis-decks.js` atualiza as escolhas de variante da IA.
- A taxa de cada nação pondera igualmente todas as suas quatro variantes e os adversários. O alvo prático é 40–60% para a média; aproximar de 50% é desejável, e discrepâncias entre variantes também devem ser acompanhadas. Os dados simulados não substituem um torneio humano nem validam uma conexão real entre computadores.

Reproduzir: `node ferramentas/treinar-decks.js 2`. Regressões: `node ferramentas/testar-ativacoes.js`, `node ferramentas/testar-nucleos.js`, `node ferramentas/testar-ia.js` e `node ferramentas/testar-rede.js`.

Protocolo online da Arena: **15**; ambos os lados precisam estar na mesma versão.

## Resultado final — 12.096 duelos

864 jogos por nação, 216 por variante; zero partidas travadas. As 28 médias estão entre 46,53% e 55,90%. Das 112 listas, 108 ficaram na faixa de 40% a 60%.

| Nação | Antes (%) | Original (%) | Ofensivo (%) | Equilibrado (%) | Controle (%) | Geral final (%) |
|---|---:|---:|---:|---:|---:|---:|
| Brasil | 46,99 | 51,85 | 51,85 | 46,30 | 48,15 | 49,54 |
| Japão | 53,70 | 57,87 | 42,59 | 44,91 | 42,13 | 46,88 |
| Espanha | 41,44 | 52,31 | 51,85 | 55,09 | 60,19 | 54,86 |
| Grécia | 43,98 | 49,07 | 52,31 | 51,85 | 44,44 | 49,42 |
| Nórdicos | 57,18 | 51,85 | 52,31 | 48,61 | 42,13 | 48,73 |
| Portugal | 51,16 | 53,24 | 44,91 | 56,94 | 55,56 | 52,66 |
| Pangeia | 50,93 | 49,07 | 46,76 | 47,22 | 46,30 | 47,34 |
| Irlanda | 52,08 | 49,54 | 52,31 | 50,93 | 47,69 | 50,12 |
| China | 46,53 | 50,93 | 49,07 | 43,52 | 44,44 | 46,99 |
| Rússia | 44,21 | 48,61 | 43,06 | 42,59 | 51,85 | 46,53 |
| Velho Oeste | 48,84 | 53,24 | 43,52 | 47,22 | 47,69 | 47,92 |
| Incas | 47,92 | 46,76 | 48,61 | 46,30 | 44,91 | 46,64 |
| Tailândia | 52,08 | 50,46 | 46,30 | 50,93 | 57,41 | 51,27 |
| Transilvânia | 54,40 | 53,70 | 53,24 | 50,00 | 43,52 | 50,12 |
| Roma | 42,82 | 50,93 | 43,06 | 46,76 | 46,76 | 46,88 |
| Austrália | 58,10 | 51,39 | 55,09 | 61,11 | 55,09 | 55,67 |
| Marrocos | 47,45 | 49,54 | 55,56 | 47,22 | 43,52 | 48,96 |
| Mongólia | 48,15 | 54,17 | 42,59 | 47,22 | 48,61 | 48,15 |
| Egito | 55,79 | 62,04 | 43,52 | 48,15 | 41,67 | 48,84 |
| Coreia do Sul | 56,02 | 45,83 | 47,22 | 54,63 | 53,70 | 50,35 |
| Países Baixos | 41,44 | 52,78 | 41,67 | 43,98 | 50,00 | 47,11 |
| México | 41,90 | 57,87 | 50,93 | 49,07 | 50,46 | 52,08 |
| Bahamas | 55,09 | 50,93 | 50,93 | 46,76 | 48,15 | 49,19 |
| Índia | 57,64 | 57,87 | 56,48 | 54,63 | 54,63 | 55,90 |
| Canadá | 52,78 | 54,63 | 60,65 | 49,54 | 54,17 | 54,75 |
| Vietnã | 49,77 | 50,93 | 54,63 | 52,78 | 46,30 | 51,16 |
| Nigéria | 52,31 | 55,09 | 52,31 | 51,85 | 49,54 | 52,20 |
| Indonésia | 49,31 | 47,69 | 47,69 | 54,63 | 49,07 | 49,77 |

Variantes acima de 60% (amostra de 216 jogos por variante): Espanha Controle 60,19%; Austrália Equilibrado 61,11%; Egito Original 62,04%; Canadá Ofensivo 60,65%. Nenhuma ficou abaixo de 40%. São casos para monitorar; diferenças próximas de 60% podem ser variação da amostra.
