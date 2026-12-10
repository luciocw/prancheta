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

- 2 conferências (Atlântica e Nacional), 4 divisões de 4 em cada.
- 17 jogos: 6 na divisão, 4 contra outra divisão da conferência, 4 contra uma divisão da outra conferência, 3 por posição do ano anterior.
- Playoffs com 7 times por conferência (4 campeões de divisão + 3 melhores campanhas). O 1º folga na primeira rodada.
- Final: **Grande Bowl**, campo neutro.
- Sem acesso nem rebaixamento. Tem **teto salarial** e **draft**.

### Liga da Primavera (EUA) — 8 times

- Tabela única, 10 jogos.
- 4 melhores vão às semifinais. Final: **Bowl da Primavera**.
- Teto salarial baixo e igual para todos. Sem draft: a liga recebe os jogadores dispensados da Liga Nacional.
- Evento opcional na 2ª temporada: expansão para 10 times (Oklahoma City Twisters e Salt Lake Canyon).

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

**Elenco**: 30 a 45 jogadores. Inicial com 40: QB 2, RB 3, WR 5, TE 2, OL 7, DL 7, LB 5, DB 7, K 1, P 1.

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

Multiplicadores: mando ×1,04, moral e condição como no futebol. O plano defensivo dá ×1,08 no setor priorizado e ×0,94 no outro. Blitz: DEF_PASSE ×1,10, mas dobra a chance de jogada longa sofrida.

### 5.2 Simulação por campanha

Cada time tem cerca de 11 campanhas por jogo. Uma campanha é uma sequência de **séries** (conjuntos de descidas) a partir de uma posição no campo.

```
Para cada série:
  jogada   = passe ou corrida, sorteada pelo plano de ataque
  vantagem = unidade ofensiva / (unidade ofensiva + unidade defensiva)
  P(primeira descida) = limitar(0,68 × vantagem / 0,5, 0,40, 0,88)
  P(turnover)         = 0,035 (passe 0,045, corrida 0,020), ajustada pela vantagem
  P(jogada longa)     = 0,06 (avança 25 a 60 jardas)
  avanço normal       = 10 a 18 jardas se converteu; 0 a 9 se não

Se a série falhou (4ª descida):
  dentro da jarda 35 do adversário → tenta field goal
        P(acerto) pela distância e pela Força do K (97% de perto, 55% de 55 jardas)
  entre o meio-campo e a jarda 35 → arrisca conforme o plano de 4ª descida
  senão → punt; a Força do P define a posição do adversário
Chegou à end zone → touchdown; ponto extra 94%, ou tentativa de 2 pontos (48%) quando a IA julgar necessário
Recuo até a própria end zone → safety (raro)
```

Cada série consome de 1:50 a 2:50 de relógio, conforme o ritmo. Quatro quartos de 15 minutos. Empate vai para prorrogação com posses alternadas até haver vencedor.

Pontuadores: o TD é atribuído por sorteio ponderado (passe: QB lança, WR/TE recebe; corrida: RB). As estatísticas individuais são só estas: jardas e TDs de passe, corrida e recepção, sacks, interceptações, field goals.

### 5.3 Metas de calibragem (10.000 jogos entre times equivalentes)

| Métrica | Meta |
|---|---|
| Pontos por time | 20 a 24 |
| Touchdowns por time | 2,3 a 2,9 |
| Field goals por time | 1,3 a 1,9 |
| Turnovers por time | 1,1 a 1,6 |
| Vitória do mandante | 54% a 58% |
| Time com +8 de Força média | vence 68% a 75% |
| Placares mais comuns | diferenças de 3 e 7 pontos |

### 5.4 Rodada ao vivo

Mesma tela do futebol, com o relógio em quartos ("Q2 08:41"). O feed mostra só os lances que mudam o placar ou a posse: touchdown, field goal, turnover, safety, 4ª descida convertida ou falha. O jogo do técnico ganha uma faixa de campo com a posição da bola e a descida.

## 6. O que muda na gestão

- **Teto salarial** (Liga Nacional e da Primavera): a folha não pode passar do teto. O jogo bloqueia a contratação e mostra quanto falta.
- **Draft** (só Liga Nacional): 4 rodadas, ordem inversa da classificação. Calouros de 21–23 anos com Força visível em faixa ("70–78"), revelada depois da primeira temporada.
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
