# Balanceamento por arquétipo — 23/12/2026

3.024 duelos espelhados, 216 por deck, quatro sementes por confronto em cada lado. IA Instinto, mãos mantidas, decks nacionais padrão. Comparação anterior: 756 duelos, 54 por deck. Contramedida permanece 5 de mana (mínimo 2 de Reserva). Rodada média global: 11,09.

## Aggro

| Nação | Antes | Agora | Vitórias / 216 | Rodada média |
|---|---:|---:|---:|---:|
| Mongólia | 72,2% | 49,1% | 106 | 7,9 |
| Brasil | 64,8% | 52,3% | 113 | 9,5 |
| Bahamas | 29,6% | 44,4% | 96 | 10,4 |
| México | 35,2% | 42,6% | 92 | 9,5 |
| Velho Oeste | 35,2% | 44,0% | 95 | 10,7 |
| Nigéria | 51,9% | 43,5% | 94 | 11,0 |

## Midrange

| Nação | Antes | Agora | Vitórias / 216 | Rodada média |
|---|---:|---:|---:|---:|
| Japão | 61,1% | 47,2% | 102 | 10,5 |
| Tailândia | 50,0% | 47,7% | 103 | 11,6 |
| Transilvânia | 53,7% | 51,4% | 111 | 13,5 |
| Austrália | 33,3% | 54,6% | 118 | 10,7 |
| Marrocos | 22,2% | 46,8% | 101 | 10,9 |
| Países Baixos | 46,3% | 48,6% | 105 | 11,3 |
| Índia | 70,4% | 50,5% | 109 | 12,8 |
| Vietnã | 38,9% | 59,7% | 129 | 8,9 |
| Indonésia | 38,9% | 56,0% | 121 | 11,8 |

## Combo/Controle

| Nação | Antes | Agora | Vitórias / 216 | Rodada média |
|---|---:|---:|---:|---:|
| Espanha | 50,0% | 51,4% | 111 | 9,9 |
| Grécia | 64,8% | 46,3% | 100 | 10,5 |
| Nórdicos | 66,7% | 50,9% | 110 | 10,1 |
| Portugal | 75,9% | 48,1% | 104 | 13,6 |
| Pangeia | 59,3% | 54,6% | 118 | 11,5 |
| Irlanda | 55,6% | 56,5% | 122 | 10,9 |
| China | 48,1% | 59,3% | 128 | 10,9 |
| Rússia | 38,9% | 49,5% | 107 | 11,4 |
| Incas | 59,3% | 53,2% | 115 | 12,7 |
| Roma | 25,9% | 46,3% | 100 | 11,4 |
| Egito | 68,5% | 44,4% | 96 | 15,1 |
| Coreia do Sul | 40,7% | 56,0% | 121 | 10,1 |
| Canadá | 42,6% | 44,9% | 97 | 11,2 |

## Perfil temporal

Saldo de Capital por rodada observada (média simples dos decks de cada classe, não dano puro; inclui cura e dano à própria Capital). Medida de pressão, não de todo o valor de uma posição.

| Arquétipo | R1–3 | R4–6 | R7–10 | R11+ | Rodada média |
|---|---:|---:|---:|---:|---:|---:|
| Aggro | 0.40 | 0.43 | -0.94 | -3.01 | 9,8 |
| Midrange | 0.03 | 0.25 | 0.73 | -1.14 | 11,3 |
| Combo/Controle | -0.20 | -0.37 | -0.20 | 1.50 | 11,5 |

## Conclusões

- 28/28 entre 40% e 60% na simulação final; anteriormente 11/28.
- Aggro: pico coletivo no início/meio inicial, queda nas fases posteriores; Brasil e Velho Oeste ainda recuperam pressão no fim.
- Midrange: Vietnã, Austrália e Transilvânia mostram pico desejado de pressão no meio; Marrocos, Índia e Indonésia ainda convertem parte de sua vantagem mais tarde. Japão e Tailândia requerem observação, porque a métrica de Capital não mede evoluções ou duelo do campeão diretamente.
- Combo/Controle: vários decks crescem após a rodada 7; Egito tem condição de vitória tardia e Irlanda depende da ascensão. Espanha e Grécia têm vitórias alternativas.
- Taxas são estimativas de IA, não garantia contra humanos, nem validação estatística de equilíbrio perfeito. As variantes personalizadas não estão incluídas.

## Reprodução

`node ferramentas/analisar-arquetipos.js 4` (resultado bruto: `ferramentas/resultado-arquetipos.txt`).

Testes: 28 decks, custo baixo, 170 etapas da Academia, previsões de Formação, regras de jogo e sincronização local; as 170 etapas foram executadas também no Edge durante a calibração.
