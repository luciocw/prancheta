# 06 · Interface e experiência

Primeiro o celular em pé (360–430 px de largura); depois tablet e desktop. Tudo alcançável com o polegar, alvos de toque de no mínimo 44 px.

## 1. Estrutura de navegação

```
Abertura
 ├─ Continuar
 ├─ Novo jogo ──► esporte ► modo (Mundo ou Clássico) ► país ou nº de divisões ► técnicos ► sorteio do time
 ├─ Carregar
 ├─ Editor de times
 └─ Opções

Jogo (barra inferior única: Início · Elenco · [AVANÇAR] · Mercado · Tabela)
 ├─ Início       (próximo jogo, situação, recados)
 │   ├─ cartão Próximo jogo ──► Elenco (futebol) ou Plano de jogo (gridiron)
 │   └─ cartão Situação ──► Clube (caixa, banco, estádio, carreira, troféus)
 ├─ Elenco       (escalação, tática, jogador)
 ├─ Mercado      (comprar, vender, propostas; no gridiron, "em breve" até a Fase B)
 └─ Tabela       (liga, copas, outros países)

O botão do meio (JOGAR, AVANÇAR ou FIM DE TEMPORADA) é o único jeito de fazer o jogo andar.
Rodada ao vivo, fim de temporada e novo jogo: tela cheia, com o botão fixo no rodapé.
```

**Redesenho, Fase A (dezembro de 2026).** Depois de jogar, o dono do projeto achou o jogo pesado de ver e precisava rolar a tela para achar o botão de continuar. A navegação ficou assim:

- **Uma barra só**, embaixo, com quatro abas e o botão de avançar largo no centro. Sumiu a barra separada do JOGAR. Escalação inválida vira um ponto vermelho no botão (que leva ao Elenco) e um aviso no cartão do próximo jogo.
- **Cabeçalho de uma linha**: escudo ou capacete, nome do time e semana.
- **Clube** deixou de ser aba: abre pelo cartão Situação do Início. No gridiron, o **Plano de jogo** também saiu da barra e abre pelo cartão do próximo jogo.
- **Regra de ouro**: o botão de avançar mora sempre no mesmo lugar (rodapé) e nada essencial fica abaixo da dobra num celular de 390 × 844. O teste `tests/e2e/tela-leve.spec.ts` confere isso nos dois esportes.

No desktop (a partir de 1024 px) a barra inferior vira lateral esquerda, com o botão de avançar fixo no pé da lateral.

## 2. Telas

### Abertura

Fundo Gramado escuro com linhas de campo em giz. Logo empilhado. "Continuar" é o botão principal quando existe save. Rodapé com versão.

### Sorteio do time

Momento de teatro: os escudos passam como bobina de caça-níquel e param no seu time. Mostra nome, cidade, divisão, estádio e o objetivo da diretoria. Botão "Assumir o cargo".

### Início (antes Escritório)

Uma manchete e no máximo três cartões leves (Fase A do redesenho):

- **Manchete**: resultado da última rodada ou notícia principal (só no futebol).
- **Próximo jogo**: adversário, mando, competição e posição, últimos resultados e o **estilo do técnico adversário** ("Técnico Retranqueiro · 5-3-2", doc 02, seção 4.1). Embaixo, a sua escalação ("Seu time: 4-4-2 · Equilibrada · Mudar") ou, se houver desfalque, o aviso em vermelho com "Acertar". No gridiron, os pontos fortes do adversário e o seu plano de jogo ("Seu plano: Aéreo · Blitz · Mudar").
- **Situação** (o cartão inteiro abre o Clube): posição e pontos (no gridiron, campanha V-D), divisão e temporada, caixa, confiança da diretoria (no gridiron, folha e teto), objetivo e técnico.
- **Recados com ação** (no máximo 3), só quando há: "Fulano está fora por 3 semanas · Trocar", "Proposta por Fulano · Ver", convite, dica do auxiliar, relatório da entressafra no gridiron.
- O elenco inteiro saiu do Início: está na aba Elenco.

### Elenco

