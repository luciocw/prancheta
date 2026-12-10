# 04 · Futebol americano (Prancheta Gridiron)

Segundo modo do jogo, construído sobre o mesmo motor de ligas, finanças, mercado e carreira do futebol. Só mudam: o jogador, a escalação, o motor de partida e as regras de cada liga.

Times em `data/futebol-americano-times.csv` (140 times). Valores numéricos são iniciais e devem ser calibrados por simulação.

## 1. A ideia central: a escada de seis ligas

No futebol, a jornada é subir de divisão. No gridiron, é **subir de liga**. A carreira clássica começa num time da segunda divisão brasileira e o sonho é chegar à liga principal dos EUA.

| Degrau | Liga no jogo | Inspiração real | Prestígio |
|---|---|---|---|
| 1 | Superliga Brasil D2 | Superliga D2 | 1 |
| 2 | Superliga Brasil D1 | Superliga D1 | 2 |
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

**Regra fixa do projeto: esta liga reproduz o formato atual da NFL, sem simplificação.** Só os nomes mudam (times, conferências e final são fictícios). Se a NFL alterar o formato, o jogo acompanha.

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
- Evento opcional na 2ª temporada: expansão para 10 times (Oklahoma City Twisters e Salt Lake Canyon), como a liga real planeja para 2028.

### Liga Mexicana — 10 times

- Tabela única, 9 jogos (todos contra todos, turno único).
- 4 melhores vão às semifinais. Final: **Tazón Nacional**.

### Liga Alemã — 14 times + segunda divisão com 16

- Conferências Norte e Sul, 7 times cada. 12 jogos (turno e returno na conferência).
- 4 melhores de cada conferência nas quartas, cruzando: 1º Norte × 4º Sul, 2º Norte × 3º Sul e o inverso. Final: **Bowl Alemão**.
- O último de cada conferência cai. Na Liga Alemã 2 (Norte e Sul com 8 times, 14 jogos), o campeão de cada conferência sobe.

### Liga Austríaca — 8 times + segunda divisão com 8

- Tabela única, 10 jogos (turno único contra os 7, mais 3 jogos de returno contra rivais regionais).
- 4 melhores nas semifinais. Final: **Bowl Austríaco**.
- O último cai; o campeão da Liga Austríaca 2 (7 jogos + final) sobe.
- Inclui times de Praga, Székesfehérvár, Budapeste e Bratislava, como na liga real.

### Superliga Brasil — D1 com 28 times, D2 com 16

- D1: conferências Sul, Sudeste, Nordeste e Centro-Norte, 7 times cada. 6 jogos (turno único na conferência).
- 4 melhores de cada conferência: Wild Card (1º × 4º, 2º × 3º), final de conferência (**Bowl do Sul**, **do Sudeste**, **do Nordeste**, **do Centro-Norte**), semifinais nacionais e **Bowl Nacional**.
- O último de cada conferência cai. Na D2 (4 conferências de 4, turno e returno, 6 jogos), o campeão de cada conferência sobe.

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

Faixa de Força média dos titulares: Liga Nacional 78–90, Primavera 68–76, Alemã 58–68, Mexicana e Austríaca 52–62, Brasil D1 44–56, segundas divisões 36–46.

## 4. Escalação e plano de jogo

A tela de escalação mostra os 24 titulares por grupo. **Melhor escalação** resolve em um toque. O que o técnico decide de verdade é o plano de jogo:

| Decisão | Opções |
|---|---|
| Ataque | Terrestre (35% passe) · Equilibrado (52%) · Aéreo (68%) |
| Ritmo | Gastar relógio · Normal · Acelerado |
| 4ª descida | Conservador · Normal · Agressivo |
| Defesa | Fechar a corrida · Equilibrada · Fechar o passe · Blitz |

Ajustes permitidos antes do jogo e no intervalo. Trocar um titular lesionado é automático, com aviso.

