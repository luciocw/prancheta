# 03 · Futebol: competições e calendário

Todos os nomes de competições são fictícios e editáveis. A lista completa de times está em `data/futebol-times.csv` (292 times).

## 1. Ligas nacionais

| País | Código | Divisões | Times por divisão | Sobem / caem |
|---|---|---|---|---|
| Brasil | BR | 4 (Séries A, B, C, D) | 16 | 3 |
| Inglaterra | EN | 2 | 16 | 3 |
| Espanha | ES | 2 | 16 | 3 |
| Itália | IT | 2 | 16 | 3 |
| Alemanha | DE | 2 | 16 | 3 |
| Portugal | PT | 2 | 16 | 3 |
| Argentina | AR | 2 | 16 | 3 |
| Uruguai | UY | 1 | 12 | — |
| Chile | CL | 1 | 12 | — |
| Colômbia | CO | 1 | 12 | — |

### Nível de cada liga

Faixa de Força média dos titulares, do time mais fraco ao mais forte de cada divisão:

| País | 1ª divisão | 2ª divisão | Riqueza da 1ª | Riqueza da 2ª |
|---|---|---|---|---|
| Brasil | 68–86 (Série A) | 58–68 (B) · 50–59 (C) · 42–51 (D) | 1,0 | 1,0 |
| Inglaterra | 68–86 | 56–68 | 1,0 | 0,6 |
| Espanha | 68–86 | 56–68 | 1,0 | 0,6 |
| Itália | 68–86 | 56–68 | 1,0 | 0,6 |
| Alemanha | 68–86 | 56–68 | 1,0 | 0,6 |
| Portugal | 60–82 | 50–60 | 0,6 | 0,7 (sobre a Série C) |
| Argentina | 62–82 | 52–62 | 0,6 | 0,8 (sobre a Série C) |
| Colômbia, Chile, Uruguai | 54–72 | — | 1,0 (sobre a Série B) | — |

A riqueza multiplica a cota de TV e os prêmios da divisão brasileira de referência (Série A para as primeiras divisões, Série B para as segundas, salvo indicação); o ingresso sugerido usa a raiz quadrada do fator. O patrocínio segue o prestígio do clube, igual em todo lugar.

**Regra de projeto: a Série A do Brasil está no mesmo patamar das quatro grandes ligas europeias.** Os melhores times brasileiros têm a mesma Força, o mesmo prestígio e o mesmo poder de compra dos grandes europeus; não existe um degrau "só Europa" acima deles. **Nenhum país é maior que os outros**: Brasil, Inglaterra, Espanha, Itália e Alemanha têm exatamente a mesma faixa e a mesma riqueza.

Regras comuns:

- Pontos corridos, turno e returno. Vitória 3, empate 1.
- Desempate: vitórias, saldo de gols, gols marcados, confronto direto, sorteio.
- Na última divisão de cada país ninguém cai.
- Temporada curta (opção do jogador): turno único, com mando sorteado e equilibrado.

O jogador dirige um time de um país. As ligas dos outros países rodam em simulação rápida, só para alimentar tabelas, copas continentais, mercado e convites.

## 2. Copas nacionais

**Copa Nacional** de cada país, mata-mata em jogo único, com prorrogação e pênaltis.

- Brasil: 64 times (todas as divisões), 6 fases. Mando do time de divisão inferior nas duas primeiras fases; depois, sorteio. Final em campo neutro (bilheteria dividida).
- Países com 32 times: 5 fases, mesmas regras.
- Países com 12 times: os 4 melhores da liga anterior entram direto nas quartas; os outros 8 jogam uma fase preliminar.

**Supercopa**: campeão da liga contra campeão da copa, jogo único, na semana 1 da temporada seguinte.

## 3. Copas continentais

### Taça das Américas (América do Sul)

