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

1. Escolher o esporte (Futebol) e o modo: **Mundo** (cada país com a sua liga; o jogador escolhe o país) ou **Clássico** (uma pirâmide única com 4 ou 8 divisões de 20 times e uma grande copa; doc 03, seção 7).
2. Informar o nome do técnico. Até 4 técnicos humanos no mesmo aparelho.
3. Forma de começar:
   - **Sorteio** (padrão): o jogo sorteia um time da última divisão do país (ou da pirâmide, no Modo Clássico).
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

Faixas de Força média do elenco titular por divisão (Brasil): A 68–86, B 58–68, C 50–59, D 42–51. As faixas dos outros países estão no doc 03. A ordem dos times em `data/futebol-times.csv` define quem é mais forte dentro da divisão.

**Ficha com carreira (Fase 13).** Quem está ou já esteve num clube de técnico humano guarda uma linha por temporada: clube, Força, jogos, gols e se foi campeão (da divisão ou de copa). Os outros jogadores não têm ficha, para o save não crescer sem fim.

Elenco: mínimo 16, máximo 30. Elenco inicial gerado com 22 jogadores (3 G, 7 D, 7 M, 5 A).

### Evolução (no fim da temporada)

| Idade | Variação de Força por temporada |
|---|---|
| até 21 | +1 a +4, e mais +1 (50% de chance) se foi titular |
| 22 a 23 | 0 a +3 |
| 24 a 27 | −1 a +2 |
| 28 a 30 | −2 a +1 |
| 31 a 33 | −3 a 0 |
| 34 ou mais | −5 a −1 |

- Aposentadoria: 25% de chance por ano a partir dos 35, certa aos 40.
- Todo clube recebe 2 juvenis de 17–19 anos por temporada, com Força 15 pontos abaixo do nível do clube (desvio de 4). Chegam ao nível de titular por volta dos 23.
- **Peneira do técnico (Fase 16).** O clube do técnico recebe seis garotos e fica com dois. A tela mostra a Força numa faixa de 9 pontos, pela opinião de um olheiro que erra 3 (desvio). Quem jogar sem escolher deixa a decisão com o auxiliar, que fica com os dois de melhor opinião. Os garotos nascem 17 pontos abaixo do nível do clube, em vez de 15: com a escolha, a Força dos que sobem fica perto da de antes. O contrato inicial é de 3 temporadas.
- Valores calibrados por simulação de 20 temporadas (seção 6): a Força média das divisões não infla nem cai.

## 3. Escalação e tática

- 11 titulares e até 9 reservas no banco.
- Formações: 4-4-2, 4-3-3, 4-5-1, 3-5-2, 3-4-3, 5-3-2, 5-4-1, 4-2-4.
- Postura: **retranca**, **equilibrada**, **ofensiva**.
- Botão **Melhor escalação**: monta o time mais forte disponível na formação escolhida. Um toque resolve.
- Jogador fora de posição rende 70% da Força. Jogador de linha no gol rende 30%. Goleiro na linha rende 40%.
- Até 5 substituições por jogo, feitas no intervalo ou em qualquer pausa pedida pelo técnico.
- **Estilo do técnico adversário**: todo técnico da IA tem uma postura preferida e uma formação preferida, visíveis na tela de pré-jogo ("Retranqueiro, 5-3-2"). Ele segue o próprio estilo em 70% dos jogos; nos outros 30%, usa a regra geral da IA (favorito ataca, azarão fecha). É essa informação que dá ao jogador uma decisão tática de verdade a cada rodada (seção 4.1, "Encaixe").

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
| Meio | 0,00 | 0,60 | 0,80 | 0,92 | 1,00 | 1,02 | 1,04 |
| Defesa | 0,00 | 0,50 | 0,70 | 0,86 | 1,00 | 1,05 | 1,08 |
| Ataque | 0,00 | 0,66 | 0,86 | 0,94 | 1,00 | 1,04 | 1,06 |

Fator de condição: `0,6 + 0,4 × condição`. Multiplicadores do time inteiro: mando de campo ×1,055; moral alta ×1,03, baixa ×0,97.

Postura:

| Postura | DEF | ATA | Ritmo do jogo |
|---|---|---|---|
| Retranca | ×1,10 | ×0,88 | ×0,86 |
| Equilibrada | ×1,00 | ×1,00 | ×1,00 |
| Ofensiva | ×0,86 | ×1,10 | ×1,08 |

O ritmo multiplica as chances **dos dois times** (os fatores das duas posturas se multiplicam).

**Encaixe entre posturas** (pedra, papel e tesoura). Decisão do dono do projeto: as escolhas táticas precisam pesar, sem níveis de dificuldade. Cada postura leva vantagem sobre uma e desvantagem contra outra:

| Quem leva vantagem | Contra | Bônus |
|---|---|---|
| Ofensiva | Equilibrada | ATA ×1,18 (pressiona quem não se fecha) |
| Retranca | Ofensiva | ATA ×1,50 (contra-ataque nas costas da defesa adiantada) |
| Equilibrada | Retranca | MEI ×1,28 (domina o meio de quem recua) |

Consequência: nenhuma postura é a melhor sempre. A retranca só compensa contra quem ataca; contra um time equilibrado ela perde (27% de aproveitamento entre times iguais). Por isso o estilo do técnico adversário aparece no pré-jogo.

### 4.2 A cada minuto

```
posse_A  = MEI_A^3 / (MEI_A^3 + MEI_B^3)
P(chance de A) = 0,135 × ritmo × posse_A          (idem para B)

Se houve chance:
  2,5% das vezes é pênalti: P(gol) = 0,76
  senão:
    barreira = 0,65 × DEF_B + 0,35 × GOL_B
    duelo    = ATA_A² / (ATA_A² + barreira²)
    P(gol)   = limitar(0,205 × duelo / 0,5, 0,04, 0,45)
```

Quem marca: sorteio ponderado entre os jogadores em campo (peso A=6, M=3, D=1, multiplicado pela Força).

### 4.3 Outros eventos

- **Cartão amarelo**: 0,022 por minuto por time, com peso pela Disciplina. Segundo amarelo do mesmo jogador vira vermelho.
- **Vermelho direto**: 0,0006 por minuto por time. Time com um a menos perde um jogador do setor mais povoado e a curva recalcula.
- **Lesão**: 0,0010 por minuto por time, mais chance com condição abaixo de 60%. Fora de 1 a 8 semanas.
- **Suspensão**: vermelho dá 1 jogo; a cada 3 amarelos na competição, 1 jogo.
- **Condição**: quem joga perde 10–14 pontos; todos recuperam 11 por semana (seção 6).
- **Cansaço em campo**: a partir dos 60 minutos, cada titular que continua em campo rende 10% menos. Quem entra rende 100% da própria Força. É o que dá valor às substituições e ao banco (simulação abaixo).
- **Prorrogação e pênaltis**: só em mata-mata. Disputa de pênaltis com 5 cobranças e alternadas, 76% de conversão ajustada pela Força do batedor e do goleiro.