- Topo: formação (seletor), postura (3 botões), botão **Melhor escalação**.
- Lista enxuta, uma linha por jogador, agrupada em Titulares, Banco e Fora: posição, nome, idade, Força, barra de condição, ícones de situação. Tocar num jogador e depois em outro troca os dois.
- Campo em miniatura recolhido em "Ver o time em campo".
- Jogador indisponível escalado: aviso em vermelho e o botão JOGAR fica bloqueado com explicação.
- Tocar e segurar abre a **ficha do jogador**: dados, contrato, histórico na temporada, ações (renovar, pôr à venda, dispensar).

### Rodada ao vivo (a tela mais importante)

Fundo Gramado escuro, tela cheia. **Desde a Fase A do redesenho:** o seu jogo fica fixo no alto (relógio, escudos e placar grande; no gridiron, também a faixa de campo), com os lances logo abaixo. Os outros jogos ficam recolhidos em "Ver outros jogos (N)", com a sua divisão primeiro, e a classificação ao vivo em "Classificação ao vivo". O rodapé fixo tem as velocidades e o "pular" enquanto a bola rola, e o "Concluir" no fim. O intervalo abre sozinho como folha que sobe de baixo (substituições e postura; no gridiron, o plano), com o "Segundo tempo" sempre à vista no pé da folha. O texto abaixo descreve a versão anterior e vale no que não conflita.

- **Topo**: relógio grande em Plex Mono ("37'"), nome da competição e rodada, controle de velocidade (1×, 2×, 4×, pular). **4× é o padrão.**
- **Todas as divisões do país numa tela só** (duas colunas no desktop), e a copa do dia quando o jogo é de copa. Uma linha por jogo: escudos, placar em amarelo e o último lance que importa (gol ou cartão vermelho, com autor e minuto). Seu jogo tem contorno amarelo. Quando sai gol, a linha pisca e o número vira.
- **Classificação ao vivo** em gaveta que sobe de baixo: mostra a tabela "se a rodada acabasse agora", com setinhas de quem subiu e desceu.
- **Intervalo**: o relógio para em 45'. Painel com substituições e mudança de tática. Botão "Segundo tempo". Com vários técnicos, cada um confirma.
- **Sem pausa**: substituições e tática só no intervalo, para a rodada andar rápido.
- **Fim**: resumo com placar, público, renda e melhor em campo. Botão "Ver rodada completa".

Duração-alvo em 1×: 70 segundos por jogo de futebol. Em 4×, menos de 20 segundos.

### Tabela

Abas: Liga, Copa, Continental, Artilharia, Outros.

- Liga: **todas as divisões do país lado a lado** (duas colunas no desktop, uma no celular), em versão enxuta: P, J, V, E, D, SG. Zonas de acesso e rebaixamento com faixa lateral colorida e legenda. Seu time em negrito com fundo Papel claro.
- Copa: chaveamento rolável na horizontal.
- Outros: seletor de país; as divisões dele aparecem juntas, como na Liga.
- **No Modo Clássico**: as abas são Liga, Grande Copa, Artilharia e Divisões (seletor da 1ª à 4ª ou à 8ª). Não há aba Continental.

### Mercado

Abas: Disponíveis, Meus à venda, Propostas.

- Filtros por posição e preço máximo, e ordenação por Força, preço ou idade, em **botões-pílula** (desde a Fase A do redesenho; antes eram listas de seleção).
- Linha do jogador: posição, nome, idade, Força, clube, preço pedido, salário pedido.
- Ao tocar: folha de proposta com dois campos (valor e salário), mostrando o saldo depois da compra e o impacto na folha. Resposta na hora: aceito, recusado com motivo, ou contraproposta.

### Clube

Subtelas em lista:

- **Caixa**: saldo, gráfico de barras das últimas 10 semanas, extrato por categoria.
- **Banco**: limite, saldo devedor, juros da semana, botões pegar e pagar.
- **Estádio**: capacidade, preço do ingresso (com sugerido), último público, botão ampliar com custo e prazo.
- **Estrutura**: nível do centro de treinamento e da base, efeito nos juvenis, botão investir.
- **Diretoria**: objetivo, barra de confiança, frase de humor da diretoria.
- **Carreira**: reputação, histórico de clubes, sala de troféus.

### Fim de temporada

Sequência de folhas que se passam com um toque, como virar página (ver `02-futebol-jogabilidade.md`, seção 9). Título conquistado ganha tela própria com manchete de jornal e chuva de papel picado. **Desde a Fase A do redesenho**, um passo por tela com "Próximo" fixo no rodapé: no futebol, Resumo do seu time → Como ficou o país (campeões, quem sobe e quem cai) → Carreira; no gridiron, Resumo → Campeões → Entressafra (calouros, importados, saídas, saldo) → Convites (só quando há).