- 16 times: Brasil 5 (4 melhores da Série A + campeão da Copa), Argentina 4, Uruguai 2, Chile 2, Colômbia 2, e o atual campeão.
- Se o campeão já tem vaga, a vaga extra vai para o melhor país no ranking seguinte.
- 4 grupos de 4, turno e returno (6 rodadas). Dois primeiros avançam.
- Quartas e semifinais em ida e volta (placar agregado, depois pênaltis). Final em jogo único.

### Copa Sul-Americana de Clubes (segundo escalão)

- 16 times que ficaram logo abaixo das vagas principais. Mata-mata em ida e volta desde as oitavas, final única.

### Copa dos Campeões da Europa

- 16 times: Inglaterra 4, Espanha 4, Itália 3, Alemanha 3, Portugal 2.
- Mesmo formato da Taça das Américas.

### Taça Europa (segundo escalão)

- 16 times, mata-mata em ida e volta, final única.

### Taça Intercontinental

- Campeão sul-americano contra campeão europeu, jogo único em campo neutro, na última semana da temporada.

## 4. Calendário

Temporada completa com 16 times por divisão: 30 rodadas de liga. As copas ocupam datas de meio de semana, intercaladas.

| Semana | Fim de semana | Meio de semana |
|---|---|---|
| 1 | Supercopa | — |
| 2–5 | Liga 1–4 | Copa Nacional fase 1 (sem. 3) |
| 6–11 | Liga 5–10 | Continental grupos 1–3; Copa fase 2 |
| 12–17 | Liga 11–16 | Continental grupos 4–6; Copa fase 3 |
| 18–23 | Liga 17–22 | Continental quartas; Copa quartas |
| 24–29 | Liga 23–28 | Continental semifinais; Copa semifinal |
| 30–31 | Liga 29–30 | Final da Copa Nacional |
| 32 | — | Final continental |
| 33 | Taça Intercontinental | — |
| 34 | Fim de temporada | — |

Regras do gerador de calendário:

- Algoritmo de rodízio (método do círculo) para turno e returno, com alternância de mando.
- Nenhum time joga mais de duas vezes seguidas em casa ou fora, quando possível.
- Ligas com 12 times (22 rodadas) começam na semana 10 para terminar junto, na semana 31.
- O calendário é o mesmo para todos os países, o que simplifica a simulação em paralelo.

## 5. Premiação (ordem de grandeza)

| Competição | Campeão | Observação |
|---|---|---|
| Série A | 12M | Escala linear até o 16º |
| Série B / C / D | 3M / 900k / 300k | Bônus de acesso igual ao prêmio do campeão da divisão de cima |
| Copa Nacional | 6M | Cada fase avançada paga uma fração crescente |
| Taça das Américas / Copa dos Campeões | 20M | Paga por fase desde os grupos |
| Segundo escalão continental | 6M | — |
| Taça Intercontinental | 5M | — |

Para os demais países, os valores seguem o fator de riqueza da tabela da seção 1. Os prêmios da Taça das Américas e da Copa dos Campeões da Europa são iguais.

## 6. Simulação do mundo

**Simulada em 10/12/2026** com `tools/calibragem/mundo_futebol.py`: 292 clubes, 19 ligas, mercado único entre todos os países, copa nacional e Supercopa em todos eles, as quatro copas continentais e a Taça Intercontinental.

| Métrica | Resultado |
|---|---|
| Os 20 times mais fortes do mundo (média de 6 sementes) | Inglaterra 4,2 · Alemanha 4,1 · Espanha 4,0 · Itália 3,8 · Brasil 3,8 |
| Taça Intercontinental (6 sementes, 15 temporadas cada) | América do Sul 48 × 42 Europa |
| Taça das Américas em 50 temporadas | Brasil 38, Argentina 12 |
| Copa dos Campeões da Europa em 50 temporadas | Inglaterra 15, Itália 13, Espanha 11, Alemanha 9, Portugal 2 |
| Copa Sul-Americana de Clubes em 50 temporadas | Brasil 32, Argentina 9, Colômbia 4, Chile 2, Uruguai 2 |
| Taça Europa em 50 temporadas | Espanha 13, Alemanha 12, Inglaterra 11, Itália 9, Portugal 4 |
| Força das primeiras divisões em 50 temporadas | estável: BR 76→75 · EN 76→76 · ES 76→75 · IT 76→76 · DE 76→76 · PT 70→70 · AR 71→71 |
| Força das segundas divisões em 50 temporadas | sobe devagar e estabiliza por volta da 40ª temporada (média 60,4 → 62,0 na 10ª → 64,2) |
| Compras por temporada | cerca de 250, um quarto delas entre países |
| Clubes com 12 ou mais semanas no vermelho | nenhum |

