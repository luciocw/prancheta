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

### Copa Austral (segundo escalão)

- 16 times que ficaram logo abaixo das vagas principais. Mata-mata em ida e volta desde as oitavas, final única.

### Taça do Velho Continente

- 16 times: Inglaterra 4, Espanha 4, Itália 3, Alemanha 3, Portugal 2.
- Mesmo formato da Taça das Américas.

### Copa Boreal (segundo escalão)

- 16 times, mata-mata em ida e volta, final única.

### Taça dos Dois Mundos

- Campeão sul-americano contra campeão europeu, jogo único em campo neutro, na última semana da temporada.

## 4. Calendário

Temporada completa com 16 times por divisão: 30 rodadas de liga, em 34 semanas. As copas ocupam datas de meio de semana. É o calendário usado nas simulações.

| Semana | Fim de semana | Meio de semana |
|---|---|---|
| 1 | Supercopa | — |
| 2 | livre (pré-temporada) | — |
| 3–32 | Liga, rodadas 1 a 30 | ver abaixo |
| 33 | — | Final da Taça das Américas e da Copa dos Campeões |
| 34 | Taça dos Dois Mundos e fim de temporada | — |

| Competição de meio de semana | Semanas |
|---|---|
| Copa Nacional (6 fases no Brasil; países com menos times entram nas fases seguintes) | 4, 9, 15, 21, 27 e final na 32 |
| Continental principal, fase de grupos (6 rodadas) | 6, 8, 11, 13, 16, 18 |
| Continental principal, quartas (ida e volta) | 20 e 23 |
| Continental principal, semifinais (ida e volta) | 25 e 28 |
| Continental principal, final | 33 |
| Segundo escalão, oitavas (ida e volta) | 7 e 10 |
| Segundo escalão, quartas | 12 e 14 |
| Segundo escalão, semifinais | 17 e 19 |
| Segundo escalão, final | 30 |

Nenhum clube joga duas competições de meio de semana na mesma data: quem está na continental principal não está no segundo escalão, e as datas da Copa Nacional não coincidem com as continentais.

Regras do gerador de calendário:

- Algoritmo de rodízio (tabela de Berger, método do círculo) para turno e returno, com alternância de mando. O returno repete os confrontos do turno com o mando invertido, começando pela 2ª rodada do turno (a 1ª vira a última): é o que garante que ninguém jogue três vezes seguidas no mesmo mando, nem na virada do turno.
- Nenhum time joga mais de duas vezes seguidas em casa ou fora (garantido para 12, 16 e 20 times; teste em `tests/engine/calendario.test.ts`).
- Ligas com 12 times (22 rodadas) começam na semana 11 para terminar junto, na semana 32.
- O calendário é o mesmo para todos os países, o que simplifica a simulação em paralelo.

**Como ficou no motor (Fase 5):**

- Cada semana tem até duas datas: o fim de semana (liga, Supercopa, Taça dos Dois Mundos) vem antes do meio de semana (copas). O caixa anda uma vez por semana, na última data dela.
- **Temporada curta**: as ligas jogam só o turno (17 semanas). As copas nacionais e a Supercopa usam a metade da semana da completa (arredondada, mínimo 2) e pagam metade dos prêmios. **As copas continentais e a Intercontinental só existem na temporada completa**: com 8 a 9 datas livres, não cabem grupos, ida e volta e final sem empilhar jogos.
- As copas continentais só são disputadas no Modo Mundo, quando os países do continente estão todos no jogo (sempre, hoje, porque o Modo Mundo simula os dez países).
- Jogos sem técnico humano e de competições sem clube humano vão pela simulação rápida (doc 02, seção 4.5); os demais, pelo motor completo. Datas sem jogo de humano passam sozinhas.
- Na Copa Nacional e na Grande Copa, nas duas primeiras fases o time da divisão mais baixa joga em casa. Número de clubes fora de potência de 2: os mais fracos jogam uma fase preliminar.
- Ida e volta: decide o agregado; empatado, a volta vai direto aos pênaltis, sem prorrogação. Jogo único empatado: prorrogação e pênaltis. Final continental e Supercopa em campo neutro, com a bilheteria dividida. Copas não pagam TV.
- Uma temporada inteira do Modo Mundo (292 clubes, 19 ligas, 15 copas, 55 datas) roda em cerca de 3 segundos (teste em `tests/engine/mundo.test.ts`).

## 5. Premiação (ordem de grandeza)

