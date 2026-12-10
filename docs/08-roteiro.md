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
- Copas nacionais, Supercopa, competições continentais, Taça Intercontinental.
- Calendário completo do doc 03, premiações, convites do exterior.
- **Modo Clássico** (doc 03, seção 7): pirâmide única com 4 ou 8 divisões de 20 times e a Grande Copa, escolhido no Novo jogo.

**Pronto quando**: uma temporada inteira com todos os países e copas roda em menos de 5 segundos em simulação pura, o jogador disputa um mata-mata com pênaltis e uma temporada do Modo Clássico roda com acesso, rebaixamento e copa.

## Fase 6 · Acabamento do futebol

Branch: `feat/acabamento-visual`

- Segunda conferência dos nomes dos times, por busca, conforme `data/checagem-de-nomes.md`.
- Escudos gerados, identidade visual final, modo escuro, movimento e som.
- Editor de times com exportar e importar.
- Recados do auxiliar na primeira semana, estados vazios, acessibilidade.
- Arte final do logo e das peças do doc 05.

**Pronto quando**: checklist de acessibilidade do doc 06 cumprido e as 5 capturas de tela para loja geradas a partir do jogo real.

## Fase 7 · Gridiron: motor

Branch: `feat/gridiron-motor`

- Posições, geração de elencos, unidades, motor por campanha, calibragem.
- Formatos das seis ligas, conferências, playoffs, acesso e rebaixamento onde existe.
- Liga Nacional no formato exato da NFL vigente: reconferir tabela, playoffs, prorrogação, elenco e draft antes de implementar.

**Pronto quando**: as metas do doc 04 passam e as seis ligas rodam uma temporada completa com campeão.

## Fase 8 · Gridiron: jogo

Branch: `feat/gridiron-jogo`

- Telas adaptadas (elenco, plano de jogo, rodada com faixa de campo, tabelas por conferência).
- Teto salarial, draft, peneira, importados.
- Escada de ligas na carreira, capacetes gerados.

**Pronto quando**: uma carreira começa na Superliga Brasil D3 e recebe convite de outra liga depois de um título.

## Fase 9 · Revisão geral antes do MVP

Branch: `chore/revisao-geral`

- Revisão completa de código, interações, interface, falhas e desempenho.
- Rebalanceamento com base em 100 temporadas simuladas de cada modo.
- Lista de melhorias e sugestões para depois do MVP.
- Checagem de nomes: colisão dos nomes fictícios com clubes e marcas reais (ver doc 09).

**Pronto quando**: nenhuma falha grave aberta e o dono do projeto jogou uma temporada inteira de cada modo no celular e no Mac.

## Lacunas conhecidas do plano (levantadas em 10/12/2026)

O que os documentos ainda não trazem. Cada item precisa ser resolvido na fase indicada, antes de programar a parte correspondente.

| Lacuna | Onde deveria estar | Resolver até |
|---|---|---|
| Peças de marca: só existe `brand/logo-conceito.svg`. Faltam as versões do logo, ícone do app, banner do README, prévia social e tela de abertura em SVG | doc 05, seção 11, e pasta `brand/` | Fase 0 (ícone e banner), Fase 6 (resto) |
| Listas de nomes de jogadores por nacionalidade (`data/nomes/`) | doc 09, seção 4 | Fase 1 |
| Lista dos 80 e dos 160 clubes do Modo Clássico (hoje só há a cota por país) | doc 03, seção 7, e uma coluna nova no CSV | Fase 5 |
| Telas do gridiron em detalhe: draft, mercado livre, indicador de teto, chave de playoffs, lesões. Hoje são cinco linhas | doc 06, seção 3 | Fase 8 |
| Esboços de tela (wireframes). O doc 06 descreve as telas só em texto | doc 06 | Fase 2 |
| Textos do jogo: manchetes, recados do auxiliar, frases da diretoria, relato da rodada. Só há o tom de voz e exemplos | doc 05, seção 10, e `src/i18n/pt-BR` | Fase 2 e Fase 6 |
| Quanto valem as decisões do jogador no gridiron (no futebol foi medido) | doc 04, seção 8 | Fase 7 |
| Receita semanal do gridiron (bilheteria, patrocínio); hoje é um valor único por temporada | doc 04, seção 6 | Fase 8 |
| Cansaço dentro da partida, para as substituições valerem algo | doc 02, seção 4 | Fase 4 |
| Regras de vários técnicos humanos no mesmo jogo em copas e no gridiron | doc 02, seção 8 | Fase 4 |
| Formato vigente da NFL e dados do nflverse: reconferir | doc 04, seções 2 e 5.3 | Fase 7 |
| Segunda conferência dos 444 nomes por busca individual | `data/checagem-de-nomes.md` | Fase 6 |

## Depois do MVP (ideias, sem compromisso)

- Inglês e espanhol.
- Publicação em lojas (empacotar com Capacitor ou similar) e Steam.
- Modo desafio semanal com semente compartilhada.
- Mais países e divisões por pacotes de dados.
- Estatísticas históricas e recordes.