### 4.4 Calibragem

**Simulação refeita em 10/12/2026** com o protótipo `tools/calibragem/futebol.py` (10.000 jogos por cenário, semente 1998), já com a curva própria do ataque e o encaixe entre posturas. Os valores das seções 4.1 a 4.3 são os calibrados.

| Métrica | Meta | Resultado |
|---|---|---|
| Gols por jogo | 2,4 a 2,9 | 2,56 |
| Vitória do mandante / empate / visitante | 45% / 27% / 28% (±3) | 45,2% / 25,3% / 29,5% |
| Time com +10 de Força média vence (campo neutro) | 58% a 64% | 58,2% |
| Amarelos por jogo | 3,5 a 5 | 4,27 |
| Vermelhos por jogo | 0,15 a 0,30 | 0,22 |
| Líder da Série A acima de 90% de aproveitamento | menos de 1 em 50 temporadas | 0 em 50 |
| 5-0-5 contra 4-4-2 de mesma Força | aproveitamento abaixo de 40% | 2,7% |

Outros resultados da simulação:

- Série A (16 times, Força 68 a 86, sem mercado): campeão com 62 pontos de 90 em média, lanterna com 22. O time mais forte foi campeão em 50% das temporadas, e o campeão saiu dos quatro mais fortes em 96%. Com mercado e evolução (seção 6), o campeão faz 58 pontos em média.
- Formações contra um 4-4-2 de mesma Força (aproveitamento): 3-5-2 46,1% · 3-4-3 46,1% · 4-4-2 45,7% · 4-3-3 41,0% · 5-3-2 39,3% · 5-4-1 38,5% · 4-5-1 38,3% · 4-2-4 31,3%.
- Posturas contra um time equilibrado de mesma Força: retranca 27,0% de aproveitamento (2,0 gols por jogo), ofensiva 50,4% (3,3 gols por jogo).
- Azarão (65) visitando favorito (75) que joga equilibrado: pontua em 33,2% dos jogos com postura equilibrada, 35,4% na ofensiva e 22,9% na retranca. A retranca passa a valer a pena quando o favorito joga na ofensiva.

O que mudou em relação à primeira versão do plano: expoentes maiores na posse e no duelo (a Força pesava pouco), curva dos setores mais suave, pênaltis de 8% para 2,5% das chances, vermelho direto pela metade, mando de 1,06 para 1,055, o fator de ritmo na postura e, na última rodada de ajustes, o encaixe entre posturas, a curva própria do ataque, o meio-campo de cinco rendendo menos e a chance de gol de 0,236 para 0,2165 (para manter 2,56 gols por jogo).

**Segunda conferência no motor em TypeScript (Fase 1, 10/12/2026).** `npm run calibrar` (`tests/calibragem/futebol.test.ts`) roda os mesmos cenários com o motor real: elencos individuais, condição, cartões por jogador (com peso pela Disciplina), lesões, cansaço aos 60', trocas da IA e técnicos da IA com estilo próprio. Dois valores mudaram:

- **Chance de gol de 0,2165 para 0,205.** Com elencos de verdade e técnicos da IA usando as três posturas (30% retranqueiros, 40% equilibrados, 30% ofensivos), a Série A dava 2,82 gols por jogo e 23% de empates. O cansaço também pesa: a IA troca primeiro atacantes cansados por atacantes descansados, e isso aumenta os gols no fim do jogo.
- **Expoente da posse de 2,8 para 3,0**, para compensar a chance de gol menor e manter o "+10 de Força" dentro da meta.

| Métrica | Meta | Motor real |
|---|---|---|
| Gols por jogo (70 × 70) | 2,4 a 2,9 | 2,52 |
| Mandante / empate / visitante | 45% / 27% / 28% (±3) | 44,4% / 26,5% / 29,1% |
| Time com +10 de Força vence (campo neutro) | 58% a 64% | 59,1% |
| Amarelos e vermelhos por jogo | 3,5 a 5 · 0,15 a 0,30 | 4,13 · 0,22 |
| 5-0-5 contra 4-4-2 | abaixo de 40% | 2,8% |
| Série A com elencos gerados, 50 temporadas: gols por jogo | 2,4 a 2,9 | 2,60 |
| Série A: líder acima de 90% | menos de 1 em 50 | 0 em 50 |
| Série A: campeão e lanterna | referência 62 e 22 | 62 e 22 |
| Simulação rápida contra motor completo (+10, com mando) | gols até 0,2 de diferença; vitória até 3 pontos | 2,60 × 2,70 · 66,2% × 66,6% |

Formações contra um 4-4-2 de mesma Força, no motor real: 4-4-2 45,9% · 3-5-2 44,8% · 3-4-3 44,6% · 5-3-2 41,4% · 4-3-3 40,6% · 4-5-1 38,8% · 5-4-1 38,7% · 4-2-4 30,6%. Posturas contra equilibrada: retranca 25,6%, ofensiva 50,9%. O encaixe continua valendo: retranca contra ofensiva 55,2%, equilibrada contra retranca 64,9%.

Diferenças que ficam: com elencos gerados (estrelas, reservas, estilos da IA), o campeão sai dos quatro mais fortes em 86% das temporadas (o protótipo dava 96%), e o segundo amarelo do mesmo jogador usa um peso de cuidado (o jogador amarelado tem um quarto da chance de levar outro), para os vermelhos ficarem em 0,22 por jogo.

**Pontos abertos para a segunda conferência (na implementação em TypeScript):**

1. ~~Reproduzir as métricas acima com o motor real.~~ **Feito na Fase 1** (tabela acima).
2. **Domínio do 3-5-2: corrigido.** O meio-campo de cinco passou a render 1,02 em vez de 1,05 (e o de seis, 1,04). A escolha de formação agora se divide entre 3-4-3, 4-4-2 e 3-5-2. Conferir com elencos reais, em que nem todo time tem três bons zagueiros.
3. Medir o efeito de lesões e expulsões no resultado, que o protótipo trata de forma simplificada.
4. **Cansaço em campo: definido e simulado** (seção 4.4b). No motor real desde a Fase 1 (titular que continua rende 90% a partir dos 60'; a IA troca até 3 aos 60'). O valor das substituições do humano se mede na Fase 2, com a rodada ao vivo.
5. Finanças, mercado, evolução, copa, condição e lesões foram simulados depois, com elencos individuais: ver "Calibragem da economia" na seção 6.

### 4.4b Cansaço e substituições

