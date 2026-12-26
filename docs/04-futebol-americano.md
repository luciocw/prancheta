# 04 · Futebol americano (Prancheta Gridiron)

Segundo modo do jogo, construído sobre o mesmo motor de ligas, finanças, mercado e carreira do futebol. Só mudam: o jogador, a escalação, o motor de partida e as regras de cada liga.

Times em `data/futebol-americano-times.csv` (152 times). Valores numéricos são iniciais e devem ser calibrados por simulação.

## 1. A ideia central: a escada de seis ligas

No futebol, a jornada é subir de divisão. No gridiron, é **subir de liga**. A carreira clássica começa num time da terceira divisão brasileira e o sonho é chegar à liga principal dos EUA.

| Degrau | Liga no jogo | Inspiração real | Prestígio |
|---|---|---|---|
| 0 | Grande Liga Brasileira D3 | divisões regionais de acesso (criação do jogo) | 0 |
| 1 | Grande Liga Brasileira D2 | Superliga D2 | 1 |
| 2 | Grande Liga Brasileira D1 | Superliga D1 | 2 |
| 2 | Liga Austríaca 2 / Liga Alemã 2 | AFL Division I / GFL2 | 2 |
| 3 | Liga Austríaca | AFL | 3 |
| 3 | Liga Mexicana | LFA | 3 |
| 4 | Liga Alemã | GFL | 4 |
| 5 | Liga da Primavera (EUA) | UFL | 5 |
| 6 | Liga Nacional (EUA) | NFL | 6 |

O técnico sobe por convite, conforme a reputação. Dentro de Brasil, Áustria e Alemanha também existe acesso e rebaixamento, como no futebol.

## 2. Formato de cada liga

Formatos baseados na estrutura real de 2026–2027, simplificados.

### Liga Nacional (EUA) — 32 times

**Regra fixa do projeto: esta liga reproduz o formato atual da NFL, sem simplificação.** Reconferido em 10/12/2026: a temporada de 2026 manteve 17 jogos em 18 semanas (272 jogos), 14 times nos playoffs com os campeões de divisão nas quatro primeiras chaves, e prorrogação com posse garantida para os dois times. Em discussão na liga, sem data: temporada de 18 jogos e reordenação das chaves pela campanha. Só os nomes mudam (times, conferências e final são fictícios). Se a NFL alterar o formato, o jogo acompanha.

**Estrutura**

- 2 conferências, **Americana** e **Nacional**, com 16 times cada.
- 4 divisões por conferência (Leste, Norte, Sul, Oeste), 4 times por divisão.
- Cada time fictício ocupa a cidade e a divisão do time real correspondente (ver o CSV).

**Temporada regular: 17 jogos em 18 semanas, 272 jogos no total**

Cada time tem uma semana de folga, entre as semanas 5 e 14. A tabela segue a fórmula oficial:

| Jogos | Adversários |
|---|---|
| 6 | Ida e volta contra os 3 rivais de divisão |
| 4 | Os 4 times de outra divisão da mesma conferência, em rodízio de 3 anos (2 em casa, 2 fora) |
| 4 | Os 4 times de uma divisão da outra conferência, em rodízio de 4 anos (2 em casa, 2 fora) |
| 2 | Os times que terminaram na mesma posição nas outras duas divisões da própria conferência (1 em casa, 1 fora) |
| 1 | Um time da outra conferência que terminou na mesma posição, de uma divisão em rodízio de 4 anos (o "17º jogo") |

- As conferências se alternam a cada ano: uma tem 9 jogos em casa e a outra, 8.
- A última semana tem só jogos de divisão.
- Na primeira temporada do save, "posição do ano anterior" é a ordem de força do CSV.

**Prorrogação**

- Temporada regular: um período de 10 minutos, com posse garantida para os dois times. Se continuar empatado, o jogo **termina empatado** e o empate conta meia vitória na tabela.
- Playoffs: períodos de 15 minutos até haver vencedor, com posse garantida para os dois.

**Playoffs: 14 times, 7 por conferência**

- Cabeças de chave 1 a 4: campeões de divisão, ordenados pela campanha. 5 a 7: as três melhores campanhas restantes (wild cards).
- **Rodada de Wild Card**: 2 × 7, 3 × 6, 4 × 5. O cabeça de chave 1 folga.
- **Rodada Divisional**: o 1 enfrenta o pior classificado que sobrou; os outros dois se enfrentam. Sempre na casa do melhor classificado.
- **Finais de conferência** e depois o **Grande Bowl**, em campo neutro.

**Desempates** (ordem oficial resumida): confronto direto; campanha na divisão (se forem da mesma divisão); campanha contra adversários em comum; campanha na conferência; força das vitórias; força da tabela; pontos marcados e sofridos; sorteio.

**Elenco e mercado**

- Elenco de **53 jogadores**, com **48 relacionados** por jogo, e esquadrão de treino de 16.
- **Teto salarial** rígido, igual para todos e reajustado a cada temporada.
- **Draft de 7 rodadas**: os 18 times fora dos playoffs escolhem primeiro, do pior para o melhor; os de playoff, pela fase em que caíram. Contrato de calouro de 4 anos.
- Mercado livre na entressafra para quem ficou sem contrato; trocas permitidas até a semana 9.
- Sem acesso nem rebaixamento.

**Simplificações de interface, não de formato**: a escalação tem o botão Melhor escalação e o esquadrão de treino é só uma lista de reservas promovíveis. Pré-temporada, escolhas compensatórias de draft e jogos internacionais ficam de fora.

### Liga da Primavera (EUA) — 8 times

- Tabela única, 10 jogos.
- 4 melhores vão às semifinais. Final: **Bowl da Primavera**.
- Teto salarial baixo e igual para todos. Sem draft: a liga recebe os jogadores dispensados da Liga Nacional.
- Evento opcional na 2ª temporada: expansão para 10 times, com duas cidades novas, como a liga real planeja para 2028. Os dois nomes ficam para a conferência de nomes.

### Liga Mexicana — 10 times

- Tabela única, 9 jogos (todos contra todos, turno único).
- 4 melhores vão às semifinais. Final: **Tazón Nacional**.

### Liga Alemã — 14 times + segunda divisão com 16

- Conferências Norte e Sul, 7 times cada. 12 jogos (turno e returno na conferência).
- 4 melhores de cada conferência nas quartas, cruzando: 1º Norte × 4º Sul, 2º Norte × 3º Sul e o inverso. Final: **Bowl do Reno**.
- O último de cada conferência cai. Na Liga Alemã 2 (Norte e Sul com 8 times, 14 jogos), o campeão de cada conferência sobe.

### Liga Austríaca — 8 times + segunda divisão com 8

- Tabela única, 10 jogos (turno único contra os 7, mais 3 jogos de returno contra rivais regionais).
- 4 melhores nas semifinais. Final: **Bowl do Danúbio**.
- O último cai; o campeão da Liga Austríaca 2 (7 jogos + final) sobe.
- Inclui times de Praga, Székesfehérvár, Budapeste e Bratislava, como na liga real.

### Grande Liga Brasileira — três divisões, 56 times

Decisão do dono do projeto: nas ligas em crescimento há liberdade criativa. A Grande Liga Brasileira do jogo mistura times inspirados nos reais com cidades novas e ganha uma pirâmide de três divisões. (A Liga Nacional não muda: segue a NFL.)