| Competição | Campeão | Observação |
|---|---|---|
| Série A | 12M | Escala linear até o 16º |
| Série B / C / D | 3M / 900k / 300k | Bônus de acesso igual ao prêmio do campeão da divisão de cima |
| Copa Nacional | 6M | Cada fase avançada paga uma fração crescente |
| Taça das Américas / Copa dos Campeões | 20M | Paga por fase desde os grupos |
| Segundo escalão continental | 6M | — |
| Taça dos Dois Mundos | 5M | — |

Para os demais países, os valores seguem o fator de riqueza da tabela da seção 1. Os prêmios da Taça das Américas e da Taça do Velho Continente são iguais.

## 6. Simulação do mundo

**Simulada em 10/12/2026** com `tools/calibragem/mundo_futebol.py`: 292 clubes, 19 ligas, mercado único entre todos os países, copa nacional e Supercopa em todos eles, as quatro copas continentais e a Taça dos Dois Mundos.

| Métrica | Resultado |
|---|---|
| Os 20 times mais fortes do mundo (média de 6 sementes) | Inglaterra 4,2 · Alemanha 4,1 · Espanha 4,0 · Itália 3,8 · Brasil 3,8 |
| Taça dos Dois Mundos (6 sementes, 15 temporadas cada) | América do Sul 48 × 42 Europa |
| Taça das Américas em 50 temporadas | Brasil 38, Argentina 12 |
| Taça do Velho Continente em 50 temporadas | Inglaterra 15, Itália 13, Espanha 11, Alemanha 9, Portugal 2 |
| Copa Austral em 50 temporadas | Brasil 32, Argentina 9, Colômbia 4, Chile 2, Uruguai 2 |
| Copa Boreal em 50 temporadas | Espanha 13, Alemanha 12, Inglaterra 11, Itália 9, Portugal 4 |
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
| Grande Copa | todos os clubes, jogo único; mando do time de divisão mais baixa nas duas primeiras fases e sorteio depois, como na Copa Nacional; fase preliminar leva de 80 a 64 (ou de 160 a 128); final em campo neutro |
| Calendário | 42 semanas; copa no meio de semana em 7 datas (8 com 8 divisões) |
| Copas continentais | opção do Novo jogo, desligada por padrão, só na temporada completa (Fase 16). Os 16 melhores clubes de cada continente na classificação geral da pirâmide jogam a Taça das Américas ou a Taça do Velho Continente, em grupos e mata-mata; os campeões se enfrentam na Taça dos Dois Mundos. Não há segundo escalão. O prêmio é 25% do que vale no Modo Mundo, porque clubes da 2ª à 4ª divisão também entram |
| Semanas das continentais | grupos 5, 8, 10, 13, 15 e 18; quartas 20 e 23; semifinais 28 e 30; final 41; Dois Mundos 42. Nenhuma cai junto com a Grande Copa |
| Início padrão | sorteio de um time da última divisão |
| Economia, mercado, carreira | as mesmas regras do Modo Mundo (doc 02) |

Calendário do Modo Clássico (42 semanas):

| Semana | Fim de semana | Meio de semana |
|---|---|---|
| 1–2 | livres (pré-temporada) | — |
| 3–40 | Liga, rodadas 1 a 38 | Grande Copa |
| 41 | livre | — |
| 42 | Fim de temporada | — |

Datas da Grande Copa com 4 divisões: semana 4 (preliminar, de 80 para 64), 9, 14, 19 (oitavas), 25 (quartas), 31 (semifinais) e 37 (final). Com 8 divisões há uma fase a mais: 3 (preliminar, de 160 para 128), 7, 11, 16, 21 (oitavas), 26 (quartas), 32 (semifinais) e 38 (final).

Faixas de Força por divisão, **com sobreposição entre vizinhas**: 70–86 · 62–76 · 54–68 · 46–60 · 40–52 · 34–46 · 28–40 · 22–34. (A primeira versão tinha faixas separadas, 72–86 · 62–72 · 52–62 · 42–52; a subida ficava lenta demais. Ver "Opções testadas".) TV e prêmios da 1ª à 4ª seguem os das Séries A a D; da 5ª à 8ª, os da Série D multiplicados por 0,6 · 0,4 · 0,25 · 0,15.

**Quais clubes entram** (escolhidos entre os 292 de `data/futebol-times.csv`, os de maior Força de cada país; a lista pronta está em `data/futebol-classico.csv`):

| Divisões | BR | EN | ES | IT | DE | AR | PT | UY | CL | CO | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 | 20 | 10 | 10 | 10 | 10 | 8 | 6 | 2 | 2 | 2 | 80 |
| 8 | 40 | 20 | 20 | 20 | 20 | 16 | 12 | 4 | 4 | 4 | 160 |

Os escolhidos são ordenados pela Força e cortados em divisões de 20, com a Força reescalada para a faixa de cada divisão. Assim a 1ª divisão mistura os grandes do Brasil e da Europa, e toda divisão tem times de vários países.