**Simulado em 10/12/2026** com `tools/calibragem/cansaco_futebol.py` (80.000 jogos por célula; o adversário faz 3 trocas aos 60 minutos com reservas 4 pontos mais fracos). Diferença em pontos numa temporada de 30 rodadas, contra fazer 3 trocas:

| Banco | Sem trocas | 5 trocas |
|---|---|---|
| Forte (reservas 2 pontos abaixo dos titulares) | −1,2 | +0,9 |
| Médio (4 abaixo) | −0,5 | +0,3 |
| Fraco (8 abaixo) | −0,2 | −0,5 |

Com cansaço de 6% o efeito some (menos de 0,7 ponto em qualquer caso); com 10% a troca certa vale de 0,3 a 1,2 ponto por temporada e **depende do banco**: quem tem reservas boas deve trocar cinco, quem tem banco fraco deve trocar pouco. Era o que faltava para o intervalo ter uma decisão de verdade. A IA troca os 3 titulares de menor condição aos 60 minutos.

### 4.5 Simulação rápida

Jogos de outros países (que o jogador não está vendo) usam um modelo resumido: gols de cada time sorteados por Poisson com média derivada das mesmas forças de setor. Serve para montar tabelas, copas continentais e o mercado sem custo de processamento.

## 5. Mercado

- **Lista de transferências**: sempre com 30 a 60 jogadores a cada 64 clubes do mundo, de todos os clubes e alguns de fora. Atualiza a cada semana. No Modo Mundo completo (292 clubes) isso dá de 137 a 274 nomes; no Clássico de 4 divisões, de 38 a 75. A escala acompanha o número de compradores: sem ela, a lista esvaziava e os elencos da IA encolhiam (Fase 5).
- **Comprar**: fazer uma oferta. O clube aceita se a oferta for igual ou maior que o valor pedido (valor de mercado × 0,9 a 1,3). O jogador aceita se o salário for igual ou maior que o que ele pede, que depende da Força e da divisão do comprador.
- **Vender**: colocar à venda com preço. A cada semana há chance de proposta, maior quanto mais perto do valor de mercado.
- **Dispensar**: paga 4 semanas de salário como multa.
- **Salário semanal pedido**: `1.300 × 1,12^(Força − 40)`. Exemplos: Força 45 ≈ 2,3k; 55 ≈ 7k; 65 ≈ 22k; 75 ≈ 69k; 85 ≈ 213k.
- **Valor de mercado**: `salário semanal × 90 × fator de idade`. Fator: até 21 anos 1,25 · 22–23 1,15 · 24–27 1,00 · 28–29 0,80 · 30–31 0,55 · 32–33 0,30 · 34+ 0,12.
- **Venda de emergência**: qualquer jogador pode ser vendido "para o exterior" na hora por 60% do valor. É a válvula que impede espiral de dívida.
- **Janelas**: não existem. O mercado fica aberto a temporada toda, como no original.
- **Renovação**: contrato de 1 a 4 temporadas. No fim do contrato o jogador pede aumento; sem acordo, sai de graça.

### Empréstimo e cláusula de venda futura (Fase 16)

Números em `ECONOMIA.emprestimo` e `ECONOMIA.clausula`.

- **Trazer emprestado**: até três reservas de até 23 anos de outros clubes, de 6 pontos abaixo a 4 acima do seu time. Paga 10% do valor na hora e o salário toda semana. A lista tem oito nomes e muda a cada temporada.
- **Emprestar um jovem seu**: até três, para um clube em que ele seria titular e que consegue pagar o salário. Não há taxa. Você ainda pode renovar o contrato dele.
- **Regras dos dois lados**: a janela vai até a metade da temporada; o emprestado não pode ser vendido, dispensado nem ir a leilão; todos voltam na virada, com um recado de quantos jogos fizeram.
- **Cláusula de venda futura**: ao aceitar uma proposta, dá para receber menos agora e ficar com 20% da próxima venda. O desconto é o que essa parte rende em média (medido em 6 temporadas): 16% até 21 anos, 8% até 24 e 6% depois. Vale uma vez e se perde se o próprio vendedor recomprar o jogador.

### Leilão entre rodadas

Decisão do dono do projeto em 22/12/2026. **No jogo desde a Fase 10** (`src/engine/futebol/economia/leilao.ts`; números em `ECONOMIA.leilao`).

- Depois de cada data jogada aparecem **2 jogadores sem clube**, um por vez, na faixa de Força da divisão do técnico, com 20 a 33 anos. Depois da última data da temporada não há leilão.
- O leilão **abre por um aviso na mesa**, nunca sozinho (para respeitar os três toques do pilar 1). Quem toca direto em JOGAR não participa: os clubes da IA disputam os mesmos jogadores entre si, depois dos jogos da data.
- O lance é de **salário semanal**. Começa em 85% do salário pedido pela Força e sobe no mínimo 5%. Três batidas do martelo sem lance novo encerram: leva o maior salário.
- Disputam os clubes da mesma divisão. Cada clube da IA tem 80% de chance de se interessar por um jogador que melhora o time titular, e vai até 0,84 a 1,45 vez o salário pedido (mais quanto maior o ganho), sem passar de 65% da receita semanal em folha (o teto do mercado), guardando 12 semanas de folha em caixa e com no máximo 26 jogadores.
- Quem leva paga **luvas de 4 semanas do salário** na hora. O contrato vai até o fim da temporada.
- O clube da IA que arremata dispensa o mais fraco da posição, com a multa normal, se ficar com mais de 20 jogadores. O técnico humano escolhe se dispensa, e só dá lance com vaga no elenco e caixa para as luvas.
- **Quem veio de leilão não pode ser vendido** pelo clube que o arrematou, nem depois de renovar. Dá para renovar, dispensar ou esperar o contrato acabar. Sem a trava, 4 semanas de salário virariam 54 na venda ao exterior. O jogo não mostra os botões de venda, em vez de deixar vender por zero.

**Calibragem (22/12/2026, 20 temporadas).** Caso mais pesado que o jogo permite imaginar: um leilão por data em **todas** as divisões, só com a IA (`tests/calibragem/leilao.test.ts`). Clássico com 3 sementes, Mundo com 1:

| Modo | Leilão | Clubes 12+ semanas no vermelho (pior temporada) | Força no fim | Preço | Vendas por divisão e temporada |
|---|---|---|---|---|---|
| Clássico, 160 clubes | sem | 5, 6 e 7 | estável | – | – |
| Clássico, 160 clubes | com | 9, 8 e 6 (média 4,8%) | igual, diferença de até 1,4 | 0,92× | 16 |
| Mundo, 292 clubes | sem | 3 | A 73,8 · B 65,9 · C 54,2 · D 47,4 | – | – |
| Mundo, 292 clubes | com | 4 | A 74,6 · B 66,3 · C 54,9 · D 46,4 | 0,95× | 20 |