| Divisão | Times | Conferências | Jogos | Decisão |
|---|---|---|---|---|
| D1 | 16 | Norte e Sul, 8 cada | 10 (7 na conferência + 3 contra a outra) | 4 melhores de cada conferência: semifinal, final de conferência (**Bowl do Norte**, **Bowl do Sul**) e **Bowl Cruzeiro do Sul** em campo neutro |
| D2 | 16 | Norte e Sul, 8 cada | 10 (igual à D1) | em cada conferência, os dois melhores jogam a final da conferência e o vencedor sobe (2 acessos); os dois que sobem decidem o título da D2 |
| D3 | 24 | Sul, Sudeste, Nordeste e Centro-Norte, 6 cada | 10 (turno e returno) | os 4 campeões regionais jogam duas finais; os dois vencedores sobem |

- **Acesso e rebaixamento**: 2 sobem e 2 caem entre D1 e D2 e entre D2 e D3 (cai o último de cada conferência).
- Faixas de Força, com sobreposição entre divisões vizinhas: D1 48–56, D2 44–52, D3 38–46. Importados: 3 na D1, 1 na D2 e 1 na D3.
- **Reforço de acesso**: quem sobe recebe 25% da receita média da divisão de cima e pode inscrever **2 importados a mais** na primeira temporada. O técnico não é demitido na temporada seguinte ao acesso. Vale para as três ligas com acesso (Brasil, Alemanha, Áustria).
- Dos 56 times, 44 já existiam e 12 são novos (Blumenau, Cascavel, Chapecó, Uberlândia, São José dos Campos, Sorocaba, Petrolina, Mossoró, Feira de Santana, Rio Branco, Sinop e Anápolis). Os nomes passaram pela conferência contra listas de times reais (`data/checagem-de-nomes.md`).

## 3. Jogador

Mesma ficha do futebol (Força 1–99, idade, condição, moral, salário, contrato), com 10 posições:

| Ataque | Defesa | Especiais |
|---|---|---|
| QB quarterback | DL linha defensiva | K chutador |
| RB corredor | LB linebacker | P punter |
| WR recebedor | DB secundária | |
| TE tight end | | |
| OL linha ofensiva | | |

**Elenco**: 30 a 45 jogadores nas ligas menores. Inicial com 40: QB 2, RB 3, WR 5, TE 2, OL 7, DL 7, LB 5, DB 7, K 1, P 1. Na Liga Nacional o elenco é de 53 (QB 3, RB 4, WR 6, TE 3, OL 9, DL 9, LB 7, DB 10, K 1, P 1).

**Titulares (24)**: QB 1, RB 1, WR 3, TE 1, OL 5 · DL 4, LB 3, DB 4 · K 1, P 1.

**Importados**: nas ligas fora dos EUA, todo jogador é local ou importado. Importados são mais fortes e mais caros. Limite por elenco: Brasil 3, Áustria 4, México 6, Alemanha 6. É a principal decisão de mercado nessas ligas.

Faixa de Força média dos titulares: Liga Nacional 78–90, Primavera 68–76, Alemã 58–68 (2ª divisão 46–58), Mexicana e Austríaca 52–62 (Austríaca 2: 40–52), Brasil D1 48–56, D2 44–52 e D3 38–46.

## 4. Escalação e plano de jogo

A tela de escalação mostra os 24 titulares por grupo. **Melhor escalação** resolve em um toque. O que o técnico decide de verdade é o plano de jogo:

| Decisão | Opções | Efeito no motor |
|---|---|---|
| Ataque | Terrestre · Equilibrado · Aéreo | 35%, 52% ou 68% das séries são de passe |
| Ritmo | Gastar relógio · Normal · Acelerado | cada série gasta ×1,25, ×1,00 ou ×0,80 do tempo |
| 4ª descida | Conservador · Normal · Agressivo | arrisca em 10%, 30% ou 60% das vezes entre o meio-campo e a jarda 37 |
| Defesa | Fechar a corrida · Equilibrada · Fechar o passe · Blitz | ×1,14 no setor priorizado e ×0,88 no outro; blitz: passe ×1,12, corrida ×0,97 e 35% mais jogadas longas sofridas no passe |

Ajustes permitidos antes do jogo e no intervalo. Trocar um titular lesionado é automático, com aviso.

### Equilíbrio das opções

**Simulado em 10/12/2026** com `tools/calibragem/planos_gridiron.py` (100.000 jogos por célula, campo neutro, chance de vitória de quem usa a opção).

| Ataque | Elenco equilibrado | Elenco forte no passe | Elenco forte na corrida |
|---|---|---|---|
| Terrestre | 49,0% | 45,9% | **51,1%** |
| Equilibrado | 50,1% | 49,8% | 49,2% |
| Aéreo | 51,0% | **53,4%** | 48,1% |

| Defesa | Contra ataque equilibrado | Contra terrestre | Contra aéreo |
|---|---|---|---|
| Equilibrada | 50,0% | 50,9% | 48,6% |
| Fechar a corrida | 49,9% | **55,7%** | 44,6% |
| Fechar o passe | 50,7% | 47,2% | **53,9%** |
| Blitz | 50,0% | 50,2% | 50,0% |

- **4ª descida**: conservador 49,3%, normal 50,0%, agressivo 51,2%.
- **Ritmo**: quase neutro entre times iguais. O time 4 pontos mais forte vence 59,7% gastando relógio e 60,9% acelerando; o mais fraco, 39,3% e 38,3%. Ou seja, o favorito quer mais posses e o azarão, menos.

(Tabelas refeitas depois da recalibragem do motor. O efeito de fechar um setor subiu de ×1,08/×0,92 para ×1,14/×0,88, para a leitura do adversário pesar mais.)

Nenhuma opção domina: cada uma rende quando combina com o elenco ou com o que o adversário faz. Para chegar aqui, o passe ganhou mais jogadas longas (12,5% contra 5% da corrida; antes eram 9% iguais, e o jogo terrestre vencia sempre) e a blitz ficou menos arriscada.

Pontos abertos: a 4ª descida agressiva ainda é um pouco melhor em qualquer situação, e o ritmo pesa pouco. Avaliar se valem ajuste ou se o ritmo sai da lista de decisões.

### Quanto vale o plano de jogo

**Simulado em 10/12/2026** com `tools/calibragem/decisoes_gridiron.py`: um time escolhe o melhor plano (ataque, defesa e 4ª descida) para cada adversário, conhecendo o elenco e o estilo dele, contra a regra da IA (ataque pelo ponto forte do próprio elenco, defesa pelo ponto forte do adversário, seguida em 70% dos jogos).

| Time | Regra da IA vence | Melhor plano vence | Vale o mesmo que |
|---|---|---|---|
| Mediano | 51,6% | 55,0% | +1,6% de Força |
| 4 pontos mais forte | 60,8% | 63,4% | +1,4% |
| 4 pontos mais fraco | 40,8% | 43,1% | +1,1% |

Com o efeito antigo da defesa (×1,08) eram +0,7% a +1,3%. **No gridiron o plano de jogo vale cerca de +1,5%**, menos que a tática do futebol (+2,3% a +3,0%), porque a regra da IA já lê bem o adversário. O resto da vantagem do jogador vem do draft e do elenco (medidos logo abaixo).

### Quanto valem o draft e a montagem do elenco

