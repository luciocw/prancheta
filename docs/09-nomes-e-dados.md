# 09 · Nomes, dados e cuidados de marca

Este documento não é parecer jurídico. Antes de publicar em loja, vale uma consulta com advogado de propriedade intelectual.

## 1. Política de nomes

O jogo será publicado, então **nada licenciável entra por padrão**:

- Sem nomes, apelidos, escudos, mascotes ou uniformes de clubes reais.
- Sem nomes de atletas e técnicos reais.
- Sem nomes de ligas e torneios reais (NFL, UFL, LFA, GFL, AFL, Libertadores, Champions League, Super Bowl, Brasil Bowl etc.). Esses nomes aparecem neste repositório só como referência de formato.
- "Elifoot" é marca de terceiros: não usar em nome, descrição de loja, telas ou material de divulgação.

O que se usa:

- **Nomes de cidades, regiões, rios e acidentes geográficos**, que são de uso livre.
- Substantivos comuns e apelidos inventados.
- A paleta de 16 cores. Combinações de cores lembram clubes da mesma cidade de propósito, mas sem reproduzir desenho de uniforme ou escudo.

O **editor de times** permite que cada jogador renomeie tudo no próprio aparelho e compartilhe pacotes de edição por arquivo. O jogo não distribui pacotes com nomes reais.

## 2. Checagem obrigatória antes do lançamento

Uma primeira conferência dos 444 nomes trocou 62 deles, e uma segunda, contra listas de clubes reais, trocou mais 57; o registro completo, com o método, os limites e o que ainda falta, está em `data/checagem-de-nomes.md`. Várias listas de clubes reais vieram incompletas e clubes pequenos podem ter escapado. Antes da Fase 6 e de novo na Fase 9:

1. Repetir a comparação onde as listas vieram incompletas e buscar os nomes de risco baixo um a um.
2. Reconferir os apelidos em inglês do gridiron contra franquias profissionais e universitárias dos EUA.
3. Consultar o INPI para "Prancheta" na classe de jogos e software.
4. Registrar as trocas em `data/checagem-de-nomes.md`.

## 3. Arquivos de dados

### `data/futebol-times.csv` (292 times)

Colunas: `pais;divisao;nome;cidade;regiao;cor1;cor2`

| País | Divisões × times | Total |
|---|---|---|
| BR | 4 × 16 | 64 |
| EN, ES, IT, DE, PT, AR | 2 × 16 cada | 192 |
| UY, CL, CO | 1 × 12 cada | 36 |

### `data/futebol-americano-times.csv` (152 times)

Colunas: `liga;divisao;grupo;nome;cidade;cor1;cor2`

| Código | Liga no jogo | Times |
|---|---|---|
| US1 | Liga Nacional | 32 (8 grupos de 4) |
| US2 | Liga da Primavera | 8 |
| MX | Liga Mexicana | 10 |
| DE | Liga Alemã 1 e 2 | 14 + 16 |
| AT | Liga Austríaca 1 e 2 | 8 + 8 |
| BR | Grande Liga Brasileira D1, D2 e D3 | 16 + 16 + 24 |

### `data/futebol-classico.csv` (160 times)

Clubes do Modo Clássico, gerados por `tools/dados/gerar_classico.py` a partir de `futebol-times.csv` (cota por país do doc 03, seção 7). Colunas: `divisao;ordem;nome;cidade;pais;cor1;cor2`. O jogo de 4 divisões usa as divisões 1 a 4; o de 8, todas. Não editar à mão: mudar o CSV de origem ou a cota e gerar de novo.

Composição atual: 1ª a 3ª divisão bem misturadas (Brasil 3 a 4, Inglaterra, Espanha, Itália e Alemanha 3 a 4 cada, Argentina e Portugal 1 a 2); a 4ª tem 10 brasileiros e os times de Uruguai, Chile e Colômbia; a 8ª tem 18 brasileiros. Se a mistura das divisões de baixo incomodar, ajustar a cota.

### `data/textos/pt-BR.json`

Textos-semente do jogo: manchetes, relato da rodada (futebol e gridiron), recados do auxiliar, frases da diretoria, estados vazios, confirmações e rótulos. Cada chave tem uma lista de variações com marcadores (`{time}`, `{jogador}`, `{placar}`…). Na Fase 2 vira `src/i18n/pt-BR`.

### Regras dos dois arquivos

- Separador ponto e vírgula, UTF-8, uma linha por time.
- **A ordem dentro de cada divisão é a ordem de força**: o primeiro é o favorito, o último é o mais fraco. Nas ligas com grupos, a ordem vale dentro do grupo.
- Cores só da paleta do doc 05.
- A sigla de 3 letras é gerada (primeiras consoantes do nome), com ajuste manual quando houver repetição.
- O escudo (formato e padrão) é sorteado com a semente do nome, e pode ser fixado no CSV depois com duas colunas extras.

### Da ordem à Força

Para uma divisão com `n` times e faixa de Força média `[min, max]` (docs 02 e 04):

```
forcaMedia(posicao) = max − (max − min) × (posicao / (n − 1))^0,85
```

O elenco é gerado em volta dessa média, com desvio de ±6 e um ou dois jogadores "estrela" até 8 pontos acima.

## 4. Geração de jogadores