- Com os números do protótipo (folha até 72%, abertura em 70%, interesse de 50%), **31 de 160 clubes** do Clássico ficavam 12 semanas no vermelho: a folha passava do que a receita paga. Por isso o teto voltou a 65%, e a abertura e o interesse subiram para o preço não despencar.
- Em 20 temporadas a Série B sobe cerca de 4 pontos **com ou sem** leilão. A meta de ±2,5 é a do teste de 10 temporadas da seção 6.

**Pontos abertos, fechados:**

1. **Preço ao lado do mercado: as luvas ficam em 4 semanas.** Em três carreiras simuladas de 20 temporadas no Mundo, um técnico que usa os dois comprou 29 no leilão e 28 na lista; só com a lista, comprou 115. A lista perde movimento, mas continua sendo o melhor caminho para um time forte: quem só usou a lista terminou com Força 70 a 79, contra 59 a 65 de quem usou os dois (contratos de uma temporada e folha ocupada). Subir as luvas para 10 semanas, ainda com os números do protótipo, não reduziu as compras (71 contra 60 em duas carreiras).
2. **Força a longo prazo:** o leilão não infla a Força (tabela acima).
3. **Renovação:** a trava continua depois de renovar. Some só se o jogador trocar de clube.

## 6. Finanças

Moeda fictícia **$**, exibida em mil (k) e milhão (M).

### Receitas

| Fonte | Regra |
|---|---|
| Bilheteria | Público × preço do ingresso, só em jogos em casa |
| Patrocínio | Valor fixo por semana, definido pelo prestígio do clube ("Receitas em números") |
| Cotas de TV | Valor por jogo, maior nas divisões de cima |
| Prêmios | Por posição final na liga e por fase avançada nas copas |
| Venda de jogadores | Valor negociado |

**Público** = capacidade × interesse, com interesse entre 15% e 100% calculado por: posição na tabela, moral da torcida, peso do adversário, fase da competição e preço do ingresso. Ingresso acima do sugerido derruba o público; abaixo, enche o estádio e ganha menos por cabeça. O jogo mostra o preço sugerido.

### Despesas

| Fonte | Regra |
|---|---|
| Salários | Soma do elenco, paga toda semana |
| Manutenção do estádio | $1,2 por lugar por semana |
| Custos operacionais | 35% da receita semanal estimada (comissão técnica, base, viagens, impostos). O plano previa 30%; ver "Calibragem no motor do jogo" |
| Juros | Sobre o saldo devedor do empréstimo, toda semana |
| Compras e multas | Quando acontecem |

### Banco

- Empréstimo de até 50% da receita anual estimada do clube.
- Juros de 0,4% por semana sobre o saldo devedor (cerca de 15% por temporada). A primeira versão do plano previa 1,5%, que na simulação gerava dívidas impagáveis.
- Saldo negativo por 6 semanas seguidas: a diretoria vende o melhor jogador pela melhor oferta.
- Saldo negativo por 12 semanas seguidas: técnico demitido.

### Estádio

- Ampliar em blocos de 10% da capacidade (mínimo de mil lugares), até 75 mil. O custo por lugar sobe com o tamanho do estádio ("Destino do caixa excedente").
- Obra leva 8 semanas; a capacidade atual continua valendo durante a obra.
- Capacidade inicial por divisão (Brasil): A 30–70 mil, B 15–35 mil, C 8–18 mil, D 3–10 mil.

### Receitas em números

| | Série A | Série B | Série C | Série D |
|---|---|---|---|---|
| Ingresso sugerido | $60 | $40 | $25 | $15 |
| Cota de TV por jogo em casa | 1,2M | 230k | 80k | 42k |
| Prêmio do campeão | 12M | 3M | 900k | 300k |

- **Prêmio por posição**: do campeão ao último, cai em linha reta até 15% do prêmio do campeão. Acesso paga um bônus igual ao prêmio do campeão da divisão de cima (D→C 900k, C→B 3M, B→A 12M).
- **Patrocínio semanal**: 55% da folha de referência do clube, que é `22 × salário(prestígio − 3,5)`. O prestígio é medido na mesma escala da Força e anda 30% por temporada em direção ao desempenho.
- **Capacidade do estádio** de partida: `3.000 × 1,08^(prestígio − 40)`, com teto de 75 mil.
- **Interesse do público**: `30% + 40% × posição do mandante + 15% × posição do visitante`, mais um acaso de −5 a +10 pontos; posição vai de 1 (líder) a 0 (lanterna). Fica entre 15% e 100%.
- **Gestão da IA**: mantém a folha em até 65% da receita semanal estimada, vendendo reservas caros quando passa disso; compra quando tem caixa acima de 4 semanas de folha.

### Destino do caixa excedente

No fim da temporada, o que o clube tem acima de **meia receita anual** em caixa é investido. Sem isso, o clube mais rico acumulava oito vezes a receita anual em 20 temporadas.

1. **Estádio**: amplia em blocos de 10% da capacidade (mínimo de mil lugares), até 25% acima do que o prestígio pede e no máximo 75 mil. Custo por lugar: `$1.500 × (1 + capacidade / 40.000)`.
2. **Estrutura** (centro de treinamento e base): 60% do que sobrar vira nível de estrutura, que soma até +4 pontos na Força dos juvenis e perde 10% por temporada sem investimento.

A IA faz isso sozinha. Para o técnico humano, estádio e estrutura são botões na tela Clube: ele decide quanto e quando, e é onde o dinheiro parado vira vantagem de longo prazo.

### Condição, lesões e suspensões em números

- Todo jogador recupera **11 pontos de condição por semana**; quem joga perde 10 a 14. A primeira versão do plano só recuperava quem não jogava, o que levaria os titulares a zero.
- Rendimento em campo: `Força × (0,6 + 0,4 × condição)`. A IA escala pelo rendimento, então o rodízio aparece sozinho em semana com copa.
- Cartões por titular por jogo: amarelo 19%, vermelho 1,1%. Lesão: 9,7% por time por jogo, dobrando conforme a parcela de titulares abaixo de 60% de condição.

### Copa Nacional em números

Jogo único no meio da semana, nas semanas 4, 9, 15, 21, 27 e 32 (calendário completo no doc 03, seção 4). Pagamento por fase alcançada: 120k, 240k, 480k, 900k, 1,8M para os finalistas e mais 6M para o campeão. Bilheteria do mandante com ingresso 20% mais caro; final com renda dividida.

### Calibragem da economia

**Simulada em 10/12/2026** com `tools/calibragem/economia_futebol.py`: 64 clubes do Brasil, elencos individuais, 20 temporadas, com liga, Copa Nacional, condição, lesões, suspensões e destino do caixa. Todos os clubes dirigidos pela IA.

