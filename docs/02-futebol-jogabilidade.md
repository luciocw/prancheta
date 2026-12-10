# 02 · Futebol: jogabilidade e mecânicas

Os números deste documento são **valores iniciais**. Cada bloco traz uma meta de calibragem; o motor deve ser ajustado por simulação em massa até bater a meta (ver `07-arquitetura.md`, seção de testes).

## 1. Ciclo do jogo

```
Novo jogo → sorteio do time → [ SEMANA ] → fim de temporada → nova temporada
                                  │
   Escritório → Escalação → Rodada ao vivo → Resultados e tabela → Caixa da semana
```

Uma **semana** tem um jogo de liga e, em algumas semanas, um jogo de copa no meio. Cada jogo segue os mesmos passos.

### Novo jogo

1. Escolher o modo (Futebol) e o país.
2. Informar o nome do técnico. Até 4 técnicos humanos no mesmo aparelho.
3. Forma de começar:
   - **Clássico** (padrão): o jogo sorteia um time da última divisão do país.
   - **Escolha livre**: o jogador escolhe qualquer time. Fica marcado no save como "carreira livre".
4. Duração da temporada: **completa** (turno e returno) ou **curta** (turno único).

## 2. Jogador

| Campo | Descrição |
|---|---|
| Nome, nacionalidade, idade | Gerados (ver `09-nomes-e-dados.md`) |
| Posição | **G** goleiro, **D** defensor, **M** meio-campista, **A** atacante |
| Força | 1 a 99. É o único atributo técnico |
| Condição | 0 a 100%. Cai ao jogar, recupera ao descansar |
| Moral | Baixa, normal, alta |
| Disciplina | Calmo, normal, esquentado. Afeta a chance de cartão |
| Salário e contrato | Valor por semana e temporadas restantes |
| Situação | Disponível, lesionado (N semanas), suspenso (N jogos), à venda |
| Estrela | Marca visual para os 3 melhores do elenco; atraem público |

Faixas de Força média do elenco titular por divisão (Brasil): A 68–82, B 58–68, C 50–59, D 42–51. A ordem dos times em `data/futebol-times.csv` define quem é mais forte dentro da divisão.

Elenco: mínimo 16, máximo 30. Elenco inicial gerado com 22 jogadores (3 G, 7 D, 7 M, 5 A).

### Evolução (no fim da temporada)

- Até 23 anos: +1 a +4 de Força, com bônus se jogou mais da metade das partidas.
- 24 a 29: −1 a +2.
- 30 a 33: −3 a 0.
- 34 ou mais: −5 a −1, e 25% de chance de se aposentar por ano (100% aos 40).
- Todo clube recebe 2 juvenis de 17–19 anos por temporada, com Força entre 60% e 85% da média do elenco.

## 3. Escalação e tática

- 11 titulares e até 9 reservas no banco.
- Formações: 4-4-2, 4-3-3, 4-5-1, 3-5-2, 3-4-3, 5-3-2, 5-4-1, 4-2-4.
- Postura: **retranca**, **equilibrada**, **ofensiva**.
- Botão **Melhor escalação**: monta o time mais forte disponível na formação escolhida. Um toque resolve.
- Jogador fora de posição rende 70% da Força. Jogador de linha no gol rende 30%. Goleiro na linha rende 40%.
- Até 5 substituições por jogo, feitas no intervalo ou em qualquer pausa pedida pelo técnico.

## 4. Motor de partida

A partida é simulada minuto a minuto (90 minutos mais acréscimos de 1–3 e 2–6). Todos os jogos da rodada avançam no mesmo relógio.

### 4.1 Força dos setores

Para cada time, com `f` = Força do jogador × fator de condição × fator de posição:

```
GOL = f do goleiro
DEF = média dos D × curva(n_defensores)
MEI = média dos M × curva(n_meias)
ATA = média dos A × curva(n_atacantes)
```

`curva(n)` dá retorno decrescente para evitar formações absurdas (o 5-0-5 quebrava o jogo original):

| Jogadores no setor | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| Multiplicador | 0,00 | 0,60 | 0,80 | 0,92 | 1,00 | 1,05 | 1,08 |

Fator de condição: `0,6 + 0,4 × condição`. Multiplicadores do time inteiro: mando de campo ×1,055; moral alta ×1,03, baixa ×0,97.

Postura:

| Postura | DEF | ATA | Ritmo do jogo |
|---|---|---|---|
| Retranca | ×1,10 | ×0,88 | ×0,86 |
| Equilibrada | ×1,00 | ×1,00 | ×1,00 |
| Ofensiva | ×0,90 | ×1,10 | ×1,08 |

O ritmo multiplica as chances **dos dois times** (os fatores das duas posturas se multiplicam). É isso que faz a retranca servir ao time mais fraco: menos jogo, mais empate.

### 4.2 A cada minuto

