<p align="center">
  <img src="brand/banner-readme.svg" alt="Prancheta: você escala, a rodada decide" width="100%">
</p>

# Prancheta

Jogo de gestão esportiva no espírito dos managers clássicos dos anos 90: você escala o time, cuida do caixa e assiste à rodada inteira acontecer ao mesmo tempo. Simples de aprender, feito para o celular.

> *Você escala. A rodada decide.*

Dois modos sobre o mesmo motor:

- **Prancheta Futebol**: Brasil (Séries A a D), Inglaterra, Espanha, Itália, Alemanha, Portugal, Argentina, Uruguai, Chile e Colômbia, com copas nacionais e continentais.
- **Prancheta Gridiron**: futebol americano em seis ligas (EUA, liga de primavera dos EUA, México, Alemanha, Áustria e Brasil), com uma carreira que sobe de liga em liga.

Todos os times, jogadores e competições são fictícios, e o jogo traz um editor para renomear tudo.

## Situação do projeto

**As fases 0 a 18 do roteiro estão concluídas; o MVP está pronto para o teste do dono do projeto.** Dá para jogar o futebol em **dez países** (Modo Mundo, 292 clubes) ou no **Modo Clássico** (uma pirâmide de 4 ou 8 divisões de 20 times e a Grande Copa), sozinho ou com **até 4 técnicos no mesmo aparelho** (cada um escala na sua vez, a rodada ao vivo é uma só e o intervalo passa por todos). Além da mesa com o elenco e a ficha do jogador, rodada ao vivo, Tabela, Mercado e Clube com caixa, banco, estádio e estrutura, agora há **reputação** que mexe no rendimento do time, **confiança da diretoria** com demissão, **convites** de outros clubes, tela de técnico sem clube, sala de troféus e histórico, e a folha de carreira no fim da temporada. Há copas nacionais com mata-mata e pênaltis, Supercopa, as quatro copas continentais e a Taça dos Dois Mundos, e convites de clubes de outros países. A Fase 6 trouxe **escudos desenhados** (6 formatos, 8 padrões), **editor de times** (nome, sigla, cidade, cores e escudo, com exportação e importação do pacote e um link para compartilhar as edições com outras pessoas, nos dois esportes), tela de **Opções** (som, velocidade padrão, tema claro/escuro/automático, menos movimento, exportar e importar o save, apagar tudo), sons da partida, dicas do auxiliar no primeiro jogo, atalhos de teclado e ajustes de contraste. Depois dela, a interface ficou mais enxuta para jogar rápido: **mesa única** (recados, adversário, tática e elenco numa tela; Tabela, Mercado e Clube abrem em janelas), cores do clube no topo e no elenco, rodada ao vivo com todas as divisões do país em faixas nas cores dos times, Tabela com as divisões lado a lado, substituições só no intervalo, velocidade 4× como padrão e atalhos de uma tecla no desktop (**?** mostra a lista). O motor do **futebol americano** (gridiron) já roda por baixo: as seis ligas, a tabela da Liga Nacional no formato da NFL, playoffs, acesso e rebaixamento, calibrados contra dados reais (`npm run calibrar`). Desde a Fase 8, o **futebol americano** também é jogável: em Novo jogo, escolha Futebol americano e comece na carreira clássica (um time da terceira divisão brasileira, subindo de liga por convite) ou escolha qualquer time das seis ligas. Há Escritório, Elenco, Plano de jogo, Tabela, Clube com a escada da carreira, rodada ao vivo com a faixa de campo e o plano no intervalo, fim de temporada e convites. A Fase 9 revisou o código, simulou 100 temporadas de cada modo sem precisar rebalancear e deixou a [lista de melhorias](docs/10-melhorias.md) para depois do MVP. A Fase 10 trouxe o **leilão entre rodadas** no futebol: depois de cada data, um aviso na mesa abre a disputa por dois jogadores sem clube, com lances de salário contra os clubes da sua divisão. A Fase 11 deu ao técnico do futebol americano a **gestão do elenco**: agentes livres, importados, trocas, renovação, dispensa e escalação à mão, com as regras e a meta de cada divisão na tela. Na Fase 12, o técnico escolhe os calouros no **draft** e na **peneira**, ou deixa com o auxiliar. A Fase 13 trouxe os **números de cada jogador** (jardas, TDs, sacks), os líderes e os **prêmios da temporada** no futebol americano, e a **ficha com a carreira** nos dois esportes. Na Fase 14, o futebol americano ganhou **onde gastar o caixa** (centro de treino, olheiros e estádio), as contas por semana, o **relatório de olheiro** e o **pedido de tempo**. Na Fase 15, vieram a **troca de escolhas do draft** e a **disputa por agentes livres**. A Fase 16 deu ao futebol a **peneira da base**, o **empréstimo de jogadores**, a **cláusula de venda futura** e as **copas continentais no Modo Clássico**, como opção. O Laboratório do motor continua na abertura. A Fase 17 trouxe **clássicos** que pesam na confiança, **conquistas e recordes**, a **campanha em imagem** para compartilhar e o **desafio da semana**, com o mesmo time e a mesma sorte para todos. A Fase 18 trouxe **dicas** na primeira temporada, a **virada de temporada fora da tela** (sem travar em celular lento), **atalhos de teclado configuráveis** e testes que comparam as telas por imagem.