| Métrica | Meta | Resultado |
|---|---|---|
| Resultado mediano do clube antes dos investimentos | −10% a +20% da receita | A +16% · B +14% · C +12% · D +8% |
| Caixa no fim de 20 temporadas | até 1× a receita anual | máximo 0,8× · mediana 0,6× |
| Clubes com 12 ou mais semanas no vermelho | menos de 5% por temporada | 0 de 64 |
| Variação da Força média dos titulares em 20 temporadas | até ±2,5 pontos | A +0,5 · B +2,4 · C +1,1 · D +1,2 |
| Idade média e tamanho dos elencos | 25 a 27 anos · 20 a 26 jogadores | 25,9 anos · 24,2 |
| Condição média dos titulares no apito inicial | 80% a 92% | 86% |
| Desfalques do time ideal por jogo (lesão, suspensão ou cansaço) | 1 a 2 | 1,35 |
| Lesões por clube por temporada | 3 a 5 | 3,5 |

| Média por clube | Série A | Série B | Série C | Série D |
|---|---|---|---|---|
| Receita por temporada | 84,4M | 23,7M | 7,6M | 2,7M |
| Folha sobre a receita | 52% | 48% | 50% | 52% |
| Bilheteria / TV / patrocínio / prêmios / copa | 36 / 24 / 27 / 8 / 4% | 39 / 18 / 26 / 13 / 4% | 35 / 19 / 29 / 11 / 5% | 28 / 26 / 31 / 10 / 4% |
| Pontos do campeão e do lanterna (de 90) | 57 e 21 | 59 e 24 | 60 e 24 | 59 e 25 |

Obras e estrutura absorvem cerca de 20% da receita total da liga por temporada.

**Copa Nacional em 20 temporadas**: 19 títulos da Série A e 1 da Série B. Semifinalistas: 84% da A, 11% da B, 5% da C. Quando um time da Série D recebe um da Série A, elimina em 6% das vezes.

O que a simulação corrigiu: os juros (de 1,5% para 0,4% por semana), a evolução dos jovens (inflava a Força em 3 a 4 pontos por década), os juvenis, a escala salarial, a recuperação da condição, e a criação dos custos operacionais, da venda de emergência e do destino do caixa. O bônus de acesso subiu de 50% do prêmio do campeão da própria divisão para 100% do prêmio do campeão da divisão de cima, e o prestígio do clube que sobe passa a valer no mínimo o piso da nova divisão mais 1.

### Calibragem no motor do jogo (Fase 3)

**Medida em 10/12/2026** com `npm run calibrar` (`tests/calibragem/economia.test.ts`): o motor em TypeScript, 64 clubes do Brasil, 10 temporadas seguidas, todos com a IA. Ainda **sem a Copa Nacional**, que chega na Fase 5; a calibragem será refeita então.

| Métrica | Meta | Resultado |
|---|---|---|
| Resultado mediano antes dos investimentos (média das 10 temporadas) | −10% a +20% da receita | A +18% · B +15% · C +11% · D +12% |
| Maior caixa depois dos investimentos | até 1× a receita | 1,15× (protótipo, em 20 temporadas: 0,8×) |
| Clubes com 12 ou mais semanas no vermelho | menos de 5% | 0 |
| Variação da Força média dos titulares | até ±2,5 | A −1,0 · B +2,0 · C +0,5 · D +0,7 |
| Idade média e tamanho do elenco | 24,5 a 27,5 · 18 a 30 | 25,8 anos · 22,9 (19 a 26) |

| Média por clube | Série A | Série B | Série C | Série D |
|---|---|---|---|---|
| Receita por temporada (protótipo) | 82,8M (84,4M) | 25,3M (23,7M) | 7,3M (7,6M) | 2,9M (2,7M) |
| Folha sobre a receita (protótipo) | 47% (52%) | 42% (48%) | 47% (50%) | 47% (52%) |

O que mudou em relação ao plano:

- **Custos operacionais de 30% para 35%** da receita semanal estimada. Com 30%, os clubes da Série A fechavam o ano com +22% de resultado, acima da meta. A folha do motor fica uns 5 pontos abaixo da do protótipo (elencos um pouco menores, compras só nas sessões de início e meio de temporada), e o custo operacional compensa a diferença.
- **Fase 5: custos operacionais de 35% para 38%**, com o mundo inteiro e as copas no motor. Copas nacionais e continentais trouxeram bilheteria e prêmios que o teste da Fase 3 não tinha. Resultado médio em 10 temporadas (A / B / C / D): +24% / +18% / +9% / +11%. A Série A fica acima da meta porque os 4 a 6 clubes nas copas continentais recebem até 20M por temporada; a mediana dos demais fica dentro da faixa. Com 45%, a Série D ia a zero e os elencos encolhiam para 17. Maior caixa 1,24× a receita, no máximo 1 clube com 12+ semanas no vermelho, elencos de 18 a 27.
- **Fase 5: limite de 28 no elenco da IA.** Na virada de temporada, a IA com mais de 28 jogadores libera os veteranos (29+ anos) mais fracos. Sem isso, os clubes ricos das copas chegavam a 33.
- **Fase 5: Modo Clássico (8 divisões, 6 temporadas, `tests/calibragem/economia.test.ts`)**: Força por divisão estável (76,6 → 75,6 na 1ª; 26,5 → 26,2 na 8ª), no máximo 3 de 160 clubes com 12+ semanas no vermelho, elencos de 18 a 26. As divisões 5 a 8 usam a economia da Série D multiplicada por 0,6 / 0,4 / 0,25 / 0,15.
- **Fase 6: elenco mínimo da IA garantido.** A venda por caixa negativo passou a contar quem sobra no elenco, e depois das sessões de mercado um clube da IA com menos de 20 jogadores completa o elenco com jogadores de fora (Força em torno de 8 abaixo do meio da divisão, 22 a 29 anos). Sem isso, no Modo Clássico alguns clubes das divisões de baixo caíam para 17. Medido de novo: Mundo, resultado médio A / B / C / D +25% / +20% / +10% / +10%, maior caixa 1,24×, elencos de 20 a 27; Clássico, Força 76,6 → 75,2 na 1ª e 26,5 → 26,2 na 8ª, 3 de 160 clubes no vermelho, elencos de 20 a 27.
- **Fase 9: 100 temporadas de cada modo, só com a IA** (`npm run longo`, `tests/longo/cem-temporadas.test.ts`, semente 9100). Nenhum ajuste foi preciso. Modo Mundo, Brasil (A / B / C / D): Força 75,4 / 62,3 / 53,3 / 45,3 no início e 74,7 / 66,6 / 56,0 / 46,9 na 100ª temporada; 25 campeões diferentes da Série A; em média 1,1 clube do mundo inteiro com 12+ semanas no vermelho por temporada (pior temporada: 4). Modo Clássico de 8 divisões: Força 76,4 → 75,5 na 1ª e 26,5 → 25,3 na 8ª, sem deriva nas outras; 35 campeões diferentes; 5,9 de 160 clubes no vermelho por temporada (3,7%, dentro da meta de 5%; pior temporada: 11, quase todos das divisões de baixo). Fica de olho: o protótipo dava 0,5 por temporada (doc 03, seção 7).
- **Renovação** (ponto aberto 2): o jogador do técnico humano pede o salário da Força atual, com pelo menos 10% de aumento sobre o que ganha. Contrato vencido sem renovação: ele sai de graça no fim da temporada. Os clubes da IA renovam sozinhos, pelo salário da Força.
- **Moral do time** (usada no motor de partida): baixa com 2 ou mais semanas de caixa no vermelho; alta com 2 vitórias nos 3 últimos jogos; baixa com 2 derrotas nos 3 últimos; normal no resto.
- **Lista de transferências**: depois de a IA comprar nas sessões de mercado, a lista é completada com jogadores de fora até ter 30 nomes a cada 64 clubes do mundo, para o técnico humano sempre ter opções.
- **Calendário**: o caixa anda por semana de calendário (34 semanas na temporada completa, 17 na curta; no Modo Clássico, 42 e 21). Semanas sem jogo pagam salários e contas do mesmo jeito; o fim da temporada fecha as semanas que faltam e paga os prêmios (metade na temporada curta).

