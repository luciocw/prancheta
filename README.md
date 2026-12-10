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

**Fase de planejamento concluída. Nenhum código de jogo ainda.** Este repositório contém o plano completo e os dados iniciais. A execução começa pela Fase 0 do [roteiro](docs/08-roteiro.md).

## Como este repositório está organizado

```
README.md      este arquivo
CLAUDE.md      instruções para quem (ou o que) for programar
docs/          o plano do jogo, em 9 documentos
data/          times dos dois modos, em CSV
brand/         rascunho do logo e, depois, as peças gráficas
tools/         protótipo em Python que simula e calibra os motores de partida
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
python3 mundo_gridiron.py carreira     # técnico humano da Superliga Brasil D3 à Liga Nacional
```

Os motores de partida só precisam do Python 3. As simulações longas (`mundo_*`, `tatica_*`, `planos_*`, `economia_gridiron`) usam um núcleo em C (`nucleo.c`) que se compila sozinho na primeira execução e precisa do `gcc`. Cada script imprime as métricas que os documentos 02 e 04 usam como meta. Os dois últimos aceitam semente e número de temporadas (`python3 economia_futebol.py 7 20`).

## Como começar a executar

1. Ler o `CLAUDE.md` e os documentos na ordem.
2. Abrir a branch da Fase 0 (`chore/fundacao-do-projeto`) e seguir o [roteiro](docs/08-roteiro.md).
3. Cada fase termina com PR para a `main`, publicação no GitHub Pages e teste no celular.

Quando o projeto tiver código, esta seção passa a trazer os comandos de instalação, desenvolvimento, testes e publicação.

## Tecnologia prevista

TypeScript estrito, React, Vite, PWA offline, IndexedDB para os saves, Vitest e Playwright para testes, GitHub Actions e GitHub Pages para publicar. Sem servidor e sem contas. Detalhes em [07 · Arquitetura](docs/07-arquitetura.md).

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

## Avisos

- Projeto independente, sem vínculo com clubes, ligas, federações ou outros jogos.
- Nomes de ligas reais aparecem na documentação apenas como referência de formato.
- Licença ainda não definida: todos os direitos reservados até segunda ordem.