```
posse_A  = MEI_A^2,8 / (MEI_A^2,8 + MEI_B^2,8)
P(chance de A) = 0,135 × ritmo × posse_A          (idem para B)

Se houve chance:
  2,5% das vezes é pênalti: P(gol) = 0,76
  senão:
    barreira = 0,65 × DEF_B + 0,35 × GOL_B
    duelo    = ATA_A² / (ATA_A² + barreira²)
    P(gol)   = limitar(0,236 × duelo / 0,5, 0,04, 0,45)
```

Quem marca: sorteio ponderado entre os jogadores em campo (peso A=6, M=3, D=1, multiplicado pela Força).

### 4.3 Outros eventos

- **Cartão amarelo**: 0,022 por minuto por time, com peso pela Disciplina. Segundo amarelo do mesmo jogador vira vermelho.
- **Vermelho direto**: 0,0006 por minuto por time. Time com um a menos perde um jogador do setor mais povoado e a curva recalcula.
- **Lesão**: 0,0010 por minuto por time, mais chance com condição abaixo de 60%. Fora de 1 a 8 semanas.
- **Suspensão**: vermelho dá 1 jogo; a cada 3 amarelos na competição, 1 jogo.
- **Condição**: titular perde 10–14 pontos por jogo; quem não joga recupera 12 por semana.
- **Prorrogação e pênaltis**: só em mata-mata. Disputa de pênaltis com 5 cobranças e alternadas, 76% de conversão ajustada pela Força do batedor e do goleiro.

### 4.4 Calibragem

**Primeira simulação feita em 09/12/2026** com o protótipo `tools/calibragem/futebol.py` (10.000 jogos por cenário, semente 1998). Os valores das seções 4.1 a 4.3 já são os calibrados.

| Métrica | Meta | Resultado |
|---|---|---|
| Gols por jogo | 2,4 a 2,9 | 2,57 |
| Vitória do mandante / empate / visitante | 45% / 27% / 28% (±3) | 45,4% / 25,3% / 29,3% |
| Time com +10 de Força média vence (campo neutro) | 58% a 64% | 58,8% |
| Amarelos por jogo | 3,5 a 5 | 4,27 |
| Vermelhos por jogo | 0,15 a 0,30 | 0,22 |
| Líder da Série A acima de 90% de aproveitamento | menos de 1 em 50 temporadas | 0 em 50 |
| 5-0-5 contra 4-4-2 de mesma Força | aproveitamento abaixo de 40% | 2,7% |

Outros resultados da simulação:

- Série A (16 times, Força 68 a 82): campeão com 60 pontos de 90 em média, lanterna com 23. O time mais forte foi campeão em 30% das temporadas, e o campeão saiu dos quatro mais fortes em 82%.
- Formações contra um 4-4-2 de mesma Força (aproveitamento): 3-4-3 48,5% · 3-5-2 47,5% · 4-4-2 45,7% · 4-3-3 43,0% · 4-5-1 39,5% · 5-3-2 39,4% · 5-4-1 37,2% · 4-2-4 33,6%.
- Azarão (65) visitando favorito (75): pontua em 32,5% dos jogos com postura equilibrada, 36,2% na retranca e 31,0% na ofensiva.

O que mudou em relação à primeira versão do plano: expoentes maiores na posse e no duelo (a Força pesava pouco), curva dos setores mais suave (um atacante só era punido demais), pênaltis de 8% para 2,5% das chances, vermelho direto pela metade, mando de 1,06 para 1,055 e o fator de ritmo na postura.

**Pontos abertos para a segunda conferência (na implementação em TypeScript):**

1. Reproduzir as métricas acima com o motor real, que tem elencos com Forças diferentes por jogador, condição, moral e substituições. O protótipo usa uma Força única por time.
2. As formações com três zagueiros saíram um pouco melhores que as demais e as com um atacante, um pouco piores. Avaliar se vale ajustar a curva ou se a diferença some com elencos reais (falta de zagueiros bons, por exemplo).
3. Medir o efeito de lesões e expulsões no resultado, que o protótipo trata de forma simplificada.
4. Calibrar finanças, mercado e evolução de jogadores em 10 temporadas seguidas. **Essa parte ainda não foi simulada.**

### 4.5 Simulação rápida

Jogos de outros países (que o jogador não está vendo) usam um modelo resumido: gols de cada time sorteados por Poisson com média derivada das mesmas forças de setor. Serve para montar tabelas, copas continentais e o mercado sem custo de processamento.

## 5. Mercado

- **Lista de transferências**: sempre com 30 a 60 jogadores, de todos os clubes do país e alguns estrangeiros. Atualiza a cada semana.
- **Comprar**: fazer uma oferta. O clube aceita se a oferta for igual ou maior que o valor pedido (valor de mercado × 0,9 a 1,3). O jogador aceita se o salário for igual ou maior que o que ele pede, que depende da Força e da divisão do comprador.
- **Vender**: colocar à venda com preço. A cada semana há chance de proposta, maior quanto mais perto do valor de mercado.
- **Dispensar**: paga 4 semanas de salário como multa.
- **Valor de mercado**: cresce exponencialmente com a Força, com fator de idade (pico aos 24–27) e de posição.
- **Janelas**: não existem. O mercado fica aberto a temporada toda, como no original.
- **Renovação**: contrato de 1 a 4 temporadas. No fim do contrato o jogador pede aumento; sem acordo, sai de graça.