### Técnico humano contra a economia

Teste com um clube do meio da Série D dirigido por duas estratégias "espertas", 15 temporadas, 6 carreiras cada (`python3 economia_futebol.py humano 15 6`):

| Estratégia | Divisão média após 3 / 6 / 15 temporadas | Chegou à Série A | Caixa final |
|---|---|---|---|
| IA comum (referência) | D / D / entre C e D | 0 de 6 | 0,6× a receita |
| Veteranos: compra o mais forte e mais barato, folha no limite | D / entre C e D / entre C e D | 0 de 6 | −0,6× |
| Formador: compra jovens, vende aos 29 | entre C e D / entre C e D / entre B e C | 0 de 6 | −0,2× |

Duas conclusões:

1. **A economia não quebra.** Nenhuma estratégia gerou dinheiro infinito nem domínio. O formador lucra cerca de 8% da receita por ano vendendo à IA, o que é saudável.
2. **Subir com o mesmo clube é lento demais.** Nem a melhor estratégia chegou à Série A em 15 temporadas. A receita do clube depende do prestígio, que anda 30% por temporada, e a folha não pode passar da receita; então cada degrau custa vários anos. Testes com passes mais baratos e prestígio mais rápido não mudaram o quadro.

**Decisão tomada pelo dono do projeto: alavanca B.** O rendimento do time passa a depender da reputação do técnico, como no gridiron. As regras e o resultado da nova simulação estão na seção 7.

**Pontos abertos para a segunda conferência:**

1. As estratégias de teste só mexem no mercado. Um humano de verdade também escolhe formação e postura a cada jogo; medir quanto isso rende (ver seção 7, "habilidade").
2. Renovação de contrato com pedido de aumento não existe no protótipo: os salários seguem a Força a cada temporada.
3. A estratégia "formador" agressiva, que gasta o caixa em salários, leva à falência e à demissão quando a regra das 12 semanas no vermelho está ligada. É o comportamento desejado, mas vale conferir a experiência no jogo real.

## 7. Carreira do técnico

### Reputação e rendimento (alavanca B)

- Todo técnico, humano ou da IA, tem **reputação de 0 a 100**, numa escala única para o mundo todo.
- Cada clube "pede" uma reputação conforme o seu prestígio: `(prestígio − 40) × 2 + 5`, entre 5 e 97. Um clube do meio da Série D pede cerca de 15; um grande da elite, mais de 90.
- **O time rende +6% a cada 15 pontos que o técnico tem acima do que o clube pede**, e −6% a cada 15 abaixo, com limite de ±12%. O limite vale para este bônus de reputação; o que o jogador ganha escalando e escolhendo bem a tática vem do próprio motor e entra por cima. Um técnico bom demais para o clube faz o time jogar acima do orçamento; é assim que se sobe.
- Quando o clube cresce, passa a pedir mais, e a vantagem diminui sozinha.

### Como a reputação muda (fim de temporada)

| Evento | Efeito |
|---|---|
| Posição final contra a esperada | até ±25, proporcional à diferença |
| Título da liga | +6 |
| Acesso | +5 |
| Copa Nacional | +4 |
| Título continental | +8 |
| Rebaixamento | −6 |
| Demissão | −5 |
| Âncora | 10% de volta em direção ao nível do clube atual |
| Sem clube | −2 por temporada |

A posição esperada é a ordem de prestígio do clube dentro da divisão no início da temporada.

### Confiança da diretoria e demissão

- Confiança de 0 a 100, começa em 50 a cada temporada.
- A cada jogo de liga: `confiança += 3 × (pontos ganhos − pontos esperados)`, com `pontos esperados = 2,0 − 1,3 × posição esperada`, da posição 0 (favorito) a 1 (último).
- **Demissão**: confiança abaixo de 15 por 3 rodadas seguidas, depois da 8ª rodada e até 4 rodadas antes do fim. Ou 12 semanas com o caixa no vermelho.
- No fim da temporada, o clube da IA cujo técnico está 8 pontos ou mais abaixo do nível pedido troca de técnico com 15% de chance.

### Clássicos (Fase 17)

- Clubes da mesma cidade são todos rivais entre si. Quem está sozinho na cidade forma par com o vizinho de força no estado; se não houver, na região e, por fim, no país. Todo clube tem ao menos um rival. A lista sai dos dados do jogo: editar a cidade de um time não muda os clássicos dele.
- Em jogo de liga, vencer um clássico rende **4 pontos de confiança a mais**, e perder custa 4 a mais. Empate não muda nada. Vale para todos os clubes, também os da IA.
- Com o peso em 0 e em 4, a economia fica igual: em seis sementes de seis temporadas, a Força média da divisão 2 variou 1,87 e 1,36. Como ela balança até 3 pontos de uma sorte para outra, a meta de 2,5 passou a valer na média de três sementes.

### Convites

- Clube com vaga procura o técnico de maior reputação entre os sem clube e os empregados em clubes ao menos 5 pontos menores, desde que ele tenha no mínimo o nível pedido menos 8 (empregado) ou menos 12 (sem clube).
- Clubes grandes com técnico abaixo do nível também vão atrás de quem se destaca em clube menor.
- O convite aceito abre vaga no clube antigo, e a roda gira.
- O humano escolhe aceitar ou não. Demitido, recebe proposta do clube mais forte que aceite a sua reputação.

