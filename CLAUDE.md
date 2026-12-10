# Instruções para programar o Prancheta

## Contexto

O dono do projeto (Lucio) não é programador. Ele dirige o produto e testa no celular e no Mac; todo o código é escrito por você. Explique decisões em português, de forma direta e curta, e avise quando houver mais detalhe disponível.

O plano completo está em `docs/`. **Leia os nove documentos antes de escrever código** e trate-os como a especificação. Se algo no plano parecer errado ou inviável, aponte e proponha a alternativa antes de divergir.

## Ordem de trabalho

1. Siga `docs/08-roteiro.md`, uma fase por vez, na ordem.
2. Uma branch por fase, com o nome indicado no roteiro (ou outro que descreva o que está sendo construído). Nunca trabalhe direto na `main`.
3. Ao terminar a fase: confira o critério "Pronto quando", abra o PR, e depois de integrado comece a próxima.
4. Suba as mudanças no repositório sempre que houver progresso.
5. Mantenha o `README.md` atualizado: o que o sistema é, como instalar, rodar, testar e publicar.

## Regras de código

- TypeScript `strict`. Proibido `any` e `as`. Use uniões discriminadas e validação na borda (leitura de save e de CSV).
- Exportações nomeadas. Retornos antecipados. `async/await`.
- React: componentes puros, nada de `useEffect` para buscar dados, Suspense para leitura assíncrona.
- `src/engine/` é TypeScript puro: não importa React, DOM, armazenamento, relógio nem `Math.random`. Todo sorteio usa o `Rng` com semente.
- Domínio em português sem acento nos identificadores (`Clube`, `rodada`, `escalacao`).
- Todo texto de interface passa por chave de tradução (`src/i18n/pt-BR`).
- Cores e fontes só pelos tokens de `docs/05-marca-e-identidade.md`. Times usam só a paleta de 16 cores.

## Regras de produto

- Os cinco pilares de `docs/01-visao-e-pilares.md` decidem qualquer dúvida de escopo. Na dúvida, o mais simples vence.
- Nada de nomes, escudos ou marcas reais de clubes, ligas, torneios ou atletas no jogo. Ver `docs/09-nomes-e-dados.md`.
- Não use o nome "Elifoot" em nenhum texto do jogo ou de divulgação.
- Números de balanceamento do plano são valores iniciais: ajuste por simulação até bater as metas de calibragem, e registre no documento o valor final.

## Segunda conferência (obrigatória)

O plano já passou por uma primeira conferência de nomes e de números. A segunda é sua:

- **Números**: rode `python3 futebol.py` e `gridiron.py` dentro de `tools/calibragem/`, confira com as tabelas dos docs 02 e 04 e, ao implementar o motor em TypeScript, reproduza as mesmas faixas. Trate os "pontos abertos" desses documentos.
- **Economia**: `economia_futebol.py` (finanças, mercado e evolução em 20 temporadas) e `economia_gridiron.py` (teto salarial e draft em 30 temporadas) também já rodam e batem as metas. Reproduza os resultados com o motor real. `ligas_gridiron.py` confere o formato das outras cinco ligas. `mundo_futebol.py` simula os dez países, as copas continentais e a carreira (reputação, confiança, demissão, convites). Decisão já tomada pelo dono do projeto, nos dois esportes: o rendimento do time depende da reputação do técnico (doc 02, seção 7; doc 04, seção 8). `mundo_gridiron.py` faz o mesmo para as seis ligas do gridiron. **Decisões já tomadas pelo dono do projeto (10/12/2026):** (1) as decisões táticas pesam mais, por meio do encaixe entre posturas e do estilo visível do técnico adversário, e **o jogo não tem modos fácil, normal ou difícil** (doc 02, seções 4.1 e 7); (2) o bônus de reputação do técnico tem limite de ±12%, e o que o jogador ganha com as próprias decisões entra por cima (doc 02, seção 7; doc 04, seção 8); (3) o futebol tem dois modos, Mundo e Clássico, este com 4 ou 8 divisões de 20 times (doc 03, seção 7; `classico_futebol.py`); (4) a Superliga Brasil do gridiron tem três divisões e 56 times, e a carreira clássica começa na D3 (doc 04, seções 2 e 8); (5) divisões vizinhas têm faixas de Força que se sobrepõem, no Modo Clássico e na Superliga, porque foi isso que destravou a subida nas simulações. As referências da NFL vêm do conjunto público nflverse, não de memória: baixe de novo e repita a tabela do doc 04, seção 5.3, antes da Fase 7.
- **Nomes**: os 444 nomes já foram comparados com listas de clubes reais (`data/checagem-de-nomes.md`). Antes da Fase 6, repita a comparação onde as listas vieram incompletas e faça a consulta de marcas.
- **Liga Nacional do gridiron**: segue o formato atual da NFL sem simplificação. Isso é inegociável para o dono do projeto. Reconfira o formato vigente antes da Fase 7.

## Testes

- Motor sempre com teste. `npm run calibrar` precisa passar antes de qualquer PR que toque no motor.
- Mudança no formato do save exige migração e teste da migração.

## Commits e PRs

- Conventional Commits em português (`feat: rodada ao vivo com intervalo`).
- Sem linhas de atribuição a ferramentas de IA em commits e PRs.
- PR com: o que entrou, como testar no celular, o que ficou para depois.

## Publicação

GitHub Pages via GitHub Actions, a cada integração na `main`. O jogo precisa funcionar em subcaminho (`/prancheta/`) e offline.
