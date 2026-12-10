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

| Decisão | Opções | Efeito no motor |
|---|---|---|
| Ataque | Terrestre · Equilibrado · Aéreo | 35%, 52% ou 68% das séries são de passe |
| Ritmo | Gastar relógio · Normal · Acelerado | cada série gasta ×1,25, ×1,00 ou ×0,80 do tempo |
| 4ª descida | Conservador · Normal · Agressivo | arrisca em 10%, 30% ou 60% das vezes entre o meio-campo e a jarda 37 |
| Defesa | Fechar a corrida · Equilibrada · Fechar o passe · Blitz | ×1,08 no setor priorizado e ×0,92 no outro; blitz: passe ×1,12, corrida ×0,97 e 35% mais jogadas longas sofridas no passe |

Ajustes permitidos antes do jogo e no intervalo. Trocar um titular lesionado é automático, com aviso.

### Equilíbrio das opções

**Simulado em 10/12/2026** com `tools/calibragem/planos_gridiron.py` (100.000 jogos por célula, campo neutro, chance de vitória de quem usa a opção).

| Ataque | Elenco equilibrado | Elenco forte no passe | Elenco forte na corrida |
|---|---|---|---|
| Terrestre | 49,4% | 46,5% | **51,7%** |
| Equilibrado | 50,0% | 49,6% | 49,4% |
| Aéreo | 50,5% | **52,7%** | 47,4% |

| Defesa | Contra ataque equilibrado | Contra terrestre | Contra aéreo |
|---|---|---|---|
| Equilibrada | 49,9% | 50,3% | 49,1% |
| Fechar a corrida | 49,4% | **52,7%** | 46,2% |
| Fechar o passe | 50,0% | 47,8% | **52,0%** |
| Blitz | 50,2% | 49,6% | 50,5% |

- **4ª descida**: conservador 49,0%, normal 50,0%, agressivo 51,0%.
- **Ritmo**: quase neutro entre times iguais. O time 4 pontos mais forte vence 59,5% gastando relógio e 60,9% acelerando; o mais fraco, 39,1% e 38,2%. Ou seja, o favorito quer mais posses e o azarão, menos.

Nenhuma opção domina: cada uma rende quando combina com o elenco ou com o que o adversário faz. Para chegar aqui, o passe ganhou mais jogadas longas (12,5% contra 5% da corrida; antes eram 9% iguais, e o jogo terrestre vencia sempre) e a blitz ficou menos arriscada.

Pontos abertos: a 4ª descida agressiva ainda é um pouco melhor em qualquer situação, e o ritmo pesa pouco. Avaliar se valem ajuste ou se o ritmo sai da lista de decisões.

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

  P(turnover)     = (passe 0,060 | corrida 0,030) × (1,5 − v)
  P(jogada longa) = (passe 0,125 | corrida 0,05) × (0,5 + v)   → avança 25 a 60 jardas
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
| Punts por time | 3,5 a 5 | 4,75 |
| Campanhas por time | 10,5 a 12 | 11,3 |
| Vitória do mandante | 54% a 58% | 54,6% |
| Time com +8 de Força média vence (campo neutro) | 68% a 75% | 71,2% |
| Time com +4 de Força média vence (campo neutro) | — | 60,6% |
| Jogos empatados no tempo normal | 3% a 6% | 3,5% |
| Placares mais comuns | diferenças de 3 e 7 | 3 (7,4%) e 7 (7,4%) |

O que mudou em relação à primeira versão do plano: a vantagem entre unidades passou a usar expoente 1,2 (um expoente alto se acumula série após série e deixava o favorito quase imbatível), mando de 1,04 para 1,02, turnovers por série quase dobrados, jogada longa de 6% para 9% em média (12,5% no passe e 5% na corrida) e séries mais curtas no relógio.

**Pontos abertos para a segunda conferência (na implementação em TypeScript):**