**Simulado em 10/12/2026** com `python3 economia_gridiron.py gestao 30 12`. O modelo já dava a cada time da IA uma "qualidade de diretoria" (de −2 a +2), que soma 1,5 ponto de Força por unidade a cada calouro e melhora a evolução dos jovens. O teste fixa essa qualidade no time do humano, na Liga Nacional, por 30 temporadas:

| Draft e elenco do jogador | Plano de jogo | Vitórias por temporada | Playoffs | Títulos em 30 temporadas |
|---|---|---|---|---|
| Médio (0) | regra da IA | 8,3 | 39% | 0,6 |
| Bom (+1, um desvio acima da média) | regra da IA | 9,1 | 48% | 1,4 |
| O melhor da liga (+2) | regra da IA | 9,0 | 49% | 1,4 |
| Bom (+1) | bem escolhido (+1,5%) | 9,5 | 59% | 2,3 (máximo 6) |
| O melhor da liga (+2) | bem escolhido (+1,5%) | 9,6 | 57% | 1,7 |

- Escolher bem no draft vale cerca de **+0,8 vitória por temporada**, o mesmo que +3% de Força em campo. Passar de bom para excelente não rende mais: o teto salarial obriga a soltar os bons jogadores depois do contrato de calouro.
- **Somando plano de jogo e draft, o bom jogador fica em cerca de +4,5%**, na mesma faixa do futebol (+3,5% a +4%). Nas tabelas de carreira da seção 8, a linha de +3% é a referência realista.
- Nas cinco ligas menores não há draft; lá a vantagem vem do plano de jogo e da escolha dos importados (não medida em separado).

## 5. Motor de partida

### 5.1 Unidades

```
PASSE      = 0,45 QB + 0,30 média WR + 0,05 TE + 0,20 média OL
CORRIDA    = 0,45 RB + 0,45 média OL + 0,10 TE
DEF_PASSE  = 0,55 média DB + 0,30 média DL + 0,15 média LB
DEF_CORR   = 0,50 média DL + 0,40 média LB + 0,10 média DB
```

Multiplicadores: mando ×1,02, moral e condição como no futebol. O plano defensivo altera as unidades de defesa conforme a tabela da seção 4.

### 5.2 Simulação por campanha

Cada time tem cerca de 11 campanhas por jogo. Uma campanha é uma sequência de **séries** (conjuntos de descidas) a partir de uma posição no campo. O kickoff põe a bola na jarda 25.

```
Para cada série:
  jogada = passe ou corrida, sorteada pelo plano de ataque
  v      = ofensiva^1,2 / (ofensiva^1,2 + defensiva^1,2)        (0,5 = equilíbrio)

  P(turnover)     = (passe 0,047 | corrida 0,024) × (1,5 − v)
  P(jogada longa) = (passe 0,125 | corrida 0,05) × (0,5 + v)   → avança 25 a 60 jardas
  P(primeira descida) = limitar(0,70 × v / 0,5, 0,40, 0,90)
        converteu → avança 10 a 18 jardas
        falhou    → avança 0 a 9 jardas e chega a 4ª descida

Na 4ª descida:
  da jarda 37 do adversário para frente → tenta field goal
        distância = jardas até a end zone + 17
        P(acerto) = 97% até 30 jardas, caindo 1,68 ponto por jarda (55 jardas ≈ 55%, piso de 35%),
                    × (0,92 + 0,16 × Força do K / 100)
  entre o meio-campo e a jarda 37 → arrisca em 30% das vezes (plano normal); converte com 0,50 × v / 0,5
  senão → punt de 36 a 50 jardas, ajustado pela Força do P; touchback volta para a jarda 20
Chegou à end zone → touchdown; ponto extra 94%, ou tentativa de 2 pontos (48%) quando a IA julgar necessário
```

**Fim de jogo** (últimos 5 minutos do 4º quarto e prorrogação). Sem esta regra, o motor produzia poucos jogos decididos por 3 pontos e poucas prorrogações:

- Atrás ou empatado, e um field goal empata ou vira: chuta assim que chegar à jarda 38 do adversário (campo de 62 jardas percorrido), sem arriscar a 4ª descida.
- Atrás por mais de 3: não chuta nem dá punt; arrisca toda 4ª descida.
- Na prorrogação: field goal basta, e arrisca a 4ª descida a partir da própria jarda 40.

Cada série consome de 42 a 82 segundos de relógio no ritmo normal. Quatro quartos de 15 minutos. A prorrogação segue a regra de cada liga: na Liga Nacional, a da NFL (ver seção 2); nas demais, posses alternadas até haver vencedor.

Pontuadores: o TD é atribuído por sorteio ponderado (passe: QB lança, WR/TE recebe; corrida: RB). As estatísticas individuais são só estas: jardas e TDs de passe, corrida e recepção, sacks, interceptações, field goals.

### 5.3 Calibragem

**Recalibrado em 10/12/2026 contra dados reais da NFL.** A referência deixou de ser "de memória": vem do conjunto público **nflverse** (resultados de todos os jogos, `nfldata/data/games.csv`, e estatísticas por time, `stats_team_reg_2025.csv`), temporadas regulares de 2021 a 2025. Simulação com o núcleo em C (`nucleo.c`, 300.000 jogos) e conferida com `gridiron.py`.

| Métrica | NFL real (2021–2025) | Motor |
|---|---|---|
| Pontos por time | 22,5 | 22,7 |
| Touchdowns de ataque por time | 2,43 (2025) | 2,47 |
| Field goals convertidos por time | 1,71 (2025) | 1,83 |
| Turnovers por time | 1,09 (2025) | 1,11 |
| Séries de passe | 54,4% (2025) | 52% no plano equilibrado |
| Vitória do mandante | 54,0% | 54,2% |
| Jogos que vão à prorrogação | 6,1% | 5,6% |
| Empates por temporada (272 jogos) | 0,8 | 1,1 |
| Jogos decididos por 3 pontos | 14,6% | 14,2% |
| Jogos decididos por 7 pontos | 7,7% | 6,5% |
| Time com +8 de Força média vence (campo neutro) | — | 70,5% |
| Time com +4 de Força média vence (campo neutro) | — | 60,6% |
| Punts e campanhas por time | — | 5,1 e 11,4 |

O que mudou nesta recalibragem: turnovers por série de 0,060/0,030 para 0,047/0,024 (o motor dava 1,40 por time; o real é 1,09), primeira descida de 0,72 para 0,70 e a regra de fim de jogo, que levou os jogos decididos por 3 pontos de 7% para 14% e a prorrogação de 3,5% para 5,6%.

**Motor em TypeScript (Fase 7, 10/12/2026).** Os dados do nflverse foram baixados de novo (`games.csv` e `stats_team_reg_2025.csv`) e a tabela acima se repetiu igual: 22,5 pontos por time, 54,1% de vitórias do mandante, 6,1% de prorrogação, 0,8 empate por temporada, 14,6% e 7,7% de jogos decididos por 3 e por 7 pontos; em 2025, 2,43 TDs, 1,71 field goal e 1,09 turnover por time. O formato também foi reconferido: a tabela de 2026 tem 272 jogos em 18 semanas, e os playoffs de 2025 tiveram 6 + 4 + 2 + 1 jogos (14 times). O motor do jogo (`src/engine/gridiron/`, `npm run calibrar`, `tests/calibragem/gridiron.test.ts`) dá:

| Métrica | NFL real | Motor do jogo |
|---|---|---|
| Pontos por time | 22,5 | 22,5 |
| Touchdowns / field goals / turnovers por time | 2,43 / 1,71 / 1,09 | 2,47 / 1,78 / 1,12 |
| Vitória do mandante | 54,1% | 54,2% |
| Prorrogação / empates por temporada | 6,1% / 0,8 | 5,7% / 1,1 |
| Decididos por 3 / por 7 pontos | 14,6% / 7,7% | 14,7% / 6,8% |
| +8 / +4 de Força vence (campo neutro) | — | 70,9% / 61,0% |
| Liga Nacional, primeira temporada (média de 30): melhor e pior campanha, desvio | 13,8 · 2,8 · 3,12 | 15,0 · 2,1 · 3,25 |

Ajustes feitos na implementação:

- **Field goal a partir da jarda 35 do adversário** (era a 37). Os field goals caíram de 1,83 para 1,78 por time sem mexer nos pontos (ponto aberto 3). A margem de 7 pontos continua um pouco abaixo do real (6,8% contra 7,7%); nenhum ajuste simples mexeu nela, e fica como está.
- **Reputação inicial dos técnicos da Liga Nacional com desvio de 12** (15 nas outras ligas). Com 15, a primeira temporada saía espalhada demais (desvio das vitórias de 3,30). A melhor campanha média segue cerca de 1 vitória acima do real, como no protótipo (seção 8).
- O equilíbrio do plano de jogo se repetiu no motor real (tabelas da seção 4, diferenças de até 1 ponto).
- Na Liga Nacional, os desempates seguem a ordem oficial resumida, aplicada uma vez ao bloco de empatados (a NFL reaplica o critério a cada time eliminado; a diferença só aparece em empates de três ou mais times).

O que ficou para a Fase 8: teto salarial, draft, peneira, evolução e reputação entre temporadas. Na Fase 7, a reputação e os elencos ficam fixos de um ano para o outro.

**Fantasy Intel como fonte**: os dados do Fantasy Intel vêm do Sleeper e descrevem jogadores e ligas de fantasy, não resultados e estatísticas de times. Para calibrar o motor, a fonte certa é o nflverse. O Fantasy Intel pode servir mais adiante para a distribuição de produção individual (jardas e TDs por posição), se o jogo ganhar estatísticas de jogador mais ricas.

**Pontos abertos para a segunda conferência (na implementação em TypeScript):**

1. Reproduzir as métricas com o motor real: unidades diferentes para passe e corrida, plano de jogo, blitz, ritmo e lesões.
2. Baixar de novo os dados do nflverse e repetir a tabela antes da Fase 7 (o formato e os números da liga real mudam de um ano para o outro).
3. Margem de 7 pontos um pouco abaixo do real (6,5% contra 7,7%) e field goals um pouco acima (1,83 contra 1,71).
4. O equilíbrio do plano de jogo está na seção 4; teto salarial, draft, playoffs e as outras ligas, na seção 8.

### 5.4 Rodada ao vivo

Mesmo formato do futebol: todos os jogos da rodada correndo juntos, com o placar e o relato das campanhas ("TD de 34 jardas", "Field goal de 41", "Interceptação"). ~~O jogador pode pedir pausa para mudar o plano.~~ **Como ficou:** o plano muda no intervalo (Fase 8) e num pedido de tempo por tempo de jogo (Fase 14), e vale só para aquele jogo. A rodada mostra os jogos da divisão do técnico. Em 1× dura um minuto (60 segundos de jogo por segundo); em 4×, 15 segundos.

### 5.5 Números dos jogadores e prêmios (Fase 13)

O jogo continua decidido pelas forças das unidades. Os números vêm depois: cada campanha guarda as jardas pelo ar e pelo chão, e um sorteio à parte diz quem lançou, recebeu, correu, derrubou ou interceptou. Por isso nenhum placar nem calibragem mudou. O mesmo sorteio dá os nomes nos lances da rodada ao vivo.

| Por time e jogo | Liga Nacional no motor | Meta |
|---|---|---|
| Jardas de passe | 217 | 195 a 240 |
| Jardas de corrida | 118 | 100 a 135 |
| Sacks | 2,4 | 1,9 a 2,9 |
| Interceptações | 0,8 | cerca de 0,8 |

- **O que se conta**: jardas de passe, corrida e recepção, TDs, passes para TD, interceptações sofridas e feitas, sacks e field goals. Só a temporada regular vale, e zera na virada.
- **Prêmios por divisão**: melhor jogador (números do ataque, com peso da campanha do time), melhor defensor, revelação (até 23 anos) e a seleção da temporada, com os 24 titulares.
- **Ficha com carreira**: uma linha por temporada (time, Força, jogos, números, título e prêmios) para quem está ou já esteve no seu clube. Os outros não têm ficha, para o save não crescer sem fim.

## 6. O que muda na gestão

- **Teto salarial** (Liga Nacional e da Primavera): a folha não pode passar do teto. O jogo bloqueia a contratação e mostra quanto falta. O teto é a folha média da liga no início do save.
- **Salário por temporada** (em milhões): `peso da posição × 1,11^(Força − 75)`, com mínimo de 0,8. Pesos: QB 3,0 · WR 1,2 · DL 1,2 · OL 1,1 · DB 1,0 · LB 0,9 · RB 0,7 · TE 0,7 · K 0,3 · P 0,25. A partir dos 30 anos o pedido cai 20%, e dos 32, 45%.
- **Contratos**: calouro assina por 4 anos a 45% do valor de mercado; veterano, por 2 a 4 anos pelo valor de mercado. O salário fica fixo até o fim do contrato.
- **Draft** (só Liga Nacional): 7 rodadas, na ordem descrita na seção 2. Calouros de 21–23 anos com Força visível em faixa ("70–78"), revelada depois da primeira temporada. Força média do calouro: 79 na 1ª rodada, caindo 2,6 por rodada (desvio de 4,5).
- **Evolução**: até 24 anos, 0 a +4 por temporada; 25–28, −1 a +2; 29–31, −3 a +1; 32 ou mais, −5 a −1. QB, K e P envelhecem 3 anos mais devagar. Aposentadoria: 35% de chance por ano a partir dos 33.
- **Peneira** (demais ligas): 5 calouros locais por temporada, como os juvenis do futebol.
- **Lesões**: mais frequentes que no futebol (0,9 por time por jogo, a maioria de 1–2 semanas).
- **Calendário**: um jogo por semana, uma semana de folga por time nas ligas com 12 jogos ou mais.
- **Finanças**: mesmo módulo do futebol, com caixa semanal. A receita da temporada (seção 8: folha padrão do prestígio com 15% de folga, dividida por 0,62) se divide assim:

  | Fonte | Liga Nacional e Primavera | Demais ligas | Quando entra |
  |---|---|---|---|
  | TV e cota da liga | 55% | 10% | parcelas iguais, toda semana da temporada |
  | Patrocínio | 20% | 55% | metade na semana 1, o resto em parcelas semanais |
  | Bilheteria | 20% | 30% | só em jogo em casa; varia ±15% com a fase do time |
  | Prêmios e playoffs | 5% | 5% | no fim da temporada: metade garantida a todos, metade pela campanha |

  O total da temporada segue o modelo da seção 8 (varia com a campanha; o campeão recebe um bônus à parte). Esta tabela só reparte esse total pelas semanas. Salários saem toda semana da temporada (folha anual ÷ semanas). Custos operacionais: 30% da receita, em parcelas semanais. Fora dos EUA o público é de 500 a 8.000 pessoas.

  **Simulado em 10/12/2026** com `tools/calibragem/caixa_gridiron.py` (20.000 temporadas por caso, time com folha de 65% da receita):

  | Divisão da receita | Semanas no vermelho | Fecha a temporada no vermelho |
  |---|---|---|
  | Primeira proposta (patrocínio só semanal, prêmio só por campanha, bilheteria ±25%), Liga Nacional | 9,3 de 18 | 19% |
  | Primeira proposta, demais ligas (prêmios de 10%) | 7,0 de 10 | 37% |
  | **Adotada**, Liga Nacional | 2,2 de 18 | 2% |
  | **Adotada**, Liga da Primavera | 1,6 de 10 | 2% |
  | **Adotada**, demais ligas | 1,0 de 10 | 9% |

  A primeira proposta deixava o time metade da temporada no vermelho, só por causa da ordem dos pagamentos. Com metade do patrocínio adiantada e metade do prêmio garantida, o aperto vira exceção: uma ou duas semanas, quando a tabela começa com jogos fora. O pior saldo típico fica em cerca de −1% da receita anual.

