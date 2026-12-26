# 05 · Marca e identidade visual

## 1. Conceito

A prancheta do técnico: madeira, clipe de metal, papel já meio amarelado e canetão. Tudo no jogo parece ter sido **anotado à mão por um técnico e impresso num jornal esportivo dos anos 90**. Não é pixel art. O retrô vem do papel, da tinta, da tipografia de placar e, desde dezembro de 2026, do jeito dos programas dos anos 90: cantos retos, linhas compactas e botões em relevo, sem copiar tela, nome ou marca de nenhum programa.

O símbolo universal da prancheta, **X e O ligados por uma seta**, serve para os dois esportes. É o fio condutor de toda a identidade.

Três palavras: **direto, artesanal, esportivo**.

## 2. Nome e assinatura

- Nome: **Prancheta**
- Modos: **Prancheta Futebol** e **Prancheta Gridiron**
- Assinatura: *"Você escala. A rodada decide."*
- Para lojas de aplicativos (o nome sozinho é genérico na busca): "Prancheta: Futebol Manager".

## 3. Logo

As peças estão em `brand/`, geradas por `tools/marca/gerar_marca.py` com o texto já convertido em curvas (não dependem de fonte instalada). `brand/logo-conceito.svg` é o primeiro rascunho, mantido como registro. Para mudar qualquer peça, altere o script e gere de novo.

### Símbolo

- Uma prancheta em retrato, cantos arredondados (raio de 12% da largura), proporção 4:5, cor Madeira.
- Folha de papel por cima, com margem de 8%, cor Papel.
- Clipe de metal no topo, centralizado, ocupando 40% da largura, cor Metal.
- No papel, três marcas de canetão: um **X** (Vermelho caneta) embaixo à esquerda, um **O** (Azul caneta) em cima à direita, e uma **seta curva** tracejada (Tinta) ligando o X ao O.
- Traço do canetão com pontas arredondadas e espessura de 7% da largura.

### Tipografia do logo

- "PRANCHETA" em caixa alta, Barlow Condensed ExtraBold, espaçamento −1%.
- Versão horizontal: símbolo à esquerda, nome à direita, alinhados pela base do papel.
- Versão empilhada: símbolo em cima, nome embaixo.
- Submarca: "FUTEBOL" ou "GRIDIRON" em Barlow Condensed SemiBold, 45% da altura do nome, na cor Gramado.

### Versões obrigatórias

| Versão | Uso |
|---|---|
| Colorida sobre Papel | Padrão |
| Colorida sobre Gramado | Telas de abertura, banners |
| Uma cor (Tinta) | Impressão, favicon pequeno |
| Negativa (Papel sobre Tinta) | Modo escuro |
| Só o símbolo | Ícone do app |

Área de respiro: metade da largura do símbolo em volta. Tamanho mínimo: 24 px de altura para o símbolo.

## 4. Cores

### Paleta da interface

| Nome | Hex | Uso |
|---|---|---|
| Chapa | `#D3CCB9` | Fundo das telas e botões |
| Papel | `#F2EAD3` | Texto sobre Gramado, peças de marca |
| Papel claro | `#FBF6E6` | Cartões e folhas |
| Tinta | `#1B1B1F` | Texto, traços |
| Tinta suave | `#5B574E` | Texto secundário |
| Linha | `#D8CDAE` | Divisórias, pautas |
| Gramado | `#1F6B3A` | Cor da marca, cabeçalhos, botão principal |
| Gramado escuro | `#144A28` | Fundo da rodada ao vivo |
| Vermelho caneta | `#D23B2A` | Derrota, alerta, cartão vermelho, X |
| Azul caneta | `#2A4FA8` | Links, informação, O |
| Amarelo cartão | `#F2C230` | Destaque, gol, cartão amarelo |
| Madeira | `#B07A45` | Moldura da prancheta, detalhes |
| Metal | `#8C939B` | Clipe, ícones inativos |

Vitória usa Gramado, empate usa Tinta suave, derrota usa Vermelho caneta. Nunca depender só da cor: sempre junto de letra (V, E, D) ou ícone.

### Modo escuro ("vestiário à noite")

Fundo `#16181A`, cartões `#202326`, botões `#33383D`, texto `#EDE6D0`, Gramado `#2F9A57`. Botão escolhido fica preto com letra em Amarelo cartão. Papel vira detalhe, não fundo.

### Paleta dos uniformes