1. Reproduzir as métricas com o motor real: unidades diferentes para passe e corrida, plano de jogo, blitz, ritmo e lesões. O protótipo usa uma Força única por time e sempre o plano equilibrado.
2. O equilíbrio do plano de jogo foi simulado depois: ver seção 4.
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

**Simulada em 10/12/2026** com `tools/calibragem/economia_gridiron.py`: 32 times, elencos de 53, tabela pela fórmula oficial (272 jogos), prorrogação da NFL, lesões, playoffs com 14 times, draft ordenado pela fase de eliminação, 30 temporadas, duas sementes.

| Métrica | Referência (NFL, de memória) | Resultado |
|---|---|---|
| Melhor campanha da temporada | cerca de 13,5 vitórias | 13,4 (13,9 na outra semente) |
| Pior campanha | cerca de 3,5 vitórias | 3,2 (2,9) |
| Desvio-padrão das vitórias | cerca de 3,0 | 2,50 (2,69) |
| Correlação das vitórias de um ano para o outro | 0,3 a 0,4 | 0,36 nas duas |
| Os 5 piores times no ano seguinte | melhoram | +2,5 vitórias |
| Campeões diferentes em 30 temporadas | muitos, com algumas dinastias | 17, o maior com 4 títulos |
| Cabeça de chave 1 campeão | 30% a 45% | 40% (37%) |
| Campeão vindo de wild card | 10% a 30% | 23% (33%) |
| Jogos empatados por temporada | 0 a 2 | 1,9 (1,4) |
| Lesões de titulares por time por jogo | cerca de 0,9 | 0,91 |
| Força média dos titulares em 30 temporadas | estável | 83,2 → 84,2 |
| Times acima do teto | nenhum | nenhum |

Lesões: cada titular tem 3,75% de chance por jogo; 70% ficam fora 1 a 2 jogos, 20% de 3 a 6 e 10% o resto da temporada. Prorrogação: 4% dos jogos vão a ela e 0,6% terminam empatados.

**Técnico humano na Liga Nacional** (num time mediano, sem ser demitido, 30 temporadas, 8 carreiras por linha):

| Habilidade | Vitórias por temporada | Vai aos playoffs | Títulos em 30 temporadas |
|---|---|---|---|
| +0% | 8,3 | 41% | 0,8 |
| +3% | 10,6 | 75% | 3,6 (máximo 8) |
| +6% | 11,9 | 89% | 7,0 (máximo 12) |

Com +6%, o humano vira dinastia: um título a cada quatro anos. Como o teto e o draft igualam os elencos, qualquer vantagem do técnico pesa muito nesta liga. Ponto aberto: limitar a soma de habilidade e reputação a +10% na Liga Nacional, ou aceitar que chegar lá e dominar é o prêmio do fim da escada.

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
| Primavera | 10 | 8 | 7 títulos | 40% | 77% e 23% | 72 → 72 | — |
| México | 9 | 7 | 10 títulos | 27% | 82% e 16% | 58 → 58 | 1,6 |
| Alemanha | 12 | 13 | 6 títulos | 27% | 80% e 19% | 64 → 63 (2ª: 53 → 55) | 2,3 |
| Áustria | 10 | 8 | 10 títulos | 27% | 78% e 19% | 57 → 57 (2ª: 47 → 48) | 2,2 |
| Brasil | 6 | 13 | 5 títulos | 7% | 89% e 6% | 51 → 49 (2ª: 42 → 44) | 1,8 |

Finanças: folha média de 65% da receita e nenhum dos 108 times com saldo acumulado negativo. Técnicos: 18% dos times trocam por temporada, e 8,5 técnicos sobem de liga por temporada. Recém-promovido cai de volta no ano seguinte em 52% (Alemanha), 21% (Áustria) e 76% (Brasil).

**Freios de dinastia** (títulos do maior vencedor em 30 temporadas, média de 4 sementes):

