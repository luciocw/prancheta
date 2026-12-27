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

Jogo (mesa única)
 ├─ Mesa         (sempre montada: recados, próximo jogo, tática e elenco)
 ├─ Tabela       (janela por cima da mesa: liga, copas, outros países)
 ├─ Mercado      (janela: comprar, vender, propostas)
 ├─ Leilão       (janela aberta pelo aviso na mesa)
 ├─ Clube        (janela: caixa, banco, estádio, carreira, troféus)
 └─ Ficha        (janela do jogador)

Topo nas cores do clube, menu e botão "JOGAR" sempre visíveis; só o meio rola.
Rodada ao vivo: tela cheia, sem menu.
```

As janelas têm barra de título e botão de fechar (Esc também fecha). A partir de 900 px, a mesa tem duas colunas: elenco à esquerda; recados, adversário, tática, dados do clube e classificação à direita.

## 2. Telas

### Abertura

Fundo Gramado escuro com linhas de campo em giz. Logo empilhado. "Continuar" é o botão principal quando existe save. Rodapé com versão.

### Sorteio do time

Momento de teatro: os escudos passam como bobina de caça-níquel e param no seu time. Mostra nome, cidade, divisão, estádio e o objetivo da diretoria. Botão "Assumir o cargo".

### Mesa

Escritório e Elenco numa tela só, para jogar rápido (decisão do dono do projeto em dezembro de 2026, depois do protótipo em `prototipos/mesa/`):

- **Topo**: nome do clube, divisão, posição, técnico, semana e caixa, nas cores do clube.
- **Manchete** do último jogo e **recados** (no máximo 3), só quando há.
- **Próximo jogo**: adversário na faixa dele, mando, competição, posição, Força dos dois times, estilo e formação do técnico, últimos resultados.
- **Tática**: formação, postura (3 botões) e **Melhor escalação**.
- **Elenco**, uma linha por jogador: posição, nome, país, físico, Força e salário (no desktop, também idade e gols). Titulares nas cores do clube, banco e fora da lista em papel. Tocar num jogador e depois em outro troca os dois; a seta (ou o `$`, se ele está à venda) abre a **ficha**.
- Campo em miniatura recolhido em "Ver o time em campo".
- Indisponível escalado: linha em vermelho, aviso no alto da lista e JOGAR bloqueado com explicação.
- **Dados do clube**: temporada, últimos jogos, folha, confiança, estádio e objetivo.

### Rodada ao vivo (a tela mais importante)

Fundo Gramado escuro, tela cheia.

- **Topo parado**: relógio, competição e rodada, controle de velocidade (1×, 2×, 4×, pular; **4× é o padrão**), o **seu jogo em destaque** com autores dos gols e expulsões, e uma linha com o último gol dos outros jogos.
- **Todas as divisões do país numa tela só** (duas colunas no desktop), e a copa do dia quando o jogo é de copa. Uma linha por jogo: cada time numa faixa das suas cores e o placar no meio, em amarelo sobre preto. No desktop, a linha traz também o último gol ou cartão vermelho. No celular, a sua divisão vem primeiro. Seu jogo tem contorno amarelo. Quando sai gol, o placar pisca.
- **Classificação ao vivo** numa janela aberta pelo botão do rodapé: mostra a tabela "se a rodada acabasse agora", com setinhas de quem subiu e desceu.
- **Intervalo**: o relógio para em 45'. Painel com substituições e mudança de tática. Botão "Segundo tempo". Com vários técnicos, cada um confirma.
- **Sem pausa**: substituições e tática só no intervalo, para a rodada andar rápido.
- **Fim**: público, renda, posse e o botão "Concluir rodada". Rodada de liga termina com a **Tabela** aberta; jogo de copa volta para a mesa.

Duração-alvo em 1×: 70 segundos por jogo de futebol. Em 4×, menos de 20 segundos.

### Tabela

Abas: Liga, Copa, Continental, Artilharia, Outros.

- Liga: **todas as divisões do país lado a lado** (até quatro colunas no desktop, uma no celular), com a sua primeira e os times em faixas, em versão enxuta: P, J, V, E, D, SG. Zonas de acesso e rebaixamento com faixa lateral colorida e legenda. A linha do seu time fica em Amarelo cartão.
- Copa: confrontos por fase, com os times em faixas e os eliminados riscados.
- Outros: seletor de país; as divisões dele aparecem juntas, como na Liga.
- **No Modo Clássico**: as abas são Liga, Grande Copa, Artilharia e Divisões (seletor da 1ª à 4ª ou à 8ª). Não há aba Continental.

### Leilão entre rodadas (Fase 10)

Depois da rodada, a mesa mostra o aviso "Leilão: 2 jogadores", que abre a janela; ele não conta no limite de 3 recados e some depois do leilão ou do JOGAR. Tela em `src/ui/telas/leilao/`; regra no doc 02, seção 5. Com a janela aberta, os atalhos do teclado ficam desligados.

- **Ficha**: nome, posição, idade, salário normal, Força em destaque e se ele entra no seu time ou seria reserva.
- **Disputa**: maior lance na faixa do clube que o deu, as três batidas do martelo e os últimos lances. O relógio só começa em "Abrir os lances".
- **Suas contas**: folha, caixa e sobra estimada, antes e depois do lance.
- **Botões**: cobrir, lance forte (20% acima) e desistir. Depois de comprar, oferece dispensar o mais fraco da posição.
- **Sair do leilão** está sempre à vista antes dos lances e dispensa os dois jogadores com um toque.

### Mercado

Abas: Disponíveis, Meus à venda, Propostas.

- Filtros por posição, faixa de Força, idade e preço máximo. Ordenação por Força, preço ou idade.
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

Sequência de folhas que se passam com um toque, como virar página (ver `02-futebol-jogabilidade.md`, seção 9). Título conquistado ganha tela própria com manchete de jornal e chuva de papel picado. Um passo por tela, com o botão fixo no rodapé: no futebol, resumo do seu time → como ficou o país → carreira (com "1 de 3"); no gridiron, resumo → campeões → entressafra (com os nomes de quem chegou e saiu) → convites, quando há.

**Regra do botão no rodapé** (vinda do primeiro redesenho, PR 16): o botão de avançar mora sempre no rodapé e nunca fica abaixo da dobra no celular. Vale para a rodada, o intervalo, o fim de temporada, o novo jogo e a tela sem clube, nos dois esportes. O teste `tests/e2e/sem-rolar.spec.ts` confere.

**Rodada do gridiron**: relógio, placar e faixa de campo ficam fixos no alto; lances e outros jogos rolam embaixo; velocidades e "Concluir semana" no rodapé; o intervalo abre numa janela. Titular lesionado aparece como recado no quadro geral.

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

**Pré-jogo (no Escritório).** Além do que o futebol mostra, o cartão do adversário traz o ponto forte do ataque dele ("Ataque aéreo"), o ponto forte da defesa ("Fecha a corrida") e o plano preferido do técnico. É o que orienta o Plano de jogo.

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

**Lesões.** Recado no Escritório e marca na escalação. O substituto entra sozinho; o jogador pode trocar. Lesionado até o fim da temporada sai da lista de relacionados e abre vaga para promover alguém do esquadrão de treino.

**Como ficou na Fase 8.** O gridiron usa o mesmo estilo enxuto do futebol revisto: Escritório como quadro geral (meu time com campanha V-D, Força e reputação; próximo adversário com ponto forte do ataque e da defesa; caixa e folha com o teto ou o limite da liga; elenco inteiro numa tabela), Elenco em três grupos (Ataque, Defesa, Especiais; titulares em negrito), aba **Plano** com as quatro decisões e a frase de efeito, Tabela com os grupos lado a lado (V, D, %, PF, PC), os classificados marcados e o mata-mata em lista, Clube com finanças, a escada e o histórico. A rodada ao vivo mostra o placar grande, a faixa de 100 jardas com a última campanha e os lances, e os outros jogos da divisão; o plano muda no intervalo. Os times usam **capacetes gerados** a partir das duas cores. Atalhos: Q, E, P, T, C, J e ?. O draft e a peneira são automáticos (doc 04, seção 6).

**Fase 11.** Seis abas: Início (antes Escritório), Elenco, Plano, **Mercado** (tecla M), Tabela e Clube. Tocar num jogador do Elenco abre a **ficha** em janela: pôr de titular ou no banco, renovar, procurar troca, dispensar. A coluna **Contrato** diz a última temporada (T3), em vermelho para quem acaba nesta e dá para renovar. O Mercado tem agentes livres, importados e trocas, com a folha, as vagas do elenco e as de importado fixas no alto; a coluna "x titular" diz quanto o jogador melhora a posição, e o botão desligado explica o motivo. A Tabela traz as **Regras da divisão** (jogos, mata-mata, quem sobe e cai, desempate, elenco), abertas antes do primeiro jogo, e marca as vagas e o rebaixamento durante toda a temporada. O Início mostra a **meta** da divisão e avisa de reforços que cabem na folha e de contratos acabando.

**Fase 12.** Depois dos convites, um passo novo no fim de temporada com dois botões: "Escolher os calouros" e "Deixar com o auxiliar".

- **Draft**: no alto, a rodada, o número da escolha e o que o time precisa (as três posições mais fracas). As escolhas dos outros clubes passam de uma vez até a sua vez, com as últimas numa linha. A lista filtra por posição; um toque marca o calouro e o rodapé tem "Escolher". Ao lado do filtro, "Auxiliar termina" fecha o resto do draft.
- **Peneira e dispensados**: a mesma lista, com marcação de quem fica ("3 de 5") e "Confirmar" no rodapé.
- **No fim**: os escolhidos com a Força revelada ao lado da faixa, e o botão para a nova temporada.

Isto substitui, para estas duas telas, a descrição do começo da seção (escolhas uma por segundo e "Ficar/Dispensar" em cada calouro).

**Fase 13.** A Tabela ganha a escolha **Tabela / Líderes**: os cinco primeiros de cada estatística, com os seus em destaque. A ficha do jogador mostra os números da temporada e as temporadas passadas. Os lances da rodada ao vivo dão nome a quem fez ("TD de 34 jardas, Lelê para Feijão"). O fim de temporada ganha a folha **Prêmios da temporada**, antes dos campeões.

**Fase 14.** O Clube mostra as últimas quatro semanas de caixa e o cartão **Investir no clube**, com um botão de preço por setor. O Início avisa quando o caixa paga uma obra. Na escolha dos calouros, "Relatório" vale para o último nome tocado. Na rodada ao vivo, o botão **Tempo** (tecla T) abre a mesma janela de plano do intervalo; fechar sem confirmar não gasta o pedido.

**Fase 18.** Na primeira temporada, o auxiliar dá uma dica curta na tela do assunto (Mesa, Mercado e Clube no futebol; todas as abas menos a Tabela no futebol americano), com o botão **Entendi**. Cada dica aparece uma vez por aparelho, e as Opções as trazem de volta. Ao virar a temporada ou passar semanas, o botão diz o que está acontecendo ("Virando a temporada…") e a tela continua viva.

**Fase 17.** Na Abertura entra **Desafio da semana**. Na aba Clube, os botões **Conquistas e recordes** (duas abas: conquistas; retrospecto, maiores campeões, artilheiros e goleadas) e **Compartilhar imagem**, que também aparece no fim da temporada e no desafio: abre o menu de compartilhar do aparelho ou, onde ele não aceita imagem, baixa o arquivo. Conquista nova vira aviso amarelo na Mesa. O próximo jogo mostra **Clássico** ao lado do mando, e a manchete muda depois dele.

**Fase 16.** No futebol, a virada deixa na Mesa o aviso amarelo da **Peneira da base**: uma tabela de seis garotos em que se tocam dois nomes, ou **Deixar com o auxiliar**. O Mercado ganha a aba **Empréstimos** (quem dá para trazer e quem está fora), a ficha ganha **Emprestar**, e cada proposta traz um segundo botão com a cláusula de venda futura. No Novo jogo, o Clássico tem a escolha **Copas continentais**.

**Fase 15.** O draft abre com "O draft vai começar", a lista das suas escolhas e o botão **Trocar escolha**, que também aparece em cada vez sua. No Mercado, a janela do agente livre avisa quais clubes também o querem; quando um cobre, os botões viram **Cobrir por** e **Desistir**.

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

Os esboços Escritório, Rodada ao vivo e Elenco são da primeira versão; valem as descrições da seção 2.

(Nomes de times e jogadores nos esboços são exemplos gerados, sem relação com pessoas ou clubes reais.)

## 4. Padrões de interação

- **Um botão principal por tela**, sempre em Gramado, sempre no mesmo lugar (rodapé).
- Ações destrutivas (dispensar, vender, apagar save) pedem confirmação com o custo escrito.
- Nada de tutorial em janelas. Na primeira semana, a mesa traz recados do "auxiliar técnico" apontando o que fazer, um por vez.
- Números sempre com sinal e cor quando são variação (+3, −120k).
- Estado vazio sempre com frase e próxima ação ("Nenhuma proposta por enquanto. Coloque alguém à venda.").
- Salvamento automático depois de cada rodada e a cada mudança de tela importante. O jogador nunca perde mais que uma rodada.

## 5. Acessibilidade

- Contraste mínimo 4,5:1 para texto. Conferir Tinta suave sobre Papel e amarelo sobre Gramado.
- Cor nunca é o único sinal: zonas da tabela têm legenda; resultado tem letra.
- Tamanho de fonte respeita o ajuste do sistema; layout testado em 130%.
- Navegação completa por teclado no desktop: setas na lista, Enter abre, Espaço joga a rodada.
- Atalhos de uma tecla no desktop (a letra aparece ao lado de cada aba; **?** mostra a lista): **Q** ou **E** Mesa, **T** Tabela, **M** Mercado, **C** Clube, **J** jogar, **O** Opções. Na rodada: **1**, **2** e **4** mudam a velocidade, **P** pula até o intervalo ou o fim, **Espaço** ou **Enter** concluem. **Esc** fecha a janela.
- As letras se trocam nas Opções, no desktop (Fase 18): uma letra que já tem dono troca de lugar com ele. O menu e a rodada têm grupos separados. Números, Espaço, Enter, Esc e **?** são fixos.
- Leitor de tela: gols anunciados em região viva; escudos com texto alternativo.
- Opção de reduzir movimento desliga piscadas e viradas de placar.

**Conferido na Fase 6:** contraste dos tokens ajustado (vermelho de derrota e alerta mais escuros no tema claro; link e destaque próprios no tema escuro; ver doc 05); layout em 130% sem cortes nas telas principais; teclado com Espaço para jogar e setas para andar nas listas; gols e placar em região viva; escudos com rótulo; Opções com "menos movimento" (e o ajuste do sistema também vale).

## 6. Desempenho

- Primeira carga abaixo de 300 kB comprimidos (sem contar fontes).
- Simulação fora da thread principal, para a rodada nunca engasgar.
- Virada da temporada, medida com o processador 6× mais lento (Fase 18): a maior travada da tela caiu de 1,1 s para 0,4 s no futebol e de 0,6 s para 0,2 s no futebol americano. O que sobra é receber o save e desenhar a mesa nova.
- Funciona 100% offline depois da primeira visita.
- Simular uma semana inteira de todos os países em menos de 300 ms num celular intermediário.