Com a Inglaterra igualada, os cinco países de elite dividem o topo em partes iguais, e o campeão sul-americano vence o europeu um pouco mais da metade das vezes. A impressão anterior de que o Brasil tinha menos clubes entre os mais fortes era ruído de uma única simulação.

Regras usadas para o segundo escalão: 16 times por torneio (Brasil 4, Argentina 4, Uruguai 3, Chile 3, Colômbia 2; Inglaterra, Espanha, Itália e Alemanha 3 cada, Portugal 4), mata-mata em ida e volta nas semanas 7/10, 12/14 e 17/19, final única na semana 30; 6M no total para o campeão. A Supercopa abre a temporada com o campeão da liga contra o campeão da copa.

**Pontos abertos para a segunda conferência:**

1. As segundas divisões estabilizam cerca de 4 pontos acima do ponto de partida, na metade de cima da faixa. Ou as faixas sobem 3 pontos, ou os elencos iniciais já nascem nesse nível.
2. Uruguai, Chile e Colômbia não ganharam a Taça das Américas em 50 temporadas, só o torneio de segundo escalão. Avaliar se é o desejado.
3. Portugal ganhou a Copa dos Campeões 2 vezes em 50; Argentina, a Taça das Américas 12 vezes. Parece coerente com as faixas, mas é uma escolha de produto.

## 7. Modo Clássico: uma pirâmide só e uma grande copa

O jogo tem **dois modos de futebol**, escolhidos no Novo jogo:

- **Modo Mundo** (seções 1 a 6): cada país com a sua liga, copas nacionais e continentais.
- **Modo Clássico**: uma única grande liga, com clubes de todos os países misturados em divisões, e uma grande copa. É o formato do jogo que inspira o Prancheta.

Decisão do dono do projeto: **4 divisões de 20 times** como padrão, com a opção de **8 divisões** no Novo jogo.

### Regras

| Item | Regra |
|---|---|
| Divisões | 4 (80 clubes) ou 8 (160 clubes), todas com 20 times |
| Liga | turno e returno, 38 rodadas |
| Acesso e rebaixamento | 3 sobem e 3 caem entre divisões vizinhas |
| Grande Copa | todos os clubes, jogo único, mando do time de divisão mais baixa; fase preliminar leva de 80 a 64 (ou de 160 a 128); final em campo neutro |
| Calendário | 42 semanas; copa no meio de semana em 7 datas (8 com 8 divisões) |
| Copas continentais | não existem neste modo |
| Início clássico | sorteio de um time da última divisão |
| Economia, mercado, carreira | as mesmas regras do Modo Mundo (doc 02) |

Faixas de Força por divisão: 72–86 · 62–72 · 52–62 · 42–52 · 36–44 · 30–38 · 24–32 · 18–26. TV e prêmios da 1ª à 4ª seguem os das Séries A a D; da 5ª à 8ª, os da Série D multiplicados por 0,6 · 0,4 · 0,25 · 0,15.

**Quais clubes entram** (proposta, escolhidos entre os 292 de `data/futebol-times.csv`, os de maior Força de cada país):

| Divisões | BR | EN | ES | IT | DE | AR | PT | UY | CL | CO | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 | 20 | 10 | 10 | 10 | 10 | 8 | 6 | 2 | 2 | 2 | 80 |
| 8 | 40 | 20 | 20 | 20 | 20 | 16 | 12 | 4 | 4 | 4 | 160 |

