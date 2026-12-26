# 08 · Roteiro de execução

Cada fase é uma branch e um PR. Só se começa a próxima com a anterior integrada na `main` e publicada. Cada fase termina com algo que dá para abrir no celular e testar.

## Fase 0 · Fundação

Branch: `chore/fundacao-do-projeto`

- Projeto Vite + React + TypeScript estrito, ESLint, Prettier, Vitest.
- Estrutura de pastas do doc 07. Tokens de cor e fontes do doc 05.
- PWA instalável com ícone provisório. Deploy automático no GitHub Pages.
- Script `npm run dados` lendo os CSV e gerando os arquivos tipados.
- Tela de abertura com o logo.

**Pronto quando**: o endereço do GitHub Pages abre no celular, instala como app e mostra a abertura; a integração contínua passa.

## Fase 1 · Motor de liga

Branch: `feat/motor-de-liga`

- `Rng` com semente, geração de jogadores e elencos, calendário em rodízio, tabela e desempates.
- Motor de partida do futebol (doc 02, seção 4) e simulação rápida.
- Script de calibragem com as metas, conferido contra o protótipo em `tools/calibragem/` (segunda conferência dos números).
- Tela de depuração simples: escolher uma divisão do Brasil, simular a temporada e ver a tabela final.

**Pronto quando**: `npm run calibrar` passa em todas as metas e a temporada das 4 divisões do Brasil roda inteira com acesso e rebaixamento.

## Fase 2 · Jogo jogável

Branch: `feat/rodada-ao-vivo`

- Novo jogo com sorteio do time, Escritório, Elenco com escalação e tática, botão Melhor escalação.
- Técnicos da IA com estilo próprio (postura e formação preferidas), visível no pré-jogo, e o encaixe entre posturas (doc 02, seção 4.1).
- **Rodada ao vivo** completa: relógio, gols, intervalo, substituições, classificação ao vivo.
- Tabela, salvar automático e carregar.

**Pronto quando**: dá para jogar uma temporada inteira da Série D no celular, do sorteio ao acesso ou à permanência.

## Fase 3 · Gestão

Branch: `feat/gestao-do-clube`

- Finanças semanais, bilheteria, banco, estádio.
- Mercado: comprar, vender, dispensar, renovar. IA de mercado dos adversários.
- Lesões, cartões, suspensões, condição, moral.
- Evolução, aposentadoria e juvenis na virada de temporada.

**Pronto quando**: 10 temporadas simuladas em sequência terminam sem clube falido em massa nem inflação de Força (teste automático).

## Fase 4 · Carreira

Branch: `feat/carreira-do-tecnico`

- Reputação, confiança da diretoria, objetivos, demissão e convites.
- Sequência de fim de temporada, sala de troféus, histórico.
- Vários técnicos no mesmo aparelho.

**Pronto quando**: um técnico é demitido, aceita outro clube e segue o jogo; dois humanos jogam uma rodada passando o aparelho.

## Fase 5 · Mundo do futebol

Branch: `feat/ligas-e-copas`

- Demais países com simulação rápida e escolha de país no novo jogo.
- Copas nacionais, Supercopa, competições continentais, Taça dos Dois Mundos.
- Calendário completo do doc 03, premiações, convites do exterior.
- **Modo Clássico** (doc 03, seção 7): pirâmide única com 4 ou 8 divisões de 20 times e a Grande Copa, escolhido no Novo jogo.

**Pronto quando**: uma temporada inteira com todos os países e copas roda em menos de 5 segundos em simulação pura, o jogador disputa um mata-mata com pênaltis e uma temporada do Modo Clássico roda com acesso, rebaixamento e copa.

## Fase 6 · Acabamento do futebol

Branch: `feat/acabamento-visual`

- Fechar a conferência dos nomes (itens de "O que ainda falta" em `data/checagem-de-nomes.md`) e a consulta de marcas.
- Escudos gerados, identidade visual final, modo escuro, movimento e som.
- Editor de times com exportar e importar.
- Recados do auxiliar na primeira semana, estados vazios, acessibilidade.
- Arte final do logo e das peças do doc 05; trocar as maquetes de `brand/loja/` por capturas reais.

**Pronto quando**: checklist de acessibilidade do doc 06 cumprido e as 5 capturas de tela para loja geradas a partir do jogo real.

## Fase 7 · Gridiron: motor

Branch: `feat/gridiron-motor`

- Posições, geração de elencos, unidades, motor por campanha, calibragem.
- Formatos das seis ligas (a Grande Liga Brasileira com três divisões), conferências, playoffs, acesso e rebaixamento onde existe.
- Liga Nacional no formato exato da NFL vigente: reconferir tabela, playoffs, prorrogação, elenco e draft antes de implementar.

