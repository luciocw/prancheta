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

| País | 1ª divisão | 2ª divisão | Fator de riqueza |
|---|---|---|---|
| Brasil | 68–86 (Série A) | 58–68 (B) · 50–59 (C) · 42–51 (D) | 1,0 |
| Inglaterra | 70–87 | 58–70 | 1,2 |
| Espanha | 68–87 | 56–68 | 1,0 |
| Itália | 68–86 | 56–68 | 1,0 |
| Alemanha | 68–86 | 56–68 | 1,0 |
| Portugal | 60–82 | 50–60 | 0,6 |
| Argentina | 62–82 | 52–62 | 0,6 |
| Colômbia, Chile, Uruguai | 54–72 | — | 0,35 |

**Regra de projeto: a Série A do Brasil está no mesmo patamar das quatro grandes ligas europeias.** Os melhores times brasileiros têm a mesma Força, o mesmo prestígio e o mesmo poder de compra dos grandes europeus; não existe um degrau "só Europa" acima deles. A única diferença é a Inglaterra, um pouco mais rica e mais forte no meio de tabela.

O fator de riqueza multiplica TV, patrocínio e prêmios em relação aos valores do Brasil (doc 02, seção 6).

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

## 6. Ranking e convites

Cada clube tem um **prestígio** (0 a 100), recalculado ao fim da temporada com base nas últimas 5 campanhas. O prestígio define: patrocínio, interesse do público, força dos juvenis e que técnicos o clube convida.