| Variante | México | Alemanha | Áustria | Brasil |
|---|---|---|---|---|
| Sem freio | 11,5 | 8,5 | 11,8 | 8,0 |
| **Teto suave de 1,25× (adotado)** | 7,2 | 5,8 | 8,5 | 4,8 |
| Teto suave de 1,10× | 7,2 | 5,2 | 7,2 | 3,8 |
| Prestígio mais lento, sem teto | 12,5 | 8,8 | 15,0 | 7,0 |
| Um importado a menos, sem teto | 9,8 | 7,8 | 11,5 | 6,5 |

O teto suave foi o único freio que funcionou. É uma proposta: a regra aparece para o jogador como "limite de folha da liga".

**Superliga Brasil com 8 jogos**: não muda o quadro. Com 6 ou 8 jogos, e com a faixa de Força da D1 em 44–56 ou 46–54, o melhor time vence de 89% a 94% dos jogos e o pior, de 6% a 10%. A causa é a distância entre os times dentro de cada conferência de sete, não o número de jogos. O mata-mata continua decidindo: a melhor campanha só é campeã em cerca de 10% das temporadas.

### A escada de carreira entre ligas

Regras: no fim da temporada, as vagas são preenchidas de cima para baixo. Com 85% de chance, a vaga vai para o técnico de maior reputação (58 ou mais) entre os que trabalham um ou dois degraus abaixo; senão, entra um estreante. Quem sobe começa com reputação perto de 45 na liga nova. Demissão: dois anos seguidos com menos de 34% de aproveitamento, ou, com 20% de chance, reputação abaixo de 42.

**Carreira de um humano** começando num time do meio da Superliga Brasil D2, 25 temporadas, 20 carreiras por linha (`python3 mundo_gridiron.py carreira 25 20`):

| Modo | Habilidade | Chega ao degrau 3 (México, Áustria) | Degrau 4 (Alemanha) | Degrau 5 (Primavera) | Liga Nacional | Campeão da Liga Nacional |
|---|---|---|---|---|---|---|
| Aceita convites | +0% | 16 de 20, temporada 12 | 10 | 6 | 4, temporada 16 | 0 |
| Aceita convites | +3% | 19 de 20, temporada 10 | 17 | 14 | 9, temporada 18 | 2 |
| Aceita convites | +6% | 17 de 20, temporada 9 | 16 | 14 | 8, temporada 14 | 8, temporada 22 |
| Fica no Brasil | +0% | — | — | — | — | campeão brasileiro em 4 de 20 |
| Fica no Brasil | +3% | — | — | — | — | campeão brasileiro em 14 de 20 |
| Fica no Brasil | +6% | — | — | — | — | campeão brasileiro em 18 de 20, temporada 14 |

Leitura:

- A escada funciona, mas é **lenta e depende de sorte**: menos da metade das boas carreiras chega à Liga Nacional em 25 temporadas, e a mediana é a temporada 14 a 18.
- A habilidade pesa pouco para subir (o técnico sem vantagem chega ao degrau 3 em 16 de 20 carreiras) e muito para ganhar (8 títulos da Liga Nacional com +6%, nenhum com +0%).
- Todas as carreiras sobem à D1 brasileira em 2 a 4 temporadas, porque 4 dos 16 times da D2 sobem todo ano.
- Demissões por carreira: 2 a 3. O time recém-promovido costuma cair, e isso derruba o técnico.

**Pontos abertos para a segunda conferência:**

1. **A escada é longa demais para o celular?** Seis degraus em 15 a 20 temporadas. Opções: pular degraus com mais facilidade (convite de até três degraus acima) ou reduzir a escada a quatro (Brasil, Europa/México, Primavera, Liga Nacional).
2. Ligar mais a subida ao mérito: hoje o convite depende da reputação dentro da liga, e ela volta a 45 a cada mudança.
3. Proteger o técnico no ano seguinte ao acesso, para a demissão não punir quem subiu.
4. As cinco ligas menores não têm lesões no protótipo; a Liga Nacional tem.
5. Limite de habilidade mais reputação na Liga Nacional (ver acima).
6. Bilheteria e patrocínio do gridiron estão resumidos numa receita única por prestígio; falta o detalhe semanal que o futebol tem.
