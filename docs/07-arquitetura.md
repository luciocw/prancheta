# 07 · Arquitetura técnica

## 1. Stack

| Camada | Escolha | Motivo |
|---|---|---|
| Linguagem | TypeScript em modo `strict` | Segurança de tipos de ponta a ponta |
| Interface | React 19 + Vite | Mesmo ecossistema dos outros projetos do dono |
| Rotas | React Router (modo biblioteca) | Simples, sem servidor |
| Estado do jogo | Zustand, com o save como fonte única | Leve; o motor não depende dele |
| Estilo | CSS Modules + variáveis CSS (tokens do doc 05) | Sem dependência pesada, tema claro e escuro por variável |
| Persistência | IndexedDB via `idb` | Saves grandes, offline |
| PWA | `vite-plugin-pwa` (Workbox) | Instalável e offline |
| Simulação | Web Worker com `comlink` | Rodada sem travar a tela |
| Testes | Vitest + Testing Library; Playwright para o fluxo principal | — |
| Qualidade | ESLint (typescript-eslint estrito), Prettier | — |
| Deploy | GitHub Actions → GitHub Pages | Igual ao Mare Tenebrosum |
| Tradução | `i18next`, textos em `src/i18n/pt-BR/*.json` | Inglês e espanhol depois |

Sem backend. Sem contas. Sem telemetria na v1.

## 2. Regra de ouro: motor separado da interface

```
src/
  engine/            ← TypeScript puro. Proibido importar React, DOM ou Zustand.
    core/            ← compartilhado pelos dois esportes
      rng.ts           gerador pseudoaleatório com semente
      calendario.ts    rodízio, mata-mata, grupos
      tabela.ts        classificação e desempates
      financas.ts      receitas, despesas, banco, estádio
      mercado.ts       valores, propostas, contratos
      carreira.ts      reputação, confiança, convites
      geracao.ts       jogadores e nomes
      temporada.ts     orquestra a semana e a virada de temporada
    futebol/
      partida.ts       motor minuto a minuto
      rapida.ts        simulação resumida
      escalacao.ts     formações, melhor escalação, IA dos técnicos
      regras.ts        competições do futebol
    gridiron/          (Fase 7)
      partida.ts       motor por campanha, plano de jogo, prorrogação
      unidades.ts      titulares, unidades e bônus de reputação
      geracao.ts       elencos de 53 e 40, importados
      ligas.ts         formato, faixa de Força e acessos de cada divisão
      calendario.ts    tabela da NFL (17 jogos em 18 semanas) e das outras ligas
      classificacao.ts aproveitamento e desempates
      playoffs.ts      mata-mata de cada formato, fase a fase
      temporada.ts     temporada das seis ligas, acesso e rebaixamento
      ia.ts            plano de jogo da IA
  data/              ← times, ligas, paleta, nomes (gerado a partir de /data)
  state/             ← store, ações, salvar e carregar
  worker/            ← ponte para rodar o motor fora da thread principal
  ui/
    telas/           ← uma pasta por tela do doc 06
    componentes/     ← Escudo, Placar, LinhaJogador, TabelaLiga, Folha...
    tema/            ← tokens.css, fontes
  i18n/
tests/
  engine/            ← unitários e de calibragem
  e2e/
```

O motor recebe estado e devolve estado novo mais uma lista de eventos. Nunca lê relógio, `Math.random` ou armazenamento.

## 3. Determinismo

- Todo sorteio passa por `Rng` com semente (algoritmo `mulberry32` ou `sfc32`).
- A semente do save e um contador avançam a cada uso. Mesmo save + mesmas decisões = mesmo resultado.
- Isso permite testes reproduzíveis, relato de bugs com semente e replays.

## 4. Modelo de dados (resumo)

