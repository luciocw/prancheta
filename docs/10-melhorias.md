# 10 · Melhorias para depois do MVP

Lista da Fase 9. Cada item diz o que é e por que ficou de fora. A ordem é uma sugestão de prioridade; quem decide é o dono do projeto.

## Gridiron

1. **Draft interativo.** Feito na Fase 12 (doc 08), com a opção de deixar no automático. O relatório de olheiros veio na Fase 14 e a troca de escolhas, na 15.
2. **Mercado de agentes livres jogável.** Feito na Fase 11 (doc 04, seção 6), com trocas, renovação e dispensa. A disputa por ofertas com outros clubes veio na Fase 15.
3. **Peneira manual.** Feita na Fase 12, com a opção de deixar no automático. A importação manual foi feita na Fase 11.
4. **Finanças semanais.** Feito na Fase 14, junto com onde gastar o caixa.
5. **Mudança de plano fora do intervalo.** Feito na Fase 14: um pedido de tempo por tempo de jogo.
6. **Estatísticas por jogador** e prêmios de fim de temporada. Feito na Fase 13.

## Futebol

1. **Copas continentais no Modo Clássico**, como opção. Feito na Fase 16 (doc 03, seção 7).
2. **Empréstimos** de jogadores e cláusula de venda futura. Feito na Fase 16 (doc 02, seção 5).
3. **Categorias de base** com revelação anual escolhida pelo jogador. Feito na Fase 16 (doc 02, seção 2).
4. **Histórico do jogador** (clubes, gols, títulos) numa ficha. Feito na Fase 13, nos dois esportes.

## Mods e compartilhamento

1. **Compartilhar edição por link ou código.** Feito depois da Fase 9: no Editor de times, "Gerar link" cria um link com as edições comprimidas dentro dele (`#/editor?times=P1...`); quem abre vê uma prévia e escolhe se usa. Também dá para colar o link ou o código. Sem servidor. Vale para os dois esportes: o editor também edita os times do gridiron (nome, sigla, cidade e cores do capacete), e o código diz de que esporte é (`P1.` futebol, `G1.` gridiron).
2. **Sem galeria oficial com times reais.** Quem compartilha nomes reais é o usuário. O jogo não hospeda nem divulga essas edições (risco de marca, ver doc 09).

## Interface

1. **Idiomas inglês e espanhol.** Toda a interface já passa por chave de tradução; falta traduzir `src/i18n/` e os nomes gerados.
2. **Tema claro**, se os testes com usuários pedirem.
3. **Tutorial curto** na primeira temporada (dicas no lugar certo, não uma tela de texto). Feito na Fase 18.
4. **Atalhos de teclado configuráveis.** Feito na Fase 18.

## Técnico

1. **Sincronizar saves entre aparelhos** (exigiria conta e servidor; contraria o pilar "offline e sem cadastro", então só com decisão do dono).
2. **Simulação em Web Worker** para a virada de temporada em aparelhos lentos. Feito na Fase 18.
3. **Testes visuais** (comparação de capturas) nas telas principais. Feito na Fase 18.

## Nomes e marcas

- A comparação com listas de clubes reais está em `data/checagem-de-nomes.md`. Falta a **consulta manual de marcas** (INPI e bases equivalentes) para o nome "Prancheta" e para os nomes das competições, antes de qualquer divulgação paga ou publicação em loja.