Os times usam só estas 16 cores, referenciadas pelo nome nos arquivos de dados. A paleta limitada dá unidade visual e cara de jogo antigo.

| Nome | Hex | Nome | Hex |
|---|---|---|---|
| preto | `#1B1B1F` | verde | `#2E9E55` |
| branco | `#FFFDF5` | verde-escuro | `#1F5A3A` |
| cinza | `#8C939B` | celeste | `#6DB7E8` |
| vermelho | `#D23B2A` | azul | `#2A5FC4` |
| grena | `#7A1F2B` | marinho | `#1B2A55` |
| laranja | `#E8772E` | roxo | `#6A3FA0` |
| amarelo | `#F2C230` | rosa | `#E77FA8` |
| ouro | `#C79A3A` | marrom | `#7A4E2D` |

## 5. Tipografia

Todas gratuitas (licença OFL), embutidas no app para funcionar offline.

| Papel | Fonte | Uso |
|---|---|---|
| Títulos | **Barlow Condensed** 600/800 | Cabeçalhos, nomes de times em destaque, manchetes |
| Texto | **IBM Plex Sans** 400/600 | Corpo, botões, tabelas |
| Números | **IBM Plex Mono** 500/700 | Placar, relógio, dinheiro, Força. Algarismos de largura fixa |

Placar da rodada: IBM Plex Mono Bold em Amarelo cartão sobre Gramado escuro, lembrando placar eletrônico de estádio.

## 6. Escudos e uniformes gerados

Como não há escudos reais, cada time ganha um **escudo gerado** a partir de três dados: formato, padrão e duas cores. O resultado é determinístico (mesmo time, mesmo escudo sempre).

- **Formatos (6)**: redondo, escudo clássico, escudo suíço, losango, hexágono, flâmula.
- **Padrões (8)**: liso, listras verticais, listras horizontais, faixa diagonal, metades, quartos, faixa central, borda grossa.
- **Miolo**: sigla de 3 letras do time em Barlow Condensed, na cor de maior contraste.
- No gridiron, o escudo vira um **capacete** de perfil com a cor 1 no casco e a cor 2 na faixa e na máscara.

O editor de times deixa trocar nome, sigla, cidade, cores, formato e padrão. O jogador pode exportar e importar pacotes de edição em arquivo.

### Faixa do clube

O nome do time aparece numa **faixa pintada nas cores dele**: fundo na cor 1, letra e pontas na cor 2. É a forma principal de mostrar um time no futebol (rodada, tabelas, copas, próximo adversário). O topo e os titulares da mesa seguem a mesma regra. Quando as duas cores não dão leitura, a letra vira preto ou branco: o nome, que é grande, pede contraste 3:1; texto pequeno pede 4,5:1. Um teste confere as 256 combinações da paleta.

O escudo fica no topo do jogo, no sorteio, no editor e no troféu. O gridiron continua com capacetes.

## 7. Ícones e ilustração

- Ícones de traço com espessura constante e pontas arredondadas, como desenhados a canetão. Conjunto base: Lucide, ajustado.
- Pequenos rabiscos decorativos (setas, círculos em volta de números, sublinhados tortos) para destacar informação, usados com parcimônia.
- Textura de papel muito sutil no fundo (ruído a 3% de opacidade). Sem sombras realistas, sem gradientes, sem vidro fosco.
- **Cartão da campanha (Fase 17)**: imagem de 1080 × 1350 em papel e gramado, com a faixa nas cores do time, o escudo, o nome e até quatro números. Só tokens e fontes da marca.
- Cantos retos. Botões e janelas têm relevo de 2 px (luz em cima e à esquerda, sombra embaixo e à direita) e contorno em Tinta; apertado, o relevo inverte. Cartões têm só borda fina, sem sombra.

## 8. Movimento

- Gol: o placar pisca em Amarelo cartão, sem transição, cinco vezes.
- Janelas abrem e fecham na hora, sem animação.
- Respeitar a preferência do sistema por menos movimento.

## 9. Som

Desligado por padrão, com botão fácil de achar. Quatro sons curtos: apito inicial, gol do seu time (torcida), gol contra (murmúrio) e apito final. No gridiron, apito e torcida.

## 10. Tom de voz

Narrador de rádio que já viu de tudo. Frases curtas, humor seco, zero termos técnicos de software.