### Sala de troféus

Histórico de temporadas, títulos, acessos, maior goleada, artilheiros.

**Conquistas e recordes (Fase 17).** O livro de recordes soma os campeões de todas as competições e guarda as cinco maiores goleadas e os cinco maiores artilheiros de uma temporada, só da pirâmide do técnico. O retrospecto conta tudo o que o técnico jogou, com os clássicos à parte, a maior vitória e a pior derrota. As 14 conquistas saem do histórico e do retrospecto; nenhuma dá vantagem no jogo.

### Desafio da semana (Fase 17)

Uma temporada curta do Modo Clássico, com o mesmo clube da 4ª divisão e a mesma sorte para todos. A semente sai da semana ISO em UTC, que vira na segunda-feira; não há servidor. As edições do aparelho não entram, para o começo ser igual em todos. **Nota**: pontos da liga, mais 10 pelo acesso e mais 10 pelo título; demissão zera. Pode recomeçar quantas vezes quiser: fica a melhor nota.

### Calibragem da carreira

**Simulada em 10/12/2026** com `tools/calibragem/mundo_futebol.py`: 292 clubes de 10 países, com todas as regras acima.

| Métrica do mundo (só IA, 20 temporadas) | Meta | Resultado |
|---|---|---|
| Clubes que trocam de técnico por temporada | 10% a 20% | 17% |
| Permanência média no cargo | 2 a 5 temporadas | 3,3 |
| Convites aceitos por técnicos empregados | movimento constante | 38 por temporada |
| Reputação média por nível | crescente com o nível | elite 85 · Série B 63 · Série C 44 · Série D 30 |
| Efeito do técnico no rendimento | desvio de 3% a 5% | média +3,6%, desvio 3,7% |

Em 50 temporadas a reputação média sobe de 57 para 63 nas dez primeiras e estabiliza (65 na 50ª); o efeito médio no rendimento fica em +3,5%.

### Calibragem da carreira no motor do jogo (Fase 4)

**Medida em 10/12/2026** com `npm run calibrar` (`tests/calibragem/carreira.test.ts`): o motor em TypeScript, 64 clubes do Brasil, 10 temporadas, todos com a IA, com reputação, confiança, demissões, trocas de fim de temporada e convites.

| Métrica | Meta | Resultado (semente 77; outras duas sementes entre parênteses) |
|---|---|---|
| Clubes que trocam de técnico por temporada | 10% a 20% | 18% (20%, 23%) |
| Permanência média no cargo, estimada como 1 ÷ taxa de troca | 2 a 5 temporadas | 5,7 (4,9; 4,4). O protótipo mede só os períodos já terminados, que puxam a média para baixo; as duas medidas não se comparam direto |
| Reputação média por divisão | crescente | A 82 · B 62 · C 48 · D 29 (protótipo: 85 · 63 · 44 · 30) |
| Efeito do técnico no rendimento | desvio de 3% a 5% | média +3,7%, desvio 5,0% |

O que mudou em relação ao protótipo: a chance de um clube grande ir atrás de um técnico em destaque num clube menor caiu de **35% para 20%** por temporada. Com 35%, num país só, a troca passava de 24% dos clubes por temporada. A calibragem será refeita na Fase 5, com os dez países.

Outras regras que o protótipo não detalhava e o jogo precisou definir:

- **Demissão por caixa**: acontece quando o caixa cruza as 12 semanas no vermelho (uma data pode fechar mais de uma semana).
- **Convites ao humano empregado**: chegam na virada da temporada e valem até a primeira rodada; aceitar abre vaga no clube antigo, que contrata um técnico da IA na hora.
- **Humano demitido**: recebe até 3 convites dos clubes mais fortes que aceitam a reputação dele; recusando ou esperando, a rodada corre sem ele e chegam convites novos.
- **Veredito da diretoria no fim da temporada**: objetivo de título exige ser campeão; acesso exige subir; meio de tabela exige terminar até 2 posições abaixo da metade sem cair; permanência exige não cair.

### Quanto valem as decisões do jogador

**Decisão do dono do projeto (10/12/2026): caminho A.** As decisões táticas pesam mais, e o jogo não tem modos fácil, normal ou difícil. O ajuste fino fica para depois, com o jogo na mão.

Medido com `tatica_futebol.py` (tática), `intervalo_futebol.py` (intervalo) e `mundo_futebol.py condutas` (rodízio e mercado, 15 temporadas no mundo completo):

| Decisão | Quanto rende | Observação |
|---|---|---|
| Formação e postura a cada jogo, conhecendo o estilo do adversário | **+2,3% a +3,0%** de Força (+2,6 a +3,1 pontos em 30 rodadas) | favorito +3,0%, meio de tabela +2,3%, ameaçado +2,6% |
| Rodízio do elenco (poupar titulares cansados no meio de semana) | +0,4% (+0,45 ponto) | prestígio do clube +1,1 em 15 temporadas |
| Mercado agressivo (gastar o caixa em reforços) | +0,7% (+0,83 ponto) | prestígio +1,2, mas 20 vezes mais temporadas no vermelho |
| Mexer na postura no intervalo conforme o placar | cerca de 0 (+0,1 ponto na melhor regra) | a postura certa não depende do placar |
| Substituições, com a regra de cansaço (seção 4.4b) | +0,3% a +1% (0,3 a 1,2 ponto) | depende da qualidade do banco |
| **Soma** | **+3,5% a +4%** | |

Como a tática chegou a esse valor:

- Antes: +1,1% a +1,9%, quase sempre com três zagueiros e postura ofensiva.
- Posturas mais fortes, sozinhas: +1,6% a +2,5%, ainda com uma escolha dominante.
- Encaixe entre posturas mais técnicos da IA com estilo próprio: +2,5% a +3,2%, mas com o 3-5-2 escolhido em mais de três quartos dos jogos. Parte desse ganho era só "usar sempre o 3-5-2", não decisão de jogo a jogo.
- Corrigindo a curva do meio (o 3-5-2 deixa de dominar), o valor caiu para +1,4% a +2,0%.
- **Valores adotados**: curva corrigida e encaixe mais forte (1,18 · 1,50 · 1,28): **+2,3% a +3,0%**, com três formações em uso e as três posturas (em 30 rodadas, o time de meio de tabela escolhe retranca 2 vezes, equilibrada 18 e ofensiva 10).

### Carreira de um humano

Começando no 8º clube da Série D, 20 temporadas, **20 carreiras por linha** (`python3 mundo_futebol.py carreira 20 20`). "Habilidade" é quanto as decisões do jogador rendem acima de um técnico médio da IA; o humano negocia no mercado como a IA.