**Pronto quando**: as metas do doc 04 passam e as seis ligas rodam uma temporada completa com campeão.

## Fase 8 · Gridiron: jogo

Branch: `feat/gridiron-jogo`

- Telas adaptadas (elenco, plano de jogo, rodada com faixa de campo, tabelas por conferência).
- Teto salarial, draft, peneira, importados.
- Escada de ligas na carreira, capacetes gerados.

**Pronto quando**: uma carreira começa na Grande Liga Brasileira D3 e recebe convite de outra liga depois de um título.

**Feito (branch `feat/gridiron-telas`):** o teste `tests/engine/gridiron-jogo.test.ts` confere a carreira da D3 ao convite de outra liga; o e2e `tests/e2e/gridiron.spec.ts` joga uma temporada inteira pela interface. Draft, mercado livre, peneira e importados ficaram automáticos (doc 04, seção 6).

## Fase 9 · Revisão geral antes do MVP

Branch: `chore/revisao-geral`

- Revisão completa de código, interações, interface, falhas e desempenho.
- Rebalanceamento com base em 100 temporadas simuladas de cada modo.
- Lista de melhorias e sugestões para depois do MVP.
- Checagem de nomes: colisão dos nomes fictícios com clubes e marcas reais (ver doc 09).

**Pronto quando**: nenhuma falha grave aberta e o dono do projeto jogou uma temporada inteira de cada modo no celular e no Mac.

**Feito (branch `chore/revisao-geral`):** 100 temporadas de cada modo sem deriva de Força (números no doc 02, seção 6, e no doc 04, seção 6; `npm run longo`, cerca de 10 minutos). A revisão de código achou e corrigiu: técnico demitido no gridiron recebia convite da Liga Nacional (agora só do mesmo degrau ou abaixo, nunca do clube que o demitiu, com teste); Espaço num botão do intervalo disparava o atalho em vez do botão; uma aba antiga aberta podia travar a atualização do banco; uma classe de estilo inexistente na rodada. Lista de melhorias em `docs/10-melhorias.md`. Falta a consulta manual de marcas e o dono do projeto jogar uma temporada de cada modo no celular e no Mac.

## Fase 10 · Leilão entre rodadas

Branch: `feat/leilao-entre-rodadas`

- Regra do doc 02, seção 5, em `src/engine/futebol/economia/`.
- Aviso na mesa e janela do doc 06, com os textos em `src/i18n`.
- Save: leilões já feitos e jogadores vindos de leilão, com migração e teste.
- Vários técnicos no mesmo aparelho (doc 02, seção 8) e Modo Clássico.
- Calibragem de 20 temporadas com e sem leilão, em todas as divisões, fechando os pontos abertos do doc 02.

**Pronto quando**: as metas de economia do doc 02, seção 6, continuam passando com o leilão ligado, a lista de transferências segue sendo usada, um save antigo abre normalmente e dá para jogar uma temporada com leilões no celular.

**Feito:** motor, aviso na mesa, janela, save na versão 5 com migração, vários técnicos e Modo Clássico. A calibragem mudou quatro números do protótipo (abertura, interesse, teto da folha e reserva da IA; doc 02, seção 5) e fechou os três pontos abertos. O protótipo saiu do repositório: virou a tela do jogo. Falta o dono do projeto jogar uma temporada com leilões no celular.

## Fase 11 · Gridiron: gestão do elenco

Pedido do dono do projeto depois de jogar: no futebol americano não havia o que fazer além de avançar.

- Mercado: agentes livres, importados e trocas; renovação e dispensa.
- Escalação à mão, com motivo para escalar jovens.
- Regras e meta de cada divisão na tela.
- Save do gridiron na versão 2, com migração.

**Pronto quando**: na primeira semana de uma carreira na D3 há decisões que cabem na folha, um save antigo abre com o mercado cheio, a Força das ligas segue estável e dá para entender pela tela quem sobe e quem cai.

**Feito:** tudo acima (números no doc 04, seção 6). O draft e a peneira à mão ficaram para a Fase 12. Falta o dono do projeto jogar uma temporada no celular.

## Fase 12 · Gridiron: draft e peneira pelo técnico

Pedido do dono do projeto: escolher os calouros à mão ou deixar no automático. Regras no doc 04, seção 6 ("Fase 12"); telas no doc 06, seção 3.

Ordem de construção:

1. **Motor, virada em duas partes.** A entressafra rodava de uma vez. Ela passa a parar em "escolhas": antes, finanças, acessos, aposentadorias, renovações e convites; depois, draft ou peneira, mercado livre, importados e a tabela nova. O automático usa o mesmo caminho, sem parada.
2. **Turma de calouros.** Os 240 nomes do draft e os candidatos da peneira existem antes da escolha, com Força real escondida e faixa do olheiro.
3. **Save na versão 3**, com migração. O draft pela metade fica salvo: fechar o jogo e voltar continua na mesma escolha.
4. **Telas**: a pergunta (escolher ou deixar com o auxiliar), o draft e a peneira.
5. **Calibragem**: Força das ligas em 60 temporadas e quanto vale escolher bem, contra o auxiliar.