## 5. Motor de partida

### 5.1 Unidades

```
PASSE      = 0,45 QB + 0,30 média WR + 0,05 TE + 0,20 média OL
CORRIDA    = 0,45 RB + 0,45 média OL + 0,10 TE
DEF_PASSE  = 0,55 média DB + 0,30 média DL + 0,15 média LB
DEF_CORR   = 0,50 média DL + 0,40 média LB + 0,10 média DB
```

Multiplicadores: mando ×1,02, moral e condição como no futebol. O plano defensivo dá ×1,08 no setor priorizado e ×0,94 no outro. Blitz: DEF_PASSE ×1,10, mas dobra a chance de jogada longa sofrida.

### 5.2 Simulação por campanha

Cada time tem cerca de 11 campanhas por jogo. Uma campanha é uma sequência de **séries** (conjuntos de descidas) a partir de uma posição no campo. O kickoff põe a bola na jarda 25.

```
Para cada série:
  jogada = passe ou corrida, sorteada pelo plano de ataque
  v      = ofensiva^1,2 / (ofensiva^1,2 + defensiva^1,2)        (0,5 = equilíbrio)

  P(turnover)     = (passe 0,060 | corrida 0,030) × (1,5 − v)
  P(jogada longa) = 0,09 × (0,5 + v)          → avança 25 a 60 jardas
  P(primeira descida) = limitar(0,72 × v / 0,5, 0,40, 0,90)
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

Cada série consome de 42 a 82 segundos de relógio no ritmo normal. Quatro quartos de 15 minutos. A prorrogação segue a regra de cada liga: na Liga Nacional, a da NFL (ver seção 2); nas demais, posses alternadas até haver vencedor.

Pontuadores: o TD é atribuído por sorteio ponderado (passe: QB lança, WR/TE recebe; corrida: RB). As estatísticas individuais são só estas: jardas e TDs de passe, corrida e recepção, sacks, interceptações, field goals.

### 5.3 Calibragem

**Primeira simulação feita em 09/12/2026** com o protótipo `tools/calibragem/gridiron.py` (10.000 jogos por cenário, semente 1998). Os valores das seções 5.1 e 5.2 já são os calibrados.

| Métrica | Meta | Resultado |
|---|---|---|
| Pontos por time | 20 a 24 | 22,9 |
| Touchdowns por time | 2,3 a 2,9 | 2,53 |
| Field goals por time | 1,3 a 1,9 | 1,77 |
| Turnovers por time | 1,1 a 1,6 | 1,40 |
| Punts por time | 3,5 a 5 | 4,74 |
| Campanhas por time | 10,5 a 12 | 11,3 |
| Vitória do mandante | 54% a 58% | 54,6% |
| Time com +8 de Força média vence (campo neutro) | 68% a 75% | 71,2% |
| Time com +4 de Força média vence (campo neutro) | — | 60,6% |
| Jogos empatados no tempo normal | 3% a 6% | 3,5% |
| Placares mais comuns | diferenças de 3 e 7 | 3 (7,4%) e 7 (7,4%) |

O que mudou em relação à primeira versão do plano: a vantagem entre unidades passou a usar expoente 1,2 (um expoente alto se acumula série após série e deixava o favorito quase imbatível), mando de 1,04 para 1,02, turnovers por série quase dobrados, jogada longa de 6% para 9% e séries mais curtas no relógio.

**Pontos abertos para a segunda conferência (na implementação em TypeScript):**

1. Reproduzir as métricas com o motor real: unidades diferentes para passe e corrida, plano de jogo, blitz, ritmo e lesões. O protótipo usa uma Força única por time e sempre o plano equilibrado.
2. Conferir que cada opção de plano de jogo tem custo e benefício, sem uma opção dominante.
3. Aplicar o multiplicador da reputação do técnico (seção 8) sobre as unidades.
3b. Implementar e medir a prorrogação da Liga Nacional (taxa de empates finais esperada: abaixo de 1% dos jogos).
4. Simular uma temporada completa da Liga Nacional e conferir a distribuição de campanhas (melhor time perto de 13–4, pior perto de 4–13).
5. Teto salarial, draft, playoffs e as outras ligas foram simulados depois: ver seção 8.

### 5.4 Rodada ao vivo

Mesma tela do futebol, com o relógio em quartos ("Q2 08:41"). O feed mostra só os lances que mudam o placar ou a posse: touchdown, field goal, turnover, safety, 4ª descida convertida ou falha. O jogo do técnico ganha uma faixa de campo com a posição da bola e a descida.

## 6. O que muda na gestão

- **Teto salarial** (Liga Nacional e da Primavera): a folha não pode passar do teto. O jogo bloqueia a contratação e mostra quanto falta. O teto é a folha média da liga no início do save.
- **Salário por temporada** (em milhões): `peso da posição × 1,11^(Força − 75)`, com mínimo de 0,8. Pesos: QB 3,0 · WR 1,2 · DL 1,2 · OL 1,1 · DB 1,0 · LB 0,9 · RB 0,7 · TE 0,7 · K 0,3 · P 0,25. A partir dos 30 anos o pedido cai 20%, e dos 32, 45%.
- **Contratos**: calouro assina por 4 anos a 45% do valor de mercado; veterano, por 2 a 4 anos pelo valor de mercado. O salário fica fixo até o fim do contrato.
- **Draft** (só Liga Nacional): 7 rodadas, na ordem descrita na seção 2. Calouros de 21–23 anos com Força visível em faixa ("70–78"), revelada depois da primeira temporada. Força média do calouro: 79 na 1ª rodada, caindo 2,6 por rodada (desvio de 4,5).
- **Evolução**: até 24 anos, 0 a +4 por temporada; 25–28, −1 a +2; 29–31, −3 a +1; 32 ou mais, −5 a −1. QB, K e P envelhecem 3 anos mais devagar. Aposentadoria: 35% de chance por ano a partir dos 33.
- **Peneira** (demais ligas): 5 calouros locais por temporada, como os juvenis do futebol.
- **Lesões**: mais frequentes que no futebol (0,9 por time por jogo, a maioria de 1–2 semanas).
- **Calendário**: um jogo por semana, uma semana de folga por time nas ligas com 12 jogos ou mais.
- **Finanças**: mesmo módulo. Nas ligas de fora dos EUA os orçamentos são pequenos, o público é de 500 a 8.000 pessoas e o patrocínio pesa mais que a bilheteria.
- **Entressafra**: aposentadorias → evolução → renovações → draft ou peneira → mercado livre → convites para o técnico.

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
- As unidades do time rendem **+6% a cada 15 pontos de reputação acima de 50**, e −6% a cada 15 abaixo, com limite de ±12%.
- A reputação muda a cada temporada: volta 25% em direção a 50, soma 1,2 ponto por vitória acima de 8,5 (na Liga Nacional; nas outras ligas, proporcional ao aproveitamento) e tem um acaso de ±5.
- Duas temporadas seguidas com menos de 6 vitórias demitem o técnico da IA. O substituto chega com reputação em torno de 45.
- Vale para as seis ligas. A reputação é medida dentro da liga: ao subir de liga por convite, o técnico recomeça perto de 50 nela.
- Não cria tela nova: aparece como uma barra na tela Carreira.

O futebol usa a mesma ideia, com uma escala mundial de reputação em vez de uma por liga (doc 02, seção 7).

### Liga Nacional: resultado da simulação

**Simulada em 10/12/2026** com `tools/calibragem/economia_gridiron.py`: 32 times, elencos de 53, tabela pela fórmula oficial (272 jogos), playoffs com 14 times, draft ordenado pela fase de eliminação, 30 temporadas, duas sementes.

| Métrica | Referência (NFL) | Resultado |
|---|---|---|
| Melhor campanha da temporada | cerca de 13,5 vitórias | 13,9 |
| Pior campanha | cerca de 3,5 vitórias | 3,7 |
| Desvio-padrão das vitórias | cerca de 3,0 | 2,5 |
| Correlação das vitórias de um ano para o outro | 0,3 a 0,4 | 0,34 (0,42 na outra semente) |
| Os 5 piores times no ano seguinte | melhoram | +2,6 vitórias |
| Campeões diferentes em 30 temporadas | muitos, com algumas dinastias | 17, o maior com 4 títulos |
| Bicampeonatos seguidos | raros | 3 em 30 |
| Cabeça de chave 1 campeão | 30% a 45% | 40% |
| Campeão vindo de wild card | 10% a 20% | 17% |
| Força média dos titulares em 30 temporadas | estável | 83,3 → 84,0 |
| Times acima do teto | nenhum | nenhum |
| Folha média | perto do teto | 86% do teto |

Por temporada: 224 calouros, cerca de 200 renovações (cada time segura seus titulares enquanto couber no teto, com 85% de chance por jogador), 80 contratações no mercado livre, 64 aposentadorias e 1,5 troca de técnico. Força média do calouro por rodada: 78, 76, 73, 71, 68, 65, 63.

As colunas de referência da NFL vêm de memória e servem como ordem de grandeza; conferir com dados reais na segunda conferência.

### As outras cinco ligas: formato e equilíbrio

**Simuladas em 10/12/2026** com `tools/calibragem/ligas_gridiron.py`, 30 temporadas cada. Aqui cada time é uma Força única que acompanha o orçamento do clube, mais a reputação do técnico; não há elenco individual nem finanças.

| Liga | Jogos | Campeões diferentes | Maior vencedor | Melhor campanha é campeã | Recém-promovido cai no ano seguinte |
|---|---|---|---|---|---|
| Primavera (8 times, teto) | 10 | 7 | 7 títulos | 40% | — |
| México (10 times) | 9 | 4 | 16 títulos | 53% | — |
| Alemanha (14 + 16) | 12 | 7 | 10 títulos | 50% | 22% |
| Áustria (8 + 8) | 10 | 6 | 15 títulos | 50% | 38% |
| Brasil (28 + 16) | 6 | 13 | 8 títulos | 23% | 35% |

Os formatos fecham: todo time joga o número certo de partidas, os playoffs e o acesso e rebaixamento funcionam.

O que os números dizem:

- **Sem teto salarial, as ligas pequenas viram dinastia.** No México e na Áustria, um clube leva metade dos títulos em 30 anos. Isso existe na vida real (a liga austríaca tem um campeão histórico dominante), mas no México é exagero.
- **No Brasil, com só 6 jogos, o melhor time termina invicto quase sempre** e o pior quase sem vitórias. A fase regular decide pouco; o mata-mata é que distribui os títulos.
- A Liga da Primavera, com teto igual para todos, é a mais equilibrada.

**Pontos abertos para a segunda conferência:**

1. Decidir se México e Áustria precisam de um freio para dinastias (teto de importados mais apertado, ou orçamento que reage menos aos títulos).
2. Avaliar a Superliga Brasil com 8 jogos na fase regular em vez de 6, se a liga real permitir.
3. Simular as cinco ligas com elenco individual, importados, peneira e finanças, como foi feito na Liga Nacional.
4. Na Liga Nacional: lesões de titulares (devem levar o desvio das vitórias de 2,5 para perto de 3,0) e a prorrogação exata da NFL, que o protótipo resume.
5. Testar um técnico humano na Liga Nacional: com reputação alta ele rende +12%, e é preciso conferir se isso não vira domínio permanente.
6. Finanças dos clubes de gridiron (bilheteria, patrocínio) ainda não foram simuladas.