- **Entressafra**: aposentadorias → evolução → renovações → draft ou peneira → mercado livre → convites para o técnico.

**Como ficou no jogo (Fase 8), por decisão de deixar a carreira rápida** (doc 01, pilar da agilidade, e o pedido do dono do projeto de um jogo "veloz, para jogar 5 a 10 minutos"):

- **Finanças por temporada**, não por semana: receita, salários e custos entram de uma vez na entressafra (o modelo da seção 8 e a tabela acima dão o total; a divisão semanal fica para depois). O caixa aparece no Escritório e no Clube.
- **Na entressafra o auxiliar faz a primeira versão do elenco** (draft, renovações, peneira e importados), com as mesmas regras da IA. O técnico muda o que quiser antes da primeira rodada e durante a temporada (Fase 11, abaixo). Desde a Fase 12, os calouros podem ser escolhidos à mão.

**Fase 11: o técnico manda no elenco.** O dono do projeto jogou e não achou o que decidir: só avançar. Regras do mercado do técnico:

- **Agentes livres**: 26 nomes por temporada, na faixa da divisão (Força média 5 abaixo do meio dela, desvio 4), mais quem saiu do elenco na entressafra. Contrato de 1, 2 ou 3 anos (5% e 10% mais caro por ano nos longos). Por semana, cada livre tem 12% de chance de assinar com outro clube, os pedidos caem 10% (até metade do valor de mercado) e há 70% de chance de chegar um nome novo. Abre na semana 1 e fecha no mata-mata.
- **Importados**: até 5 na lista, contrato de um ano, dentro das vagas da divisão.
- **Dispensa**: de graça antes da primeira rodada; depois, ao menos metade do salário do ano (mais, conforme a temporada anda) continua na folha. Elenco mínimo de 30 e nunca menos gente que os titulares da posição. Máximo de 45 (53 na Liga Nacional).
- **Renovação** de quem está no último ano, durante a temporada. Quem não for renovado passa pelo auxiliar na entressafra.
- **Trocas** um por um dentro da divisão, até a metade da temporada regular (semana 9 na Liga Nacional), uma por clube. O outro clube precisa receber 10% mais valor (posição, Força e idade), não piorar em campo e caber na folha dele.
- **Escalação à mão**: o técnico fixa um jogador no time ou no banco; o resto é "Melhor escalação". Quem tem até 24 anos (QB, K e P, até 27) e faz 6 jogos ou mais de titular evolui 1 ponto a mais, o que dá motivo para escalar um jovem. Vale para todos os times.
- **Demissão**: os 4% de troca de técnico por acaso valem só para a IA. Antes, o jogador podia cair por sorteio mesmo com campanha boa.

Medido com o motor real: a Força das ligas segue estável em 60 temporadas (Liga Nacional 83,8 → 83,7; D1 / D2 / D3 do Brasil 52,9 / 48,7 / 42,6 → 53,5 / 50,0 / 45,1). Em 20 carreiras de até 8 temporadas a partir da D3, sem mexer em nada o aproveitamento foi de 53%; contratando os melhores livres, 58%; contratando e trocando sem critério de idade, 54%. A gestão ajuda e não cria dinastia. São amostras pequenas: diferenças de 2 ou 3 pontos são ruído.

**Fase 9: 100 temporadas, só com a IA** (`npm run longo`). A Força média de cada liga fica estável, sem ajuste: Liga Nacional 83,7 → 82,2, Liga de Acesso 71,9 → 72,1, Liga Alemã 63,7 → 63,3, Grande Liga Brasileira D1 / D2 / D3 52,6 / 48,7 / 42,7 → 53,4 / 49,1 / 43,8. A Liga Nacional teve 28 campeões diferentes em 100 anos e nenhum time acima do teto. No pior ano, 13 times de todas as ligas fecharam com caixa negativo (as finanças são anuais e o auxiliar corta folha no ano seguinte).

**Fase 12: draft e peneira pelo técnico.**

- **A pergunta vem todo ano, na hora**: "Escolher os calouros" ou "Deixar com o auxiliar". Não é uma opção escondida em menu, e o técnico pode passar o resto para o auxiliar no meio. O auxiliar escolhe como a IA, sem punição.
- **Convites antes das escolhas.** Antes os calouros entravam primeiro; agora a ordem é convites → escolhas, para o técnico escolher sempre para o time que vai dirigir.
- **O que cada liga oferece**: Liga Nacional, draft de 7 rodadas na ordem da seção 2; Liga da Primavera, 6 entre 12 dispensados da Liga Nacional; demais ligas, peneira de 5 entre 10 candidatos locais. Pode-se ficar com menos: as vagas que sobram vão para o Mercado.
- **O que o técnico vê**: posição, idade e a Força em faixa de 8 pontos ("70–78"), centrada na opinião do olheiro, que erra com desvio de 3. A Força real aparece quando as escolhas terminam. (A seção 6 dizia "depois da primeira temporada"; não dá para esconder tanto tempo, porque a escalação automática e a Força do time entregariam o número.)
- **Turma do draft**: 224 calouros gerados pela regra atual (79 na 1ª rodada, −2,6 por rodada, até −4 dentro dela), com desvio de 2,5 no lugar de 4,5, mais 16 de Força 60. A IA escolhe pela faixa, com um gosto próprio (desvio de 1) e desconto de 1,5 para quem não supre uma das quatro maiores carências do elenco. Se o técnico deixa tudo com o auxiliar, o draft roda como antes, sem turma.
- **Contrato** como hoje: 4 anos a 45% do valor de mercado no draft; na peneira, o salário de mercado.
- **Escolhido à mão não é cortado** pelo auxiliar na montagem do elenco daquele ano. O salário de cada candidato não aparece, porque entregaria a Força.
- **Entrou depois**: relatório de olheiro (Fase 14) e troca de escolhas do draft (Fase 15).

Medido com o motor real (4 carreiras de 20 temporadas na Liga Nacional), Força média por rodada:

| | 1ª | 2ª | 3ª | 4ª | 5ª | 6ª | 7ª |
|---|---|---|---|---|---|---|---|
| Meta (regra do automático) | 77,0 | 74,4 | 71,8 | 69,2 | 66,6 | 64,0 | 61,4 |
| Draft com o técnico escolhendo | 77,1 | 74,1 | 71,5 | 69,3 | 66,8 | 64,4 | 62,0 |

Quem leva sempre a melhor faixa ganha 1,5 ponto por calouro sobre o auxiliar no mesmo draft (71,0 contra 69,5). A Força da Liga Nacional segue estável: 83,8 → 84,3 em 60 temporadas escolhendo à mão, com os pesos anteriores da IA, e 84,2 em 20 com os finais. Na peneira são 2,5 pontos por calouro, ou 1,4 na Força de um time da D3 (duas carreiras de 25 temporadas).

### Fase 14: gastar o caixa, semanas de caixa, relatórios e pedido de tempo

**Semanas de caixa.** O total da temporada não mudou: a receita só passou a chegar aos poucos. Metade vem em cotas iguais por semana, 40% em bilheteria (só nos jogos em casa), e o resto, que depende da campanha e do título, no fechamento. Folha e gastos do clube saem por semana. O limite de folha usa o caixa do começo do ano, para não oscilar a cada rodada.

**Investir no clube.** Três setores com três níveis cada. O preço é uma fração da receita base do clube: 8%, 16% e 28%. A obra fica pronta na hora, e só o clube do técnico investe.

| Setor | Efeito por nível |
|---|---|
| Centro de treino | 10% de chance de cada jogador de até 28 anos ganhar 1 ponto na virada |
| Olheiros | Some um sexto do erro da opinião geral; a faixa vai de ±4 para ±3, ±3 e ±2; mais 2 relatórios |
| Estádio | Mais 4% da receita base em bilheteria por temporada |

**Relatório de olheiro.** Na escolha dos calouros, 5 relatórios (mais 2 por nível), a 0,5% da receita base cada. A faixa daquele nome cai para ±1. Os outros clubes seguem a opinião geral e não ganham nada com os seus olheiros.

**Pedido de tempo.** Um por tempo de jogo, fora da prorrogação. A campanha em curso termina com o plano antigo; as seguintes usam o novo. O que já apareceu na tela não muda.

**Medidas** (4 clubes, 9 temporadas):

| | Sem investir | Investindo tudo |
|---|---|---|
| Tempo para completar os 9 níveis | – | 6 a 9 temporadas |
| Força dos titulares em relação ao prestígio, Liga Nacional | –0,1 | +1,0 |
| Força dos titulares em relação ao prestígio, D3 | +1,0 | +0,8 (o dinheiro também conta no limite de folha) |
| Força média por calouro, Liga Nacional | 71,9 | 74,1 (olheiros no nível 3, com relatórios) |

### Fase 15: trocar escolhas e disputar agentes livres

**Troca de escolhas do draft.** Antes de o draft começar e em cada vez do técnico, até três clubes oferecem descer (a escolha dele por uma mais baixa e uma extra) e até três oferecem subir (a próxima escolha dele e uma mais baixa por uma mais alta). O valor de cada escolha vem da Força média do calouro naquela posição, medida em 24 drafts: 79,6 na primeira, 73,1 na 64ª, 60,8 na última, quase em linha reta. O outro clube sempre recebe 5% a mais do que dá, e cada clube troca uma vez por draft.

| Total de valor dos calouros, média de 14 drafts | Escolhas | Valor |
|---|---|---|
| Sem trocar | 7 | 4,70 |
| Descendo sempre que dá | 14 | 4,13 |
| Subindo sempre que dá | 4 | 3,91 |

O save do futebol americano passou à versão 5: guarda o dono de cada escolha. Num save antigo com o draft pela metade, os donos voltam a ser os da ordem.

Trocar serve para mudar o tipo de turma (mais nomes ou um nome melhor), não para ganhar Força de graça.

**Disputa por agente livre.** Até dois clubes da divisão podem querer o mesmo jogador, desde que ele fosse titular lá e caiba na folha deles. A janela avisa quem são antes da oferta. Se um deles cobrir, o técnico cobre de volta ou desiste, e quem desiste vê o jogador assinar com o rival. Cada rival tem um limite secreto de até 40% acima do pedido. Cada lance sobe ao menos $ 1 mil (até a Fase 16, o arredondamento travava a disputa por jogador barato). Os rivais são os mesmos a semana toda: fechar e abrir a janela não refaz o sorteio. Importado não tem disputa.

| | Superliga Brasil | Europa | Liga Nacional |
|---|---|---|---|
| Reforços de verdade que são disputados | 54% | 18% | 40% |
| Quanto se paga a mais, em média | 15% | 5% | 11% |

Na Europa há menos disputa porque os clubes têm menos folga na folha.

## 7. Reaproveitamento do motor

| Módulo | Compartilhado | Específico |
|---|---|---|
| Calendário, tabela, desempates, mata-mata | Sim | Regra de desempate por liga |
| Finanças, estádio, banco | Sim | Teto salarial |
| Mercado, contratos | Sim | Importados, draft |
| Carreira, reputação, convites | Sim | Escada de ligas |
| Geração de jogadores | Sim | Posições e distribuição |
| Partida | Interface comum (`simularPartida`) | Motor por esporte |
| Rodada ao vivo, telas | Estrutura comum | Relógio e feed por esporte |

## 8. Reputação do técnico, teto salarial, draft e playoffs

### Decisão tomada: o rendimento do time vem da reputação do técnico

Só com teto, draft e mercado livre, a simulação mostrou todos os times da Liga Nacional convergindo para a mesma Força em cinco temporadas: a liga virava sorte pura, sem times bons, ruins nem dinastias. A solução aprovada pelo dono do projeto liga o rendimento à carreira:

- Todo técnico, humano ou da IA, tem **reputação de 0 a 100**. A média de cada liga é 50.
- Nas cinco ligas menores, as unidades do time rendem **+6% a cada 15 pontos de reputação acima de 50**, e −6% a cada 15 abaixo. A reputação muda a cada temporada: volta 25% em direção a 50, sobe ou desce com o aproveitamento e tem um acaso de ±5.
- Na **Liga Nacional**, depois da recalibragem contra os dados reais: **±9% a cada 15 pontos**; a reputação volta 60% em direção a 50 a cada ano, soma 0,8 ponto por vitória acima de 8,5 e tem um acaso de ±13. A liga real muda muito de um ano para o outro (correlação de 0,30), e por isso a reputação lá é mais volátil.
- **Limite do bônus de reputação: ±12%**, nas seis ligas. O limite vale para o bônus de reputação; o que o jogador ganha com o plano de jogo e com o elenco vem do próprio motor e entra por cima.
- Na Liga Nacional, duas temporadas seguidas com menos de 6 vitórias demitem o técnico da IA. O substituto chega com reputação em torno de 45.
- A reputação é medida dentro da liga: ao subir de liga por convite, o técnico recomeça perto de 45 nela.
- Não cria tela nova: aparece como uma barra na tela Carreira.

O futebol usa a mesma ideia, com uma escala mundial de reputação em vez de uma por liga (doc 02, seção 7).

### Clássicos, conquistas e desafio (Fase 17)