## 6. Finanças

Moeda fictícia **$**, exibida em mil (k) e milhão (M).

### Receitas

| Fonte | Regra |
|---|---|
| Bilheteria | Público × preço do ingresso, só em jogos em casa |
| Patrocínio | Valor fixo por semana, definido pela divisão e pela reputação do clube |
| Cotas de TV | Valor por jogo, maior nas divisões de cima |
| Prêmios | Por posição final na liga e por fase avançada nas copas |
| Venda de jogadores | Valor negociado |

**Público** = capacidade × interesse, com interesse entre 15% e 100% calculado por: posição na tabela, moral da torcida, peso do adversário, fase da competição e preço do ingresso. Ingresso acima do sugerido derruba o público; abaixo, enche o estádio e ganha menos por cabeça. O jogo mostra o preço sugerido.

### Despesas

| Fonte | Regra |
|---|---|
| Salários | Soma do elenco, paga toda semana |
| Manutenção do estádio | Proporcional à capacidade |
| Juros | Sobre o saldo devedor do empréstimo, toda semana |
| Compras e multas | Quando acontecem |

### Banco

- Empréstimo de até 50% da receita anual estimada do clube.
- Juros de 1,5% por semana sobre o saldo devedor.
- Saldo negativo por 6 semanas seguidas: a diretoria vende o melhor jogador pela melhor oferta.
- Saldo negativo por 12 semanas seguidas: técnico demitido.

### Estádio

- Ampliar em blocos de 5.000 lugares. Custo por lugar sobe a cada bloco.
- Obra leva 8 semanas; a capacidade atual continua valendo durante a obra.
- Capacidade inicial por divisão (Brasil): A 30–70 mil, B 15–35 mil, C 8–18 mil, D 3–10 mil.

### Ordem de grandeza inicial

| Divisão | Folha semanal | Patrocínio semanal | Ingresso sugerido |
|---|---|---|---|
| A | 900k a 3M | 400k a 1,5M | $60 |
| B | 250k a 700k | 120k a 350k | $40 |
| C | 80k a 200k | 40k a 100k | $25 |
| D | 25k a 70k | 12k a 35k | $15 |

Meta de calibragem: um clube controlado pela IA com gestão neutra termina a temporada entre −10% e +15% do orçamento anual.

## 7. Carreira do técnico

- **Reputação** de 0 a 100. Sobe com títulos, acessos e campanhas acima do esperado. Cai com rebaixamento e demissão.
- **Confiança da diretoria** de 0 a 100, por clube. Cada clube tem um objetivo de temporada (título, acesso, meio de tabela, não cair). Resultados mexem na confiança toda rodada.
- **Demissão**: confiança abaixo de 15 por 3 rodadas, ou falência. O técnico demitido recebe proposta de um clube mais fraco ou fica desempregado, simulando rodadas até surgir vaga.
- **Convites**: no fim da temporada e, mais raramente, no meio dela, clubes cujo prestígio combina com a reputação do técnico fazem proposta. Aceitar é trocar de time na hora.
- **Outros países**: com reputação alta, chegam convites do exterior.

### A escada do futebol

A subida tem dois eixos, e o técnico pode avançar por qualquer um:

1. **Com o clube**: levar o time da Série D à Série A por acesso, e daí às copas continentais.
2. **Por convite**: trocar de clube conforme a reputação cresce.

| Degrau | Onde | Reputação típica |
|---|---|---|
| 1 | Série D do Brasil (início clássico) | 0 a 15 |
| 2 | Série C | 15 a 30 |
| 3 | Série B; primeira divisão de Uruguai, Chile e Colômbia | 30 a 45 |
| 4 | Série A (meio de tabela); segunda divisão europeia; Argentina | 45 a 60 |
| 5 | Grandes do Brasil e da Argentina; Portugal | 60 a 75 |
| 6 | Primeira divisão de Itália, Alemanha e Espanha | 75 a 88 |
| 7 | Gigantes europeus e Inglaterra | 88 a 100 |

O topo da carreira é ganhar a Copa dos Campeões da Europa e a Taça Intercontinental. Quem começa em outro país entra na última divisão daquele país, no degrau correspondente.
- **Sala de troféus**: histórico de temporadas, títulos, acessos, maior goleada, artilheiros.

## 8. Vários técnicos no mesmo aparelho

Até 4 humanos. Antes de cada rodada, o jogo passa por cada técnico para a escalação ("Passe o aparelho para Fulano"). A rodada ao vivo é uma só, com os jogos de todos destacados. No intervalo, cada um ajusta o seu.

## 9. Fim de temporada

Sequência de telas: classificação final → acessos e rebaixamentos → premiações → artilheiros e seleção do campeonato → evolução e aposentadorias do elenco → renovações de contrato → convites para o técnico → objetivo da nova temporada.