Endereço publicado: **https://luciocw.github.io/prancheta/**

## Como este repositório está organizado

```
README.md      este arquivo
CLAUDE.md      instruções para quem (ou o que) for programar
docs/          o plano do jogo, em 9 documentos
data/          times dos dois modos, em CSV, e listas de nomes
brand/         logo e peças gráficas
prototipos/    ideias jogáveis fora do jogo publicado (mesa única)
tools/         protótipo em Python que simula e calibra os motores de partida
src/           o jogo (TypeScript + React)
  engine/        motor puro, sem interface: partida, liga, finanças, carreira
  data/          paleta, tipos e os dados gerados a partir de /data
  ui/            telas, componentes e tema
  i18n/          textos da interface (pt-BR)
tests/         testes do motor, dos dados, da interface, de calibragem e do navegador
scripts/       geração dos dados tipados e dos ícones
public/        ícones do app e favicon
```

### O plano

| Documento | Conteúdo |
|---|---|
| [01 · Visão e pilares](docs/01-visao-e-pilares.md) | O que é o jogo, decisões já tomadas, o que fica de fora |
| [02 · Futebol: jogabilidade](docs/02-futebol-jogabilidade.md) | Ciclo do jogo, jogador, escalação, motor de partida, mercado, finanças, carreira |
| [03 · Futebol: competições](docs/03-futebol-competicoes.md) | Ligas, copas, torneios continentais, calendário, premiação |
| [04 · Futebol americano](docs/04-futebol-americano.md) | As seis ligas, posições, plano de jogo, motor por campanha |
| [05 · Marca e identidade](docs/05-marca-e-identidade.md) | Logo, cores, tipografia, escudos gerados, tom de voz, peças gráficas |
| [06 · Interface e experiência](docs/06-ui-ux.md) | Navegação, todas as telas, rodada ao vivo, acessibilidade |
| [07 · Arquitetura](docs/07-arquitetura.md) | Stack, estrutura de pastas, modelo de dados, save, testes |
| [08 · Roteiro](docs/08-roteiro.md) | Dez fases, cada uma com branch e critério de pronto |
| [09 · Nomes e dados](docs/09-nomes-e-dados.md) | Política de nomes fictícios, formato dos CSV, geração de jogadores |

### Os dados

| Arquivo | Conteúdo |
|---|---|
| [`data/futebol-times.csv`](data/futebol-times.csv) | 292 times de 10 países, com cidade e cores |
| [`data/futebol-americano-times.csv`](data/futebol-americano-times.csv) | 152 times de 6 ligas, com conferência, cidade e cores |
| [`data/futebol-classico.csv`](data/futebol-classico.csv) | 160 clubes do Modo Clássico em 8 divisões de 20 (gerado) |
| [`data/nomes/`](data/nomes) | Listas de prenomes e sobrenomes por nacionalidade, apelidos e combinações bloqueadas |
| [`data/textos/pt-BR.json`](data/textos/pt-BR.json) | Textos-semente: manchetes, relato da rodada, recados e frases da diretoria |
| [`brand/`](brand) | Logo, ícone, banner e demais peças em SVG (geradas por `tools/marca/gerar_marca.py`); em `brand/loja/`, destaque, capturas e maquetes de tela (`gerar_loja.py`) |
| [`data/checagem-de-nomes.md`](data/checagem-de-nomes.md) | Registro das conferências dos nomes: 62 trocas na primeira, 57 na segunda (contra listas de clubes reais) |

Dentro de cada divisão, a ordem das linhas é a ordem de força.

### A simulação

```
cd tools/calibragem
python3 futebol.py              # motor de partida do futebol
python3 gridiron.py             # motor de partida do futebol americano
python3 economia_futebol.py            # 20 temporadas: finanças, mercado, evolução, copa, lesões
python3 economia_futebol.py humano     # técnico humano tentando explorar a economia
python3 economia_gridiron.py           # 30 temporadas da Liga Nacional: teto, draft, playoffs
python3 ligas_gridiron.py              # primeira versão, sem elenco, do formato das outras ligas
python3 mundo_futebol.py               # 10 países, copas continentais e carreira dos técnicos
python3 mundo_futebol.py carreira      # carreira de um técnico humano, da Série D à elite
python3 mundo_futebol.py condutas      # quanto rendem o rodízio do elenco e o mercado agressivo
python3 classico_futebol.py 4          # Modo Clássico: pirâmide única com 4 (ou 8) divisões de 20
python3 classico_futebol.py carreira 4 # carreira no Modo Clássico
python3 intervalo_futebol.py           # quanto vale mexer na postura no intervalo
python3 tatica_futebol.py              # quanto vale escolher bem a formação e a postura
python3 planos_gridiron.py             # equilíbrio do plano de jogo do futebol americano
python3 decisoes_gridiron.py           # quanto vale escolher bem o plano de jogo
python3 cansaco_futebol.py             # cansaço em campo e valor das substituições
python3 caixa_gridiron.py              # caixa semana a semana do futebol americano
python3 economia_gridiron.py gestao    # quanto vale escolher bem no draft
python3 mundo_gridiron.py              # seis ligas com elenco, importados e finanças
python3 mundo_gridiron.py freio        # compara freios de dinastia
python3 mundo_gridiron.py carreira     # técnico humano da Grande Liga Brasileira D3 à Liga Nacional
```