- **Clássicos**: times da mesma cidade, ou o vizinho de força no grupo. No fim da temporada, o saldo de clássicos da temporada regular soma até 3 pontos na reputação do técnico, ou tira até 3. Só vale para o time do jogador.
- **Recordes**: campeões das seis ligas; maiores marcas de passe, corrida, recepção e sacks e maiores placares, só da liga em que o técnico está, porque temporadas de tamanhos diferentes não se comparam.
- **Conquistas**: 12, da primeira vitória a "Da D3 ao título" e à Liga Nacional.
- **Desafio da semana**: uma temporada com o mesmo time da D3 para todos. Nota: 5 por vitória, com os playoffs, e 20 pelo título.
- O save passou à **versão 6** (`historia`, `retrospecto`, `desafio`). Num save antigo, o livro começa com os títulos do próprio técnico.

### Liga Nacional: resultado da simulação

**Simulada em 10/12/2026** com `tools/calibragem/economia_gridiron.py`: 32 times, elencos de 53, tabela pela fórmula oficial (272 jogos), prorrogação da NFL, lesões, playoffs com 14 times, draft ordenado pela fase de eliminação, 30 temporadas, duas sementes. Referência real calculada com os dados do nflverse (seção 5.3).

| Métrica | NFL real | Resultado (duas sementes) |
|---|---|---|
| Melhor campanha da temporada | 13,8 vitórias (2021–2025) | 14,6 e 14,6 |
| Pior campanha | 2,8 vitórias | 2,6 e 2,3 |
| Desvio-padrão das vitórias | 3,12 | 3,06 e 3,14 |
| Correlação das vitórias de um ano para o outro | 0,30 | 0,29 e 0,27 |
| Os 5 piores times no ano seguinte | +4,1 vitórias | +3,6 e +3,5 |
| Campeões diferentes | 14 em 27 temporadas (1999–2025), o maior com 6 títulos | 21 e 18 em 30, o maior com 2 e 3 |
| Bicampeonatos seguidos | 2 em 27 temporadas | 1 e 2 em 30 |
| Cabeça de chave 1 campeão | — | 33% e 30% |
| Campeão vindo de wild card | — | 13% e 33% |
| Jogos empatados por temporada | 0,8 | 0,5 |
| Lesões de titulares por time por jogo | — | 0,91 |
| Força média dos titulares em 30 temporadas | estável | 83,1 → 81,8 |
| Times acima do teto | nenhum | nenhum |

Leitura: a temporada regular bate com a liga real. A diferença que sobra está nas dinastias: a liga real tem um time com 6 títulos em 27 anos, e a simulação, no máximo 3 em 30. Para o jogo isso é aceitável (a dinastia fica para o jogador construir).

Outros parâmetros ajustados: a primeira escolha de cada rodada do draft vale 4 pontos de Força a mais que a última (era menos), para os piores times se recuperarem como na liga real. Lesões: cada titular tem 3,75% de chance por jogo; 70% ficam fora 1 a 2 jogos, 20% de 3 a 6 e 10% o resto da temporada.

**Técnico humano na Liga Nacional** (num time mediano, sem ser demitido, 30 temporadas, 12 carreiras por linha; bônus de reputação limitado a ±12% e a habilidade do jogador somada por cima, como o jogo real vai funcionar):

| Habilidade | Vitórias por temporada | Vai aos playoffs | Títulos em 30 temporadas |
|---|---|---|---|
| +0% | 8,8 | 46% | 0,6 (máximo 2) |
| +3% | 9,4 | 55% | 1,4 (máximo 4) |
| +6% | 10,5 | 69% | 2,9 (máximo 5) |

**A dinastia do humano acabou.** Na primeira versão, com +6%, eram 7 títulos em 30 temporadas (máximo 12); agora são cerca de 3 (máximo 5). O que mudou foi a reputação mais volátil da liga recalibrada, que impede o técnico de acumular bônus ano após ano. Um teste anterior limitava a soma de reputação e habilidade; o jogo real não tem como medir a habilidade do jogador, e por isso a regra ficou só sobre a reputação. Limite de ±6% dá praticamente o mesmo para o humano (3,2 títulos com +6%), mas achata a liga (desvio das vitórias de 2,6 contra 3,1 do real); ficou o de ±12%.

Pontos abertos: a melhor campanha média ficou 0,8 vitória acima do real; o desfecho dos playoffs varia bastante entre sementes.

### As seis ligas com elenco, importados e finanças

**Simuladas em 10/12/2026** com `tools/calibragem/mundo_gridiron.py`, 30 temporadas. As cinco ligas menores rodam com elenco individual de 40, importados, peneira, orçamento, acesso e rebaixamento; a Liga Nacional roda junto, com o modelo completo.

Regras do modelo das cinco ligas:

- **Receita** do clube por temporada: a folha padrão do seu prestígio com 15% de folga, dividida por 0,62. Varia ±10% com a campanha; o campeão ganha 15% da receita média da divisão.
- **Orçamento de salários**: 62% da receita, mais metade do caixa positivo. Custos operacionais de 30% da receita.
- **Teto suave** (freio de dinastia): nas ligas sem teto salarial, ninguém gasta mais que 1,25 vez a folha média da divisão.
- **Importados**: Força entre o teto da faixa da divisão −1 e +6, salário 30% maior que o de um local igual, contrato de um ano. Na segunda divisão, metade do limite.
- **Peneira**: 5 calouros locais por temporada, 10 pontos abaixo do nível do time. Vagas restantes são preenchidas por locais sem clube, 5 pontos abaixo do prestígio.
- **Liga da Primavera**: teto de 1,08 vez a folha média inicial, sem peneira; cada time recebe 6 dispensados da Liga Nacional por temporada.

| Liga | Jogos | Campeões diferentes | Maior vencedor | Melhor campanha é campeã | Aproveitamento do melhor e do pior | Força em 30 temporadas | Importados entre os 24 titulares |
|---|---|---|---|---|---|---|---|
| Primavera | 10 | 8 | 8 títulos | 20% | 76% e 22% | 72 → 73 | — |
| México | 9 | 7 | 6 títulos | 33% | 81% e 15% | 58 → 57 | 1,9 |
| Alemanha | 12 | 15 | 8 títulos | 23% | 81% e 23% | 64 → 62 (2ª: 53 → 55) | 3,0 |
| Áustria | 10 | 10 | 7 títulos | 30% | 78% e 21% | 57 → 56 (2ª: 47 → 48) | 2,6 |
| Brasil (3 divisões) | 10 | 17 | 5 títulos | 20% | 83% e 15% | 53 → 52 (2ª: 48 → 48; 3ª: 43 → 44) | 2,4 |

Finanças: folha média de 65% da receita e nenhum dos 120 times com saldo acumulado negativo. Técnicos: 16% dos times trocam por temporada, e cerca de 12 técnicos sobem de liga por temporada.

**Lesões nas cinco ligas: simuladas.** Mesma regra da Liga Nacional (3,75% por titular por jogo), cerca de 1 lesão de titular por time por jogo. O efeito apareceu onde se esperava: mais campeões diferentes (Alemanha de 13 para 15, Áustria de 8 para 10, Brasil de 13 para 17) e menos vezes em que a melhor campanha leva o título. Nenhuma liga se desorganizou.

**Grande Liga Brasileira com três divisões.** O problema antigo (o melhor time vencia 89% dos jogos e o pior, 6%) vinha das conferências de sete times com Forças muito distantes. Com 16 times em duas conferências, faixa mais estreita e 10 jogos, ficou em 83% e 15%, igual às outras ligas. O recém-promovido caía de volta em metade das vezes (48%, 48%, 59% e 48% em quatro sementes); com os **2 importados extras no primeiro ano**, cai em 38%, 31%, 45% e 34% (Alemanha: 10% a 28%).