### Simulação

**Simulado em 10/12/2026** com `tools/calibragem/classico_futebol.py`, 20 temporadas, semente 1998, já com as faixas adotadas.

| Métrica | 4 divisões | 8 divisões |
|---|---|---|
| Força por divisão, início → fim | 77→77 · 68→69 · 60→59 · 52→52 | 77→77 · 68→69 · 60→61 · 52→51 · 45→44 · 39→38 · 33→33 · 28→28 |
| Campeão e lanterna da 1ª divisão (de 114 pontos) | 72 e 31 | 71 e 32 |
| Campeões diferentes em 20 temporadas | 13, o maior com 3 títulos | 15, o maior com 4 |
| Grande Copa: campeão por divisão | 1ª: 20 | 1ª: 16 · 2ª: 3 · 3ª: 1 |
| Clubes em divisão diferente da inicial ao fim | 35 de 80 | 78 de 160 |
| Recém-promovido cai no ano seguinte | 32% | 31% |
| Clubes com 12 ou mais semanas no vermelho | 0,1 por temporada | 0,5 por temporada |
| Clubes que trocam de técnico por temporada | 19% | 18% |

Ajuste feito: com 38 rodadas em vez de 30, o ganho e a perda de confiança da diretoria por rodada foram multiplicados por 30/38, para a troca de técnicos ficar perto de 17%.

**Carreira de um humano** começando no 10º clube da última divisão:

| Formato | Modo | Habilidade | Chega à 1ª divisão | Campeão da 1ª divisão | Campeão da Grande Copa |
|---|---|---|---|---|---|
| 4 divisões, 20 temporadas | fiel ao clube | +0% | 0 de 20 | 0 | 0 |
| 4 divisões, 20 temporadas | aceita convites | +0% | 3 de 20, temporada 14 | 0 | 0 |
| 4 divisões, 20 temporadas | fiel ao clube | +4% | **18 de 20**, temporada 15 | 5 | 3 |
| 4 divisões, 20 temporadas | aceita convites | +4% | **19 de 20**, temporada 12 | 11, temporada 13 | 8 |
| 8 divisões, 30 temporadas | fiel ao clube | +4% | 0 de 12 (chega à 5ª ou 6ª divisão) | 0 | 0 |
| 8 divisões, 30 temporadas | aceita convites | +4% | 10 de 12, temporada 14 | 7, temporada 17 | 6 |

### Opções testadas para acelerar a subida (4 divisões, +4%, 20 carreiras)

| Opção | Fiel ao clube chega à 1ª | Aceitando convites chega à 1ª | Resultado |
|---|---|---|---|
| Faixas separadas, 3 acessos (primeira versão) | 1 de 20 | 7 de 20 | lento |
| 4 acessos por divisão | 2 de 20 | 6 de 20 | não ajuda; recém-promovido cai em 51% |
| Prêmio de acesso triplicado | 4 de 20 | 7 de 20 | ajuda pouco |
| **Faixas com sobreposição (adotado)** | **18 de 20** | **19 de 20** | resolve |
| Faixas com sobreposição + prêmio triplicado | 14 de 20 | 16 de 20 | o prêmio não acrescenta |

Leitura:

- **O que travava a subida era o degrau de Força entre divisões**, não o número de vagas nem o dinheiro. Com as faixas se sobrepondo, o time que sobe já chega competitivo.
- Sem acertar nada acima da IA (+0%), o jogador continua preso às duas últimas divisões: a subida não vem de graça.
- **As 8 divisões são a campanha longa** e só fecham para quem aceita convites: fiel a um clube da 8ª divisão, em 30 temporadas chega-se à 5ª ou 6ª.
- A copa ficou mais previsível com 4 divisões (a 1ª ganhou as 20) e mais aberta com 8.

**Pontos abertos para a segunda conferência:**

1. Conferir a mistura de países por divisão em `data/futebol-classico.csv` (a 4ª divisão tem 10 brasileiros e a 8ª, 18) e a reescala de Força para as faixas.
2. Com 8 divisões, 0,5 clube por temporada passa 12 semanas no vermelho (0,1 com 4): rever TV e prêmios das divisões 5 a 8.
3. Grande Copa de 4 divisões sem zebra em 20 temporadas: avaliar dar o mando ao time de divisão mais baixa em todas as fases, e não só nas duas primeiras.

## 8. Ranking e convites

Cada clube tem um **prestígio**, na mesma escala da Força, que anda 30% por temporada em direção ao desempenho (doc 02, seção 6). O prestígio define: patrocínio, interesse do público, força dos juvenis e que técnicos o clube convida.