- Nomes fictícios montados por sorteio de **prenome + sobrenome** a partir de listas por nacionalidade. As combinações são aleatórias; nenhuma lista contém nome completo de pessoa real.
- Listas necessárias (mínimo de 150 prenomes e 250 sobrenomes cada): brasileiro, português, espanhol/hispano-americano, inglês/norte-americano, italiano, alemão/austríaco, e uma lista menor para tcheco, húngaro e eslovaco.
- No Brasil, 35% dos jogadores usam **apelido** de uma lista própria (uma palavra, ao estilo "Dudu", "Tico", "Chicão"), sem repetir no mesmo clube.
- Nacionalidade: 85% do país da liga, 15% de países vizinhos ou com tradição de exportar jogadores. No gridiron fora dos EUA, os importados são norte-americanos.
- Arquivos: `data/nomes/<nacionalidade>-prenomes.txt` e `-sobrenomes.txt`, um nome por linha. **Criados em 10/12/2026**:

  | Lista | Prenomes | Sobrenomes |
  |---|---|---|
  | brasileiro | 180 | 271 (mais 136 apelidos em `brasileiro-apelidos.txt`) |
  | portugues | 153 | 251 |
  | espanhol (hispano-americano) | 169 | 255 |
  | ingles (inglês e norte-americano) | 212 | 280 |
  | italiano | 162 | 256 |
  | alemao (alemão e austríaco) | 170 | 254 |
  | centro-europeu (tcheco, húngaro, eslovaco) | 77 | 85 |

- **Combinações bloqueadas**: `data/nomes/bloqueados.txt` lista pares de prenome e sobrenome que coincidem com atletas conhecidos. O gerador sorteia de novo quando cai num deles. A lista inicial foi feita de memória e deve crescer na segunda conferência. Apelidos e prenomes muito ligados a um atleta específico ficaram fora das listas.
- Os nomes são só masculinos, como os elencos do jogo.

## 5. Nomes das competições

| No jogo | Inspiração |
|---|---|
| Série A, B, C, D · Copa Nacional · Supercopa | Campeonatos e copas nacionais |
| Primeira e Segunda Divisão (demais países) | Ligas nacionais |
| Taça das Américas · Copa Austral | Torneios continentais sul-americanos |
| Taça do Velho Continente · Copa Boreal | Torneios continentais europeus |
| Taça dos Dois Mundos | Final entre continentes |
| Primeira a Oitava Divisão · Grande Copa (Modo Clássico) | Pirâmide única e copa com todos os clubes |
| Liga Nacional · Grande Bowl | NFL |
| Liga da Primavera · Bowl da Primavera | UFL |
| Liga Mexicana · Tazón Nacional | LFA |
| Liga Alemã · Bowl do Reno | GFL |
| Liga Austríaca · Bowl do Danúbio | AFL |
| Grande Liga Brasileira D1, D2 e D3 · Bowl do Norte · Bowl do Sul · Bowl Cruzeiro do Sul | Superliga D1 (a pirâmide de três divisões é criação do jogo) |

**Trocas da segunda conferência (10/12/2026, Fase 6).** "Copa Sul-Americana de Clubes" era o nome oficial exato do torneio real; "Taça Intercontinental" é o nome atual em português da copa mundial de clubes jogada todo ano desde 2024; "Copa dos Campeões da Europa" era quase o nome antigo da copa europeia real; "Taça Europa" lembrava o nome antigo do segundo torneio europeu; "Superliga" é marca de outra confederação e quase o nome da liga real de futebol americano no Brasil; "Bowl Alemão" e "Bowl Austríaco" eram traduções literais das finais reais. Viraram, nesta ordem: Copa Austral, Taça dos Dois Mundos, Taça do Velho Continente, Copa Boreal, Grande Liga Brasileira, Bowl do Reno e Bowl do Danúbio. A consulta às bases de marcas (INPI, EUIPO, USPTO) exige sessão interativa e não pôde ser feita daqui: fica para a Fase 9, feita à mão. A final brasileira do gridiron chamava-se "Bowl Nacional" e foi trocada por "Bowl Cruzeiro do Sul", porque a final real da segunda divisão usa um nome quase igual. "Liga Nacional" também já foi nome de uma liga real de futebol americano no Brasil; no jogo ela designa a liga dos EUA, mas vale reavaliar.

## 6. Referências de formato (dezembro de 2026)

Usadas para desenhar as ligas do gridiron; convém reconferir antes da Fase 7, porque essas ligas mudam todo ano.

- **UFL**: 8 times em 2027 (Columbus, Dallas, DC, Louisville, Orlando, St. Louis e as novas praças do Colorado e de Rhode Island), 10 semanas de temporada regular, 4 nos playoffs; expansão para 10 em 2028 com Oklahoma City e Utah.
- **LFA**: 10 times anunciados para 2027.
- **GFL**: redução para 14 times em 2027 e 12 em 2028, conferências Norte e Sul, quartas de final cruzadas, acesso e rebaixamento com a GFL2.
- **AFL (Áustria)**: 8 times, 10 jogos na temporada regular, semifinais e Austrian Bowl; inclui times de fora da Áustria.
- **Superliga D1 (Brasil)**: 29 times em 2026 em quatro conferências (Centro-Norte, Nordeste, Sul, Sudeste), Wild Card, finais de conferência, semifinais nacionais e Brasil Bowl; D2 com acesso.
- **NFL**: 32 times, 17 jogos em 18 semanas, 14 times nos playoffs. A Liga Nacional do jogo segue esse formato à risca (doc 04, seção 2); reconferir a cada temporada.