**Freios de dinastia** (títulos do maior vencedor em 30 temporadas, média de 4 sementes):

| Variante | México | Alemanha | Áustria | Brasil |
|---|---|---|---|---|
| Sem freio | 10,5 | 6,5 | 8,2 | 6,8 |
| **Teto suave de 1,25× (adotado)** | 8,5 | 4,2 | 8,2 | 5,2 |
| Teto suave de 1,10× | 6,0 | 5,5 | 8,0 | 5,2 |
| Prestígio mais lento, sem teto | 12,0 | 8,8 | 9,2 | 7,5 |
| Um importado a menos, sem teto | 11,2 | 9,0 | 10,5 | 7,8 |

(Tabela refeita com lesões e com a Grande Liga Brasileira de três divisões. Na liga austríaca, de oito times, nenhum freio muda muito.)

O teto suave foi o único freio que funcionou. É uma proposta: a regra aparece para o jogador como "limite de folha da liga".

### A escada de carreira entre ligas

Regras: no fim da temporada, as vagas são preenchidas de cima para baixo. O campeão de cada liga tem prioridade nas vagas do degrau de cima (convite por título). Com 85% de chance, a vaga vai para o técnico de maior reputação (58 ou mais) entre os que trabalham um ou dois degraus abaixo; senão, entra um estreante. Quem sobe começa com reputação perto de 45 na liga nova. Demissão: dois anos seguidos com menos de 34% de aproveitamento, ou, com 20% de chance, reputação abaixo de 42.

**Decisão do dono do projeto: a carreira clássica começa na D3 do Brasil.**

**Carreira de um humano** começando num time do meio da D3, 25 temporadas, 20 carreiras por linha (`python3 mundo_gridiron.py carreira 25 20`). **Tabela principal, com todas as regras finais**: lesões, faixas com sobreposição, 2 importados extras e proteção para quem sobe, defesa com efeito maior e convite por título.

| Modo | Habilidade | Brasil D1 | Degrau 3 (México, Áustria) | Degrau 4 (Alemanha) | Degrau 5 (Primavera) | Liga Nacional | Campeão |
|---|---|---|---|---|---|---|---|
| Aceita convites | +0% | 20 de 20, temporada 7 | 17, temporada 13 | 12 | 7 | 6, temporada 20 | Liga Nacional: 1 |
| Aceita convites | +3% | 20 de 20, temporada 5 | 20, temporada 6 | 16 | 16 | 13, temporada 16 | Liga Nacional: 7 |
| Aceita convites | +6% | 20 de 20, temporada 4 | 20, temporada 9 | 19 | 15 | 15, temporada 16 | Liga Nacional: 5 |
| Fica no Brasil | +0% | 17 de 20, temporada 16 | — | — | — | — | brasileiro: 4 de 20 |
| Fica no Brasil | +3% | 18 de 20, temporada 12 | — | — | — | — | brasileiro: 14 de 20, temporada 16 |
| Fica no Brasil | +6% | 18 de 20, temporada 8 | — | — | — | — | brasileiro: 13 de 20, temporada 14 |

**Convite por título (adotado).** O técnico campeão de uma liga tem prioridade nas vagas do degrau de cima, qualquer que seja a reputação. Comparação com a mesma simulação sem a regra:

| Linha | Sem a regra | Com a regra |
|---|---|---|
| Aceita convites, +0%: chega à Liga Nacional | 3 de 20 | 6 de 20 |
| Aceita convites, +3%: chega à Liga Nacional | 11 de 20, temporada 18 | 13 de 20, temporada 16 |
| Aceita convites, +3%: campeão da Liga Nacional | 4 | 7 |
| Fica no Brasil, +3%: chega à D1 | 19 de 20, temporada 7 | 18 de 20, temporada 12 |
| Fica no Brasil, +3%: campeão brasileiro | 11 de 20 | 14 de 20 |

A regra ajuda quem aceita convites. Para quem fica no mesmo clube, o acesso à D1 demorou mais nesta rodada (temporada 12 em vez de 7), embora o título brasileiro tenha saído em mais carreiras. Não achei a causa; com 20 carreiras pode ser acaso. Fica como ponto aberto.

**Escada de quatro degraus: testada e descartada.** Juntando Alemanha, Áustria e México num degrau só, a Liga Nacional chegou em 9 de 20 carreiras na temporada 20 (+3%) e em 6 de 20 (+0%): não acelera. O gargalo não é o número de degraus, é a porta de cima: a Liga Nacional tem 32 cargos e abre cerca de 2 vagas por temporada. **A escada fica com as seis ligas.**

### Opções testadas para a escada brasileira (fica no Brasil, +3%, 20 carreiras)

| Opção | Chega à D1 | Campeão brasileiro | Resultado |
|---|---|---|---|
| Faixas 48–56 / 41–49 / 33–42, 2 acessos (primeira versão) | 18 de 20, temporada 15 | 5 | lento |
| 3 acessos da D3 para a D2 | 15 de 20, temporada 15 | 4 | não ajuda |
| Prêmio de acesso de 100% da receita (era 25%) | 16 de 20, temporada 11 | 8 | ajuda um pouco |
| **Faixas com sobreposição 48–56 / 44–52 / 38–46 (adotado)** | **16 de 20, temporada 8** | **9** | melhor opção |
| As três juntas | 15 de 20, temporada 11 | 8 | não soma |
| **Faixas com sobreposição + 2 importados extras para quem sobe (adotado)** | **19 de 20, temporada 7** | **11** | melhor resultado |
| Técnico leva mais reputação ao subir de liga (aceitando convites) | — | — | não acelera: Liga Nacional em 8 de 20, temporada 16 |
| Convite de até 3 degraus acima (aceitando convites) | — | — | não acelera: Liga Nacional em 10 de 20, temporada 17 |

Leitura:

- Como no Modo Clássico do futebol, **o que travava era o degrau de Força entre divisões**. Com as faixas se sobrepondo e o reforço de acesso, levar um time da D3 à D1 cai de cerca de 15 para 8 a 12 temporadas.
- Aceitando convites, a D1 chega em 5 temporadas e a Liga Nacional, por volta da 16ª, para cerca de dois terços das boas carreiras (13 a 15 de 20). É o fim de uma escada de seis ligas; chegar lá é o prêmio de uma carreira longa.
- A habilidade pesa mais para ganhar do que para subir, e o humano não vira dinastia na Liga Nacional.
- Com 20 carreiras por linha, diferenças de 2 ou 3 carreiras são ruído.

**Pontos abertos para a segunda conferência:**

1. A Liga Nacional chega por volta da temporada 16. Foram testados e não aceleram: convite de três degraus, reputação levada entre ligas e escada de quatro degraus. Aceito como desenho do jogo.
2. Recém-promovido no Brasil ainda cai em cerca de um terço das vezes.
3. Com o convite por título, quem fica no mesmo clube levou mais tempo para chegar à D1 (temporada 12 contra 7). Repetir com mais carreiras para separar efeito de acaso.
4. As tabelas de carreira desta seção usaram o limite sobre a soma de reputação e habilidade; a regra final limita só a reputação. O teste do humano na Liga Nacional já foi refeito; repetir as carreiras.