### Editor de times

Primeiro o esporte (Futebol ou Futebol americano), depois a lista por país (no gridiron, por liga) e divisão. Ao abrir um time: nome, sigla, cidade, cores (paleta de 16), formato e padrão do escudo (no gridiron, o capacete sai das duas cores e não há escudo), com prévia ao vivo. Cada esporte tem o seu pacote de edições. Exportar e importar pacote em arquivo. Aviso claro: "As edições valem para novos jogos." **Compartilhar**: "Gerar link" cria um link com as edições comprimidas dentro dele (nada passa por servidor); quem abre vê os times recebidos e escolhe "Usar estes times" ou "Agora não". Também aceita o link ou o código colado. O jogo não mantém galeria de pacotes (doc 09).

### Opções

Som, velocidade padrão da rodada, tema (claro, escuro, automático), idioma, salvar e exportar save, apagar dados.

## 3. Diferenças no gridiron

- Elenco: 24 titulares em três grupos recolhíveis (Ataque, Defesa, Especiais). O campo em miniatura mostra a formação ofensiva; um botão alterna para a defensiva.
- O bloco de tática vira **Plano de jogo** com as quatro decisões do documento 04.
- Rodada ao vivo: relógio em quartos; seu jogo ganha uma faixa de campo de 100 jardas com a bola, a descida e a distância.
- Tabela: colunas V, D, %, PF, PC; conferências e divisões como abas; chave de playoffs.
- Clube: indicador de teto salarial nas ligas que têm.

### Telas próprias do gridiron

**Pré-jogo (no Início).** Além do que o futebol mostra, o cartão do adversário traz o ponto forte do ataque dele ("Ataque aéreo"), o ponto forte da defesa ("Fecha a corrida") e o plano preferido do técnico. É o que orienta o Plano de jogo.

**Plano de jogo.** Quatro linhas, uma por decisão, cada uma com botões de escolha única (segmentado). Embaixo, uma frase que resume o efeito: "Você vai passar mais e arriscar na 4ª descida." Sem números de porcentagem na tela.

**Teto salarial** (Liga Nacional e Primavera). Barra fixa no alto de Elenco e de Mercado: folha atual, teto e espaço livre, em milhões. Fica em Vermelho caneta quando o espaço é menor que o salário mínimo. Ao tentar contratar acima do teto, o botão fica desligado e a frase diz quanto falta.

**Draft** (Liga Nacional, na entressafra). Três partes numa tela só:

1. Faixa do alto: rodada, número da escolha e de quem é a vez. Quando é a vez da IA, as escolhas correm sozinhas, uma por segundo, com botão "Pular até a minha vez".
2. Lista de calouros, filtrável por posição: nome, posição, idade e Força em faixa ("70–78"). Tocar abre a ficha.
3. Rodapé com "Minhas necessidades" (as três posições mais fracas do elenco) e o botão principal "Escolher". O botão "Melhor disponível" escolhe pelo jogador.

Ao fim, resumo com as sete escolhas e os contratos de calouro.

**Mercado livre** (entressafra). Lista de jogadores sem contrato com Força, idade, salário pedido e anos. Filtro por posição e por "cabe no teto". Cada rodada do mercado é um toque em "Avançar": a IA contrata, os pedidos de quem sobrou caem 10%. São 4 rodadas.

**Importados** (ligas fora dos EUA). Aba dentro de Mercado: vagas usadas e totais ("2 de 3"), lista de importados disponíveis com salário de um ano. Quem acabou de subir de divisão vê as 2 vagas extras marcadas "Reforço de acesso".

**Peneira** (ligas fora dos EUA). Tela de uma folha no começo da entressafra: os 5 calouros locais, com Força em faixa, e botões "Ficar" ou "Dispensar" em cada um.

**Playoffs.** Aba da Tabela com a chave: duas colunas (uma por conferência), final no meio. O caminho do seu time fica destacado em Gramado. Na Liga Nacional, a aba "Corrida" mostra as sete vagas de cada conferência durante a temporada regular.