| Modo | Habilidade | Chega a uma primeira divisão de elite | Título de liga de elite | Título continental | Nível do clube após 10 e 20 temporadas |
|---|---|---|---|---|---|
| Fiel ao clube | +0% | 0 de 20 | 0 | 0 | Série D e entre D e C |
| Fiel ao clube | +1,5% | 3 de 20 | 1 | 1 | entre D e C, depois Série C |
| Fiel ao clube | +3% | 7 de 20, temporada 17 | 2 | 0 | Série C e Série B |
| Fiel ao clube | +6% | 17 de 20, temporada 11 | 8, temporada 18 | 5 | Série B e quase Série A |
| Aceita convites | +0% | 4 de 20, temporada 16 | 1 | 1 | Série D e entre C e B |
| Aceita convites | +1,5% | 5 de 20, temporada 10 | 3 | 0 | Série C e entre C e B |
| Aceita convites | +3% | 8 de 20, temporada 10 | 6, temporada 12 | 2 | entre C e B, depois Série B |
| Aceita convites | +6% | 18 de 20, temporada 8 | 11, temporada 13 | 8 | Série A e Série A |
| **Fiel ao clube** | **+4%** (soma medida das decisões) | 10 de 20, temporada 15 | 1 | 1 | Série C e Série B |
| **Aceita convites** | **+4%** | 15 de 20, temporada 10 | 7, temporada 12 | 3 | Série B e entre B e A |

Leitura:

- **Com as decisões valendo cerca de +4%, a carreira funciona**: quem aceita convites chega a uma primeira divisão de elite em 15 de 20 carreiras, por volta da 10ª temporada, e um terço ganha um título de elite em 20 temporadas. (Linhas de +4% refeitas com a tática final.)
- Ficar no mesmo clube é o desafio longo: 10 de 20 chegam à elite, na 15ª temporada.
- Sem acertar nada acima da IA (+0%), o jogador fica entre a Série D e a C. O jogo não dá a subida de graça.
- Aumentar o efeito da reputação de 6% para 9% não mudou o quadro; o que pesa são as decisões.

**Pontos abertos para a segunda conferência:**

1. Reproduzir o valor de cada decisão com o motor real e um jogador de verdade. O +4% é a soma de medições separadas; elas podem não se somar por inteiro.
2. As linhas de +0% a +6% (sem negrito) foram simuladas antes do último ajuste da tática; as de +4% já usam os valores finais.
3. A reputação média do mundo estabiliza em torno de 65, não de 50; o efeito médio do técnico é +3,6%, não zero.
4. Substituições: regra de cansaço definida (seção 4.4b); medir no motor real.

### A escada do futebol

A subida tem dois eixos, e o técnico pode avançar por qualquer um:

1. **Com o clube**: levar o time da Série D à Série A por acesso, e daí às copas continentais.
2. **Por convite**: trocar de clube conforme a reputação cresce.

| Degrau | Onde | Reputação típica |
|---|---|---|
| 1 | Série D do Brasil (início clássico) | 0 a 15 |
| 2 | Série C | 15 a 30 |
| 3 | Série B; primeira divisão de Uruguai, Chile e Colômbia | 30 a 45 |
| 4 | Segunda divisão das ligas europeias; times menores da Série A e da Argentina | 45 a 60 |
| 5 | Meio de tabela da Série A e das grandes ligas europeias; grandes da Argentina e de Portugal | 60 a 78 |
| 6 | **Elite mundial**: os grandes da Série A do Brasil e os grandes de Inglaterra, Espanha, Itália e Alemanha | 78 a 100 |

A **elite mundial** não é só europeia: os grandes da Série A do Brasil têm o mesmo status, a mesma faixa de Força e o mesmo prestígio dos grandes da Europa (doc 03, seção 1). Dá para fazer a carreira inteira no Brasil e chegar ao topo, e a Taça dos Dois Mundos é um confronto de iguais.

Quem começa em outro país entra na última divisão daquele país, no degrau correspondente.

## 8. Vários técnicos no mesmo aparelho

Até 4 humanos. Antes de cada rodada, o jogo passa por cada técnico para a escalação ("Passe o aparelho para Fulano"). A rodada ao vivo é uma só, com os jogos de todos destacados. No intervalo, cada um ajusta o seu.

Regras para os casos que geram dúvida:

| Situação | Regra |
|---|---|
| Ordem | Fixa durante a temporada, na ordem de cadastro. A cada rodada, quem começou passa para o fim da fila |
| Dois humanos se enfrentam | Cada um escala sem ver a escalação do outro; o estilo do adversário aparece como "Técnico humano" |
| Humanos em divisões diferentes | Todos os jogos correm no mesmo relógio; a tela tem uma aba por divisão com humano, e o jogo troca de aba sozinho quando sai gol no jogo de um deles |
| Copa no meio de semana | Só passam pela escalação os técnicos que ainda estão na copa |
| Pausa durante a rodada | Qualquer técnico pode pedir; só ele mexe no time, os outros esperam |
| Mercado | Propostas entre humanos são resolvidas na vez de quem recebe |
| Leilão (Fase 10) | cada técnico tem o próprio leilão, no começo da vez dele e antes da escalação, com jogadores diferentes. Humanos não disputam o mesmo jogador |
| Um humano é demitido | Recebe as ofertas de clubes na própria vez; se recusar todas, fica uma rodada sem time e escolhe de novo |
| Um humano desiste | O time passa para um técnico da IA; o save continua |
| Modo Clássico e gridiron | Mesmas regras. No gridiron, a passagem acontece também antes do draft, na ordem das escolhas |
| Convites | Dois humanos nunca recebem convite do mesmo clube na mesma virada de temporada |

**Como ficou no jogo (Fase 4)**:

- A fila de quem escala gira a cada data: quem começou passa para o fim. Técnicos sem clube vêm por último, para decidir os convites.
- O JOGAR de cada técnico passa o aparelho para o próximo ("Passe o aparelho para Fulano"); o último começa a rodada ao vivo.
- Na rodada ao vivo, o jogo em destaque é o do primeiro da fila; os jogos dos outros técnicos humanos aparecem no alto da lista, destacados, mesmo de outras divisões. **Simplificação**: não há troca automática de aba quando sai gol no jogo de outro humano; a lista já mostra todos.
- No intervalo e na pausa, cada técnico mexe no próprio time, um de cada vez ("vez de Fulano").
- Recados da semana e convites são de cada técnico; o mercado mostra a cada um os próprios jogadores à venda e propostas.

## 9. Fim de temporada

Sequência de telas: classificação final → acessos e rebaixamentos → premiações → artilheiros e seleção do campeonato → evolução e aposentadorias do elenco → renovações de contrato → convites para o técnico → objetivo da nova temporada.