Os motores de partida só precisam do Python 3. As simulações longas (`mundo_*`, `tatica_*`, `planos_*`, `economia_gridiron`) usam um núcleo em C (`nucleo.c`) que se compila sozinho na primeira execução e precisa do `gcc`. Cada script imprime as métricas que os documentos 02 e 04 usam como meta. Os dois últimos aceitam semente e número de temporadas (`python3 economia_futebol.py 7 20`).

## Como instalar e rodar

Precisa do Node 22 ou mais novo.

```
npm install          # instala as dependências
npm run dev          # abre o jogo em modo de desenvolvimento (http://localhost:5173/prancheta/)
npm run build        # gera a versão de produção em dist/
npm run preview      # serve a versão de produção (http://localhost:4173/prancheta/)
```

### Testes e conferências

```
npm run lint         # regras de código (sem any, sem as, motor isolado da interface)
npm run tipos        # TypeScript estrito
npm test             # testes do motor, dos dados e das telas
npm run calibrar     # simulação em massa: confere as metas dos docs 02 e 04
npm run longo        # 100 temporadas de cada modo (cerca de 10 minutos; fora do npm test)
npm run e2e          # abre o jogo num navegador de celular e testa o fluxo (inclui offline)
npm run e2e:iphone   # o mesmo fluxo no motor do Safari (antes: npx playwright install webkit)
npm run telas        # só compara as 15 telas principais com as imagens guardadas
```

### Dados e ícones

```
npm run dados        # valida os CSV e as listas de /data e gera src/data/gerado/
npm run icones       # gera os PNG do app a partir de brand/icone*.svg
npm run capturas     # gera as capturas de tela da loja em brand/loja/ (jogo real, 1290×2796)
```

A fonte editável dos times e dos nomes são os arquivos de `data/`. Depois de mudar um deles, rode `npm run dados`: ele recusa cor fora da paleta, nome repetido e contagem de times errada por divisão.

### Publicação

Cada integração na `main` publica sozinha no GitHub Pages (`.github/workflows/publicar.yml`), no endereço `/prancheta/`. A integração contínua (`ci.yml`) roda lint, tipos, testes, calibragem, build e o teste no navegador em cada PR. O jogo funciona offline depois da primeira visita e pode ser instalado pelo navegador ("Adicionar à tela de início").

### Como trabalhar no projeto

1. Ler o `CLAUDE.md` e os documentos na ordem.
2. Seguir o [roteiro](docs/08-roteiro.md): uma branch e um PR por fase.
3. Cada fase termina com PR para a `main`, publicação no GitHub Pages e teste no celular.

## Tecnologia

TypeScript estrito, React 19, Vite, PWA offline, IndexedDB para os saves, Vitest e Playwright para testes, GitHub Actions e GitHub Pages para publicar. Sem servidor e sem contas. Detalhes em [07 · Arquitetura](docs/07-arquitetura.md).

## Roteiro resumido

| Fase | Entrega |
|---|---|
| 0 | Fundação do projeto e PWA publicada |
| 1 | Motor de liga e de partida do futebol, calibrado |
| 2 | Jogo jogável com rodada ao vivo |
| 3 | Finanças, mercado, lesões e evolução |
| 4 | Carreira do técnico e vários técnicos no mesmo aparelho |
| 5 | Demais países e copas |
| 6 | Acabamento visual, editor e acessibilidade |
| 7 | Gridiron: motor e ligas |
| 8 | Gridiron: telas, draft, teto salarial |
| 9 | Revisão geral antes do MVP |
| 10 | Leilão entre rodadas no futebol |
| 11 | Gestão do elenco no futebol americano |
| 12 | Draft e peneira pelo técnico |
| 13 | Números, prêmios e ficha com carreira |
| 14 | Caixa, olheiros e pedido de tempo no futebol americano |
| 15 | Troca de escolhas do draft e disputa por agentes livres |

## Avisos

- Projeto independente, sem vínculo com clubes, ligas, federações ou outros jogos.
- Nomes de ligas reais aparecem na documentação apenas como referência de formato.
- Licença ainda não definida: todos os direitos reservados até segunda ordem.