**Lesões.** Recado no Início e marca na escalação. O substituto entra sozinho; o jogador pode trocar. Lesionado até o fim da temporada sai da lista de relacionados e abre vaga para promover alguém do esquadrão de treino.

**Como ficou na Fase 8.** O gridiron usa o mesmo estilo enxuto do futebol revisto: Escritório como quadro geral (meu time com campanha V-D, Força e reputação; próximo adversário com ponto forte do ataque e da defesa; caixa e folha com o teto ou o limite da liga; elenco inteiro numa tabela), Elenco em três grupos (Ataque, Defesa, Especiais; titulares em negrito), aba **Plano** com as quatro decisões e a frase de efeito, Tabela com os grupos lado a lado (V, D, %, PF, PC), os classificados marcados e o mata-mata em lista, Clube com finanças, a escada e o histórico. A rodada ao vivo mostra o placar grande, a faixa de 100 jardas com a última campanha e os lances, e os outros jogos da divisão; o plano muda no intervalo. Os times usam **capacetes gerados** a partir das duas cores. Atalhos: Q, E, P, T, C, J e ? (na Fase A do redesenho viraram I, E, M, T, J, O e ?; ver seção 5). Draft, mercado livre, importados e peneira são automáticos nesta versão (doc 04, seção 6).

**Carreira.** A escada aparece desenhada como degraus (as três divisões do Brasil e as outras cinco ligas), com o degrau atual marcado e a reputação na liga atual.

## 3b. Esboços de tela (celular em pé)

Referência de composição, não de acabamento. Largura de 360 a 430 px.

```
ESCRITÓRIO                          RODADA AO VIVO
┌──────────────────────────────┐    ┌──────────────────────────────┐
│ ▣ Oeste Catarinense   Sem 12 │    │  67'      Série D · Rodada 12│
│   Série D · 6º · R$ 412 mil  │    │  1×  2×  4×  ▶▶   ‖ Pausa    │
├──────────────────────────────┤    ├──────────────────────────────┤
│ MANCHETE                     │    │  ▣ OESTE CAT.  2  1  SERRA ▣ │
│ Oeste vence fora e encosta   │    │  Dudu 12' · Tico 58'         │
├──────────────────────────────┤    │               Braga 40'  ▮am │
│ PRÓXIMO JOGO          casa   │    ├──────────────────────────────┤
│ ▣ Oeste  ×  Vale do Sul ▣    │    │  Litoral       0  0  Planalto│
│ 6º ●●○●●      9º ○●○○●       │    │  Fronteira     1  3  Capital │
│ Técnico: Retranqueiro · 5-3-2│    │ ▸União         1  0  Missões │
├──────────────────────────────┤    │  Colônia       2  2  Vinhedo │
│ RECADOS                      │    │  …                           │
│ ✚ Tico fora por 2 semanas  › │    ├──────────────────────────────┤
│ $ Proposta por Dudu        › │    │ ▲ Classificação ao vivo      │
├──────────────────────────────┤    │  5º Oeste Cat.   21  ▲1      │
│ 5º Litoral        20         │    │  6º Litoral      20  ▼1      │
│ 6º OESTE CAT.     18         │    └──────────────────────────────┘
│ 7º Missões        17         │
├──────────────────────────────┤    ELENCO
│        [   JOGAR   ]         │    ┌──────────────────────────────┐
├──────────────────────────────┤    │ Formação 4-4-2 ▾  Postura ▾  │
│ Escrit Elenco Tabela Merc Clu│    │ ┌──────────────────────────┐ │
└──────────────────────────────┘    │ │      A9      A11         │ │
                                    │ │  M7   M8   M5   M10      │ │
MERCADO                             │ │  D2   D3   D4   D6       │ │
┌──────────────────────────────┐    │ │          G1              │ │
│ Comprar | Vender | Propostas │    │ └──────────────────────────┘ │
│ Posição ▾  Até R$ ▾  Idade ▾ │    │ [ Melhor escalação ]         │
├──────────────────────────────┤    ├──────────────────────────────┤
│ A  Nando Prates   24a   F 58 │    │ G  1 Saulo       F 52  ▮▮▮▮▯ │
│    Vale do Sul     R$ 180 mil│    │ D  2 Lauro       F 49  ▮▮▮▯▯ │
│ M  Ivo Rangel     29a   F 56 │    │ D  3 Breno       F 51  ▮▮▮▮▮ │
│    Capital         R$ 120 mil│    │ …                            │
│ …                            │    │ BANCO                        │
├──────────────────────────────┤    │ A 14 Caíque      F 47  ▮▮▮▮▮ │
│ Caixa R$ 412 mil · Folha 61% │    └──────────────────────────────┘
└──────────────────────────────┘

PLANO DE JOGO (gridiron)            DRAFT (gridiron)
┌──────────────────────────────┐    ┌──────────────────────────────┐
│ Adversário: ataque aéreo,    │    │ Rodada 1 · Escolha 12 · SUA  │
│ fecha a corrida              │    │ Teto livre: $ 14,2 mi        │
├──────────────────────────────┤    ├──────────────────────────────┤
│ Ataque                       │    │ Todos QB RB WR TE OL DL LB DB│
│ [Terrestre][Equilib.][Aéreo] │    ├──────────────────────────────┤
│ Defesa                       │    │ QB  Wade Harper   22a  74–82 │
│ [Corrida][Equil.][Passe][Bl.]│    │ DL  Otis Vaughn   21a  73–81 │
│ 4ª descida                   │    │ WR  Zane Brooks   22a  72–80 │
│ [Conserv.][Normal][Agress.]  │    │ …                            │
│ Ritmo                        │    ├──────────────────────────────┤
│ [Gastar][Normal][Acelerar]   │    │ Você precisa de: OL · DB · LB│
├──────────────────────────────┤    │ [Melhor disponível][Escolher]│
│ Você vai passar mais e       │    └──────────────────────────────┘
│ arriscar na 4ª descida.      │
└──────────────────────────────┘
```