| Situação | Texto |
|---|---|
| Demissão | "A diretoria agradece os serviços prestados." |
| Caixa no vermelho | "O gerente do banco quer falar com você." |
| Goleada sofrida | "Dia para esquecer." |
| Acesso | "Subiu! A cidade não dorme hoje." |
| Rodada pronta | "Tudo pronto. Bola pro mato que o jogo é de campeonato." |

## 11. Peças gráficas

| Peça | Tamanho | Composição |
|---|---|---|
| Ícone do app | 512 e 192 px, com versão maskable | Símbolo centralizado sobre Gramado; zona segura de 80% |
| Favicon | 32 px e SVG | Símbolo em uma cor |
| Tela de abertura | 1170×2532 e 2048×2732 | Logo empilhado sobre Gramado escuro, linhas de campo em giz a 10% |
| Banner do README | 1600×400 | Logo horizontal à esquerda; à direita, recorte da tela da rodada |
| Prévia social do GitHub | 1280×640 | Logo empilhado, assinatura embaixo, fundo Papel com rabiscos táticos |
| Imagem de compartilhamento (Open Graph) | 1200×630 | Igual à prévia social |
| Destaque para loja | 1024×500 | Logo + três telas inclinadas sobre Gramado |
| Capturas para loja | 1290×2796, 5 telas | Rodada ao vivo, escalação, tabela, mercado, sala de troféus; cada uma com manchete de uma linha |
| Post de lançamento | 1080×1350 | Manchete de jornal: "VOLTOU." + logo + tela da rodada |

Todas as peças são geradas a partir de SVG versionado na pasta `brand/`.

| Arquivo em `brand/` | Peça |
|---|---|
| `logo-horizontal.svg` (fundo transparente), `-papel`, `-gramado`, `-uma-cor`, `-negativo` | Logo horizontal nas cinco versões obrigatórias |
| `logo-futebol.svg`, `logo-gridiron.svg` | Logo com submarca |
| `logo-empilhado.svg`, `logo-empilhado-gramado.svg` | Logo empilhado com a assinatura |
| `simbolo.svg`, `simbolo-uma-cor.svg` | Só o símbolo |
| `icone.svg`, `icone-maskable.svg` | Ícone do app (exportar em 512 e 192 px) |
| `favicon.svg` | Favicon: X, O e seta, sem a prancheta, para ler em 32 px |
| `banner-readme.svg` | Banner do README, 1600×400 |
| `previa-social.svg`, `open-graph.svg` | Prévia social do GitHub e imagem de compartilhamento |
| `abertura-celular.svg`, `abertura-tablet.svg` | Telas de abertura |
| `post-lancamento.svg` | Post de lançamento |

**Peças para loja** em `brand/loja/`:

| Arquivo | Peça | Como é gerada |
|---|---|---|
| `loja-captura-1-rodada.png` a `loja-captura-5-trofeus.png` | Cinco capturas de 1290×2796, cada uma com manchete de duas linhas | `npm run capturas` (`tests/loja/capturas.spec.ts`): joga uma carreira de duas temporadas e meia no motor real, fotografa as telas do jogo e monta a moldura |
| `tela-rodada.png` a `tela-trofeus.png` | As cinco telas soltas, em 1080×2000 | Idem |
| `loja-destaque.svg` | Destaque de 1024×500: logo, assinatura e três telas inclinadas | `tools/marca/gerar_loja.py` (ainda com as maquetes; ilustrativo) |

**Fase 6**: as maquetes das capturas foram trocadas por capturas reais do jogo, mantendo a moldura (Gramado, manchete em Papel e Amarelo cartão, celular em Tinta, símbolo no canto) e as manchetes. Rode `npm run capturas` de novo sempre que a interface mudar. O destaque de 1024×500 continua desenhado e serve de arte promocional; trocar por telas reais antes de publicar na loja.

### Ajustes de acessibilidade nas cores (Fase 6)

Para cumprir o contraste de 4,5:1 (doc 06, seção 5), o texto em vermelho e as letras sobre vermelho usam uma variante mais escura do Vermelho caneta, `#B8321F` (5,0:1 sobre Papel). No modo escuro, texto de alerta usa `#EE7464` (5,5:1), links usam `#8FA8E8` (6,7:1), o botão principal continua em Gramado `#1F6B3A` (6,0:1 com Papel claro) e o destaque do seu time na tabela usa `#2C3034`. Os demais pares já passavam: Tinta suave sobre Papel 6,0:1, Amarelo cartão sobre Gramado escuro 6,1:1.