Os escolhidos são ordenados pela Força e cortados em divisões de 20, com a Força reescalada para a faixa de cada divisão. Assim a 1ª divisão mistura os grandes do Brasil e da Europa, e toda divisão tem times de vários países.

### Simulação

**Simulado em 10/12/2026** com `tools/calibragem/classico_futebol.py`, 20 temporadas, semente 1998.

| Métrica | 4 divisões | 8 divisões |
|---|---|---|
| Força por divisão, início → fim | 78→76 · 66→69 · 56→57 · 46→48 | as quatro primeiras iguais; 39→40 · 33→35 · 27→30 · 22→25 |
| Campeão e lanterna da 1ª divisão (de 114 pontos) | 71 e 30 | 73 e 30 |
| Campeões diferentes em 20 temporadas | 15, o maior com 4 títulos | 14, o maior com 4 |
| Grande Copa: campeão da 1ª divisão / da 2ª | 18 / 2 | 19 / 1 |
| Clubes em divisão diferente da inicial ao fim | 30 de 80 | 80 de 160 |
| Recém-promovido cai no ano seguinte | 34% | 39% |
| Clubes com 12 ou mais semanas no vermelho | 0,1 por temporada | 0,2 por temporada |
| Clubes que trocam de técnico por temporada | 17% | 24% (medido antes do ajuste abaixo) |

Ajuste feito: com 38 rodadas em vez de 30, a confiança da diretoria caía mais vezes por temporada e a troca de técnicos subia para 27%. O ganho e a perda de confiança por rodada foram multiplicados por 30/38, e a taxa voltou a 17%.

**Carreira de um humano** começando no 10º clube da última divisão, com as decisões valendo +4% (doc 02, seção 7):

| Formato | Modo | Chega à 1ª divisão | Campeão da 1ª divisão | Campeão da Grande Copa | Divisão média no fim |
|---|---|---|---|---|---|
| 4 divisões, 20 temporadas | fiel ao clube | 1 de 20 | 1 | 0 | 3,2 |
| 4 divisões, 20 temporadas | aceita convites | 7 de 20, temporada 11 | 3, temporada 12 | 1 | 2,8 |
| 8 divisões, 30 temporadas | fiel ao clube | 0 de 12 | 0 | 0 | 4,6 |
| 8 divisões, 30 temporadas | aceita convites | 9 de 12, temporada 14 | 5, temporada 20 | 6, temporada 18 | 3,2 |

Sem vantagem sobre a IA (+0%), nenhuma das 40 carreiras de 4 divisões saiu das duas últimas divisões.

Leitura:

- **As 4 divisões funcionam como liga**: equilíbrio, campeões variados, finanças sãs, copa com zebra ocasional.
- **As 8 divisões também funcionam** e dão uma escada bem mais longa. É uma boa opção para quem quer a campanha de 30 temporadas, e vale só aceitando convites: fiel a um clube da 8ª divisão, ninguém chegou ao topo.
- **A subida no Clássico é mais lenta que no Modo Mundo** (7 de 20 chegam ao topo, contra 15 de 20 na escada do Brasil). Divisões de 20 com 3 acessos são mais difíceis de escalar que divisões de 16.

**Pontos abertos para a segunda conferência:**

1. Acelerar a subida no Clássico. **Testado e descartado**: 4 acessos por divisão em vez de 3 não mudou a carreira (6 de 20 chegam à 1ª divisão aceitando convites, 2 de 20 ficando no clube) e fez o recém-promovido cair mais (51%). Ficam os 3 acessos. Outras opções a testar: prêmio de acesso maior, ou faixas de Força mais próximas entre divisões.
2. Conferir a lista de clubes por país da proposta acima e a reescala de Força.
3. Rodar o relatório de 8 divisões já com o ajuste de confiança.

## 8. Ranking e convites

Cada clube tem um **prestígio** (0 a 100), recalculado ao fim da temporada com base nas últimas 5 campanhas. O prestígio define: patrocínio, interesse do público, força dos juvenis e que técnicos o clube convida.