(Nomes de times e jogadores nos esboços são exemplos gerados, sem relação com pessoas ou clubes reais.)

## 4. Padrões de interação

- **Um botão principal por tela**, sempre em Gramado, sempre no mesmo lugar (rodapé).
- Ações destrutivas (dispensar, vender, apagar save) pedem confirmação com o custo escrito.
- Nada de tutorial em janelas. Na primeira semana, o Início traz recados do "auxiliar técnico" apontando o que fazer, um por vez.
- Números sempre com sinal e cor quando são variação (+3, −120k).
- Estado vazio sempre com frase e próxima ação ("Nenhuma proposta por enquanto. Coloque alguém à venda.").
- Salvamento automático depois de cada rodada e a cada mudança de tela importante. O jogador nunca perde mais que uma rodada.

## 5. Acessibilidade

- Contraste mínimo 4,5:1 para texto. Conferir Tinta suave sobre Papel e amarelo sobre Gramado.
- Cor nunca é o único sinal: zonas da tabela têm legenda; resultado tem letra.
- Tamanho de fonte respeita o ajuste do sistema; layout testado em 130%.
- Navegação completa por teclado no desktop: setas na lista, Enter abre, Espaço joga a rodada.
- Atalhos de uma tecla no desktop (a letra aparece ao lado de cada aba; **?** mostra a lista), iguais nos dois esportes desde a Fase A do redesenho: **I** Início, **E** Elenco, **M** Mercado, **T** Tabela, **J** ou **Espaço** avança (jogar, avançar a semana ou ir ao fim de temporada), **O** Opções. Não há mais P (Plano) nem C (Clube): os dois abrem pelos cartões do Início. Na rodada: **1**, **2** e **4** mudam a velocidade, **P** pula até o intervalo ou o fim, **Espaço** ou **Enter** concluem.
- Leitor de tela: gols anunciados em região viva; escudos com texto alternativo.
- Opção de reduzir movimento desliga piscadas e viradas de placar.

**Conferido na Fase 6:** contraste dos tokens ajustado (vermelho de derrota e alerta mais escuros no tema claro; link e destaque próprios no tema escuro; ver doc 05); layout em 130% sem cortes nas telas principais; teclado com Espaço para jogar e setas para andar nas listas; gols e placar em região viva; escudos com rótulo; Opções com "menos movimento" (e o ajuste do sistema também vale).

## 6. Desempenho

- Primeira carga abaixo de 300 kB comprimidos (sem contar fontes).
- Simulação fora da thread principal, para a rodada nunca engasgar.
- Funciona 100% offline depois da primeira visita.
- Simular uma semana inteira de todos os países em menos de 300 ms num celular intermediário.