**Pronto quando**: dá para fazer um draft inteiro em até dois minutos no celular; o automático leva um toque; a Força média por rodada do draft fica a até 1 ponto da meta do doc 04; escolher bem rende no máximo 1,5 ponto por calouro sobre o auxiliar; um save da versão 2 abre normalmente.

**Feito:** tudo acima (números no doc 04, seção 6). Fica para depois: troca de escolhas do draft e relatório de olheiros. Falta o dono do projeto fazer um draft no celular, para conferir os dois minutos.

## Fases 13 a 18 · Pedido do dono do projeto (26/12/2026)

Da lista de 27 ideias, o dono do projeto escolheu 23. Ficaram para depois: vários técnicos no gridiron, idiomas, lojas, mais países e sincronizar aparelhos.

| Fase | O que entra | Pronto quando |
|---|---|---|
| 13 | Números por jogador e prêmios no gridiron; ficha com carreira nos dois esportes | As médias da Liga Nacional batem com o doc 04, seção 5.5, e a calibragem não muda |
| 14 | Gridiron: gastar o caixa, finanças por semana, relatório de olheiros e pedido de tempo | A Força das ligas em 60 temporadas fica na faixa do doc 04 |
| 15 | Gridiron: trocar escolhas do draft e disputar agentes livres | Nenhuma troca ou disputa vira dinheiro ou Força de graça |
| 16 | Futebol: peneira da base, empréstimo, cláusula de venda futura e copas continentais no Clássico | A economia do doc 02 continua nas metas |
| 17 | Recordes, clássicos, conquistas, campanha em imagem e desafio semanal | O mesmo desafio dá o mesmo começo em dois aparelhos |
| 18 | Dicas na primeira temporada, virada sem travar, testes de tela por imagem e atalhos configuráveis | A tela responde durante a virada em aparelho lento |

**Fase 13, feito:** tudo acima. De quebra, uma correção: um em cada cinco clubes da D3 começava acima do limite de folha, sem poder contratar ninguém; agora o clube do técnico estreia com 5% de folga. Falta o dono do projeto conferir no celular.

**Fase 14, feito:** tudo acima (números no doc 04, seção 6).

**Fase 15, feito:** tudo acima (números no doc 04, seção 6).

**Fase 16, feito:** tudo acima (números no doc 02, seções 2 e 5, e doc 03, seção 7).

**Fase 17, feito:** tudo acima (números no doc 02, seção 7, e doc 04, seção 8).

**Fase 18, feito:** tudo acima (medidas no doc 06, seção 6; testes de tela no doc 07, seção 8).

## Lacunas do plano: situação em 10/12/2026

| Lacuna | Situação |
|---|---|
| Peças de marca | **Feito**: 20 SVG em `brand/` e 11 em `brand/loja/` (destaque, cinco capturas e as telas soltas, como maquetes). Trocar as maquetes por capturas reais na Fase 6 |
| Listas de nomes de jogadores | **Feito**: `data/nomes/`, com lista de combinações bloqueadas |
| Clubes do Modo Clássico | **Feito**: `data/futebol-classico.csv` |
| Telas do gridiron | **Feito**: doc 06, seção 3 |
| Esboços de tela | **Feito** em texto: doc 06, seção 3b. Protótipo navegável fica para a Fase 2 |
| Textos do jogo | **Feito** como semente: `data/textos/pt-BR.json`. Ampliar na Fase 6 |
| Valor das decisões no gridiron | **Medido**: plano de jogo +1,5% e draft cerca de +3% (doc 04, seção 4) |
| Receita semanal do gridiron | **Simulada** e ajustada (doc 04, seção 6) |
| Cansaço em campo | **Definido e simulado** (doc 02, seção 4.4b) |
| Vários técnicos humanos | **Feito**: doc 02, seção 8 |
| Formato vigente da NFL | **Reconferido** em 10/12/2026, de novo no início da Fase 7 com os dados do nflverse (doc 04, seção 5.3) |
| Segunda conferência dos 444 nomes | **Feita contra listas de clubes reais** (57 trocas no total nesta etapa; ver `data/checagem-de-nomes.md`). Falta a consulta de marcas antes de publicar em loja |

## Depois do MVP (ideias, sem compromisso)

- Inglês e espanhol.
- Publicação em lojas (empacotar com Capacitor ou similar) e Steam.
- Mais países e divisões por pacotes de dados.