```ts
type Esporte = 'futebol' | 'gridiron';

type Jogador = {
  id: string; nome: string; nacionalidade: string; idade: number;
  posicao: PosicaoFutebol | PosicaoGridiron;
  forca: number;            // 1–99
  condicao: number;         // 0–100
  moral: 'baixa' | 'normal' | 'alta';
  disciplina: 'calmo' | 'normal' | 'esquentado';
  salario: number; contratoAte: number;
  situacao: Situacao;       // disponível, lesionado, suspenso
  aVenda: null | { preco: number };
  importado?: boolean;      // só gridiron
  stats: StatsTemporada;
};

type Clube = {
  id: string; nome: string; sigla: string; cidade: string;
  cores: [CorUniforme, CorUniforme];
  escudo: { formato: FormatoEscudo; padrao: PadraoEscudo };
  ligaId: string; divisao: number; grupo?: string;
  prestigio: number; elenco: string[];           // ids
  tatica: TaticaFutebol | PlanoGridiron;
  financas: { saldo: number; divida: number; ingresso: number; extrato: Lancamento[] };
  estadio: { capacidade: number; obra: null | { lugares: number; prontoNaSemana: number } };
  estrutura: number;                             // centro de treinamento e base (doc 02, seção 6)
  confianca: number;                             // confiança da diretoria no técnico, 0–100
  tecnicoId: string;                             // todo clube tem um técnico, humano ou da IA
};

type Tecnico = {
  id: string; nome: string;
  controle: { tipo: 'humano'; modo: 'sorteio' | 'livre' } | { tipo: 'ia' };
  reputacao: number;                             // 0–100; no gridiron vale dentro da liga atual
  estilo: EstiloFutebol | EstiloGridiron;        // postura e formação preferidas, ou plano preferido
  clubeId: string | null;                        // null = sem clube
  historico: PassagemPorClube[];
};

type Competicao = {
  id: string; nome: string;
  formato: 'liga' | 'mataMata' | 'gruposMataMata';
  participantes: string[];
  fases: Fase[];            // rodadas, jogos, resultados
};

type Save = {
  versao: number; esporte: Esporte; semente: number; contadorRng: number;
  modo: { tipo: 'mundo'; pais: string } | { tipo: 'classico'; divisoes: 4 | 8 };   // só futebol; no gridiron é sempre 'mundo'
  temporada: number; semana: number;
  tecnicos: Record<string, Tecnico>;      // humanos e da IA, com e sem clube
  clubes: Record<string, Clube>;
  jogadores: Record<string, Jogador>;
  competicoes: Record<string, Competicao>;
  historico: RegistroTemporada[];
  opcoes: Opcoes;
};
```

Uniões discriminadas no lugar de campos opcionais soltos. Nada de `any` nem de `as`. No código, o jogador é uma união discriminada por esporte (`esporte: 'futebol'` com posições G, D, M, A; `esporte: 'gridiron'` com as dez posições e `importado`), em vez de um tipo só com as posições dos dois esportes.

### Evento de partida

O motor devolve o resultado e uma linha do tempo de eventos (`{ minuto, tipo, clubeId, jogadorId? }`). A rodada ao vivo só **reproduz** essa linha do tempo no relógio; a partida já foi calculada. Se o técnico pausa e muda algo, o motor recalcula do minuto atual em diante com o novo estado.

**Como ficou na Fase 2.** Cada partida tem semente própria, derivada do save (`temporada:data:competição:jogo`). Uma mudança do técnico vira `{ t, lado, escalacao }` e a partida é refeita com a mesma semente e a lista de mudanças: tudo antes de `t` sai idêntico, então o replay continua sem emenda (`situacaoNoInstante` mostra quem está em campo no instante da pausa). Os outros jogos andam pelo relógio do jogo do técnico: aparece o que aconteceu até o mesmo minuto de cada um. A rodada de uma divisão leva poucos milissegundos, então roda na thread principal; o Web Worker fica para a simulação pesada (laboratório e, na Fase 5, a semana de todos os países). A rodada em andamento não é salva: sair no meio recomeça a rodada do mesmo jeito, porque as sementes são as mesmas.

## 5. Persistência

