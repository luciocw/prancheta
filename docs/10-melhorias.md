# 10 · Melhorias para depois do MVP

Lista da Fase 9. Cada item diz o que é e por que ficou de fora. A ordem é uma sugestão de prioridade; quem decide é o dono do projeto.

## Gridiron

1. **Draft interativo.** Hoje o draft é automático (o time escolhe pelo melhor disponível com ajuste por carência). A versão jogável: tela com a ordem das escolhas, o relatório dos olheiros e troca de escolhas.
2. **Mercado de agentes livres jogável.** Hoje a renovação e a contratação são automáticas, respeitando o teto. A versão jogável: propor salário e anos, e ver o jogador escolher entre ofertas.
3. **Peneira e importação manuais** nas ligas de acesso (hoje automáticas).
4. **Finanças semanais** (hoje fecham uma vez por temporada). Só vale se trouxer decisão nova; senão é barulho.
5. **Mudança de plano fora do intervalo**, com custo (por exemplo, um tempo técnico por tempo). Hoje só no intervalo, como no futebol.
6. **Estatísticas por jogador** (jardas, sacks, interceptações) e prêmios de fim de temporada.

## Futebol

1. **Copas continentais no Modo Clássico**, como opção (hoje só no Modo Mundo).
2. **Empréstimos** de jogadores e cláusula de venda futura.
3. **Categorias de base** com revelação anual escolhida pelo jogador (hoje a base gera jovens automaticamente).
4. **Histórico do jogador** (clubes, gols, títulos) numa ficha.

## Mods e compartilhamento

1. **Compartilhar edição por link ou código.** Feito depois da Fase 9: no Editor de times, "Gerar link" cria um link com as edições comprimidas dentro dele (`#/editor?times=P1...`); quem abre vê uma prévia e escolhe se usa. Também dá para colar o link ou o código. Sem servidor. Vale para os dois esportes: o editor também edita os times do gridiron (nome, sigla, cidade e cores do capacete), e o código diz de que esporte é (`P1.` futebol, `G1.` gridiron).
2. **Sem galeria oficial com times reais.** Quem compartilha nomes reais é o usuário. O jogo não hospeda nem divulga essas edições (risco de marca, ver doc 09).

## Interface

1. **Idiomas inglês e espanhol.** Toda a interface já passa por chave de tradução; falta traduzir `src/i18n/` e os nomes gerados.
2. **Tema claro**, se os testes com usuários pedirem.
3. **Tutorial curto** na primeira temporada (três ou quatro dicas no lugar certo, não uma tela de texto).
4. **Atalhos de teclado configuráveis.**

## Técnico

1. **Sincronizar saves entre aparelhos** (exigiria conta e servidor; contraria o pilar "offline e sem cadastro", então só com decisão do dono).
2. **Simulação em Web Worker** para a virada de temporada em aparelhos lentos.
3. **Testes visuais** (comparação de capturas) nas telas principais.

## Nomes e marcas

- A comparação com listas de clubes reais está em `data/checagem-de-nomes.md`. Falta a **consulta manual de marcas** (INPI e bases equivalentes) para o nome "Prancheta" e para os nomes das competições, antes de qualquer divulgação paga ou publicação em loja.