- Um banco IndexedDB `prancheta`, com as coleções `saves` (até 5 espaços + 1 automático) e `edicoes` (pacotes do editor; banco na versão 2 desde a Fase 6). Na Fase 8 o banco passou à versão 3, com a coleção `gridiron` (um espaço automático da carreira do gridiron, formato `prancheta-gridiron` versão 1, validado por `src/engine/gridiron/jogo/save.ts`). Um pacote de edições é um JSON `{formato: 'prancheta-edicoes', versao: 1, esporte, times: {id: {nome, sigla, cidade, cores, formato, padrao}}}`, validado na leitura (`src/data/edicoes.ts`); `esporte` é `futebol` ou `gridiron`, e cada um é guardado com a sua chave (não mudou a versão do banco nem a do pacote: o valor `gridiron` é novo, o formato é o mesmo). O código de compartilhamento (`src/ui/jogo/compartilhar.ts`) é a lista das edições comprimida em base64 de URL, com prefixo `P1.` (futebol) ou `G1.` (gridiron), e passa pela mesma validação. Ids desconhecidos são ignorados, campo inválido recusa o pacote inteiro. As edições valem para jogos novos; o save guarda os clubes já editados. As preferências (tema, som, velocidade, menos movimento) ficam no `localStorage` (`prancheta:preferencias`), também validadas na leitura. **Na Fase 2**: espaço automático (salvo a cada rodada e a cada mudança de escalação) e três espaços manuais, na aba Clube. Todo save lido passa pela validação de `src/engine/futebol/jogo/save.ts` antes de entrar no jogo; save danificado é recusado com aviso.
- Campo `versao` no save e funções de migração encadeadas (`v1→v2→v3→v4→v5`). Nunca quebrar save antigo sem migração. **Versão 2 (Fase 3)**: finanças de cada clube (saldo, dívida, estádio, ingresso, estrutura, obra, extrato das últimas 10 semanas), jogadores com preço de venda, jogos e gols na temporada, e no save a lista de transferências, as propostas e os recados da semana. `migrarV1` (em `jogo/save.ts`) dá a um save da versão 1 as finanças iniciais de cada clube e um mercado vazio; o teste está em `tests/engine/economia.test.ts`. **Versão 3 (Fase 4)**: técnicos com número de demissões, clubes com a confiança da diretoria, convites, a vez de cada técnico humano (`vez`), fatos da carreira, recados com o técnico a quem se destinam e histórico com desfecho, reputação e artilheiro. `migrarV2` faz a ponte; saves da versão 1 passam pelas duas migrações em cadeia (teste em `tests/engine/carreira.test.ts`). **Versão 4 (Fase 5)**: modo de jogo (`modo`: Mundo com o país do início, ou Clássico com 4 ou 8 divisões), ligas com `piramide` no lugar de `pais`, as copas (`copas`, com grupos, fases, confrontos, etapas e prêmios), datas com `meio` (meio de semana), resumo dos jogos com pênaltis e histórico com as copas ganhas. `migrarV3` converte: o modo vira Mundo com o país do save, as copas começam na temporada seguinte; saves das versões 1 a 3 passam pela cadeia toda (teste em `tests/engine/mundo.test.ts`). **Versão 5 (Fase 10)**: jogadores com `deLeilao` (a trava da venda) e, no save, `leiloes` (quantos jogadores do leilão da data cada técnico humano já viu decididos). Os sorteados não são guardados: saem sempre iguais da semente e da data. `migrarV4` marca todos como fora de leilão (teste em `tests/engine/leilao.test.ts`). **Versão 7 (Fase 16)**: `peneiras` (garotos à espera, por clube), `emprestimos` (jogador → clube dono), `clausulas` (jogador vendido → quem recebe parte da próxima venda) e `continental` no Modo Clássico. `migrarV6` começa tudo vazio e desligado (teste em `tests/engine/base-emprestimos.test.ts`). **Versão 8 (Fase 17)**: `historia` (livro de recordes), `retrospectos` (por técnico humano) e `desafio` (a semana, ou nulo). `migrarV7` monta o livro com os campeões do histórico (teste em `tests/engine/historia.test.ts`). O desafio da semana é salvo no espaço `desafio` das coleções `saves` e `gridiron`, sem tocar no espaço automático; as notas ficam no `localStorage` (`prancheta:desafio`).
- **Worker (Fase 18)**: as contas pesadas (virada de temporada, entressafra, semanas sem jogo) estão em `src/worker/tarefas.ts` e rodam fora da tela por `calcular` (`src/worker/motor.ts`). Sem worker no aparelho, a mesma conta roda na tela. Se o jogador trocar de carreira no meio, o resultado é descartado (`src/ui/jogo/useCalculo.ts`).
- As letras dos atalhos ficam nas preferências (`atalhos`); as dicas lidas, no `localStorage` (`prancheta:dicas`).
- Exportar e importar save como arquivo `.prancheta` (JSON comprimido).
- Tamanho esperado: 1 a 3 MB por save do futebol com todos os países.

## 6. Dados dos times

- A fonte editável são os CSV em `/data`. Um script (`npm run dados`) valida e gera `src/data/*.ts` tipado.
- Validações: nome único por modo, cores dentro da paleta, contagem de times por divisão batendo com a tabela de ligas.
- A ordem das linhas dentro de cada divisão define a força relativa (primeiro = mais forte).

## 7. IA dos técnicos adversários

- Escala sempre a melhor formação disponível entre 3 preferidas do clube.
- Cada técnico da IA tem um **estilo**: uma postura preferida (retranqueiro, equilibrado ou ofensivo) e uma formação preferida, sorteados na criação do técnico e visíveis para o jogador no pré-jogo.
- Postura: em 70% dos jogos, a do estilo. Nos outros 30%, a regra geral: ofensiva em casa contra time mais fraco, retranca fora contra time mais forte, equilibrada no resto.
- O técnico leva o estilo consigo quando troca de clube.
- Mercado: compra quando tem caixa e posição carente; vende quando o saldo fica negativo; nunca deixa o elenco abaixo do mínimo.
- Nos outros países, a gestão é resumida (só evolução, aposentadoria e reposição).

## 8. Testes e calibragem

- **Unitários**: tabela e desempates, rodízio, finanças, valores de mercado, migrações de save.
- **Propriedades**: todo calendário gerado tem cada time jogando uma vez por rodada; turno e returno espelhados.
- **Protótipo de referência**: `tools/calibragem/` tem os scripts em Python e um núcleo em C (`nucleo.c`, com as mesmas fórmulas, só para acelerar as simulações longas): `futebol.py` e `gridiron.py` (motores de partida) e `economia_futebol.py` e `economia_gridiron.py` (várias temporadas com elenco individual), `ligas_gridiron.py` (primeira versão do formato das outras ligas), `mundo_futebol.py` (dez países, copas continentais, reputação, demissão e convites), `tatica_futebol.py`, `planos_gridiron.py` e `mundo_gridiron.py` (seis ligas, importados, finanças e escada de carreira). Rodam as fórmulas dos docs 02 e 04 e batem as metas. O motor em TypeScript deve reproduzir as mesmas faixas.
- **Outros scripts do protótipo**: `mundo_futebol.py` e `mundo_gridiron.py` (mundo completo e carreira), `classico_futebol.py` (Modo Clássico), `tatica_futebol.py`, `intervalo_futebol.py` e `planos_gridiron.py` (valor das decisões do jogador). A lista com os comandos está no README.
- **Dados reais de referência do gridiron**: conjunto público nflverse (`nfldata/data/games.csv` e `stats_team_reg_<ano>.csv`), usado só para calibrar; nada dele entra no jogo.
- **Calibragem**: `npm run calibrar` simula 10.000 partidas e 50 temporadas e imprime as métricas das metas dos docs 02 e 04. Falha se alguma sair da faixa. As metas entram por fase: partida e liga na Fase 1, economia na Fase 3, carreira na Fase 4, mundo e Modo Clássico na Fase 5, gridiron na Fase 7.
- **Telas por imagem (Fase 18)**: o projeto `telas` do Playwright compara 15 telas com as imagens de `tests/telas/imagens`, com saves de semente fixa e relógio parado. Aceita até 1% de pontos diferentes. Roda junto com `npm run e2e` e na integração contínua. Mudou a tela de propósito? `npm run telas -- --update-snapshots`, e as imagens novas entram no PR.
- **Fluxo completo**: Playwright cria jogo, joga 3 rodadas, salva, recarrega e confere o estado. Roda em dois motores: Chromium (tamanho de um Android) e WebKit, o do Safari (tamanho de um iPhone, `npm run e2e:iphone`). Na integração contínua, os dois correm ao mesmo tempo.
- Integração contínua roda lint, tipos, testes e calibragem a cada PR.

## 9. Convenções de código

- Exportações nomeadas, nunca `default`.
- Funções puras e retornos antecipados.
- `async/await` em vez de cadeias de `.then`.
- Componentes React puros; nada de `useEffect` para buscar dados (leitura assíncrona do save via Suspense).
- Identificadores do domínio em português (`Clube`, `rodada`, `escalacao`), sem acentos. Termos técnicos de programação em inglês.
- Commits no padrão Conventional Commits, em português, sem linha de atribuição a ferramentas.
- Uma fase do roteiro por branch e por PR, com nome que diga o que está sendo construído (`feat/motor-de-liga`, `feat/rodada-ao-vivo`).
