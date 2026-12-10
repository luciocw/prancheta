# 06 · Interface e experiência

Primeiro o celular em pé (360–430 px de largura); depois tablet e desktop. Tudo alcançável com o polegar, alvos de toque de no mínimo 44 px.

## 1. Estrutura de navegação

```
Abertura
 ├─ Continuar
 ├─ Novo jogo ──► esporte ► modo (Mundo ou Clássico) ► país ou nº de divisões ► técnicos ► sorteio do time
 ├─ Carregar
 ├─ Editor de times
 └─ Opções

Jogo (barra inferior com 5 abas)
 ├─ Escritório   (início da semana)
 ├─ Elenco       (escalação, tática, jogador)
 ├─ Tabela       (liga, copas, outros países)
 ├─ Mercado      (comprar, vender, propostas)
 └─ Clube        (caixa, banco, estádio, carreira, troféus)

Botão fixo "JOGAR" acima da barra, sempre visível.
Rodada ao vivo: tela cheia, sem barra.
```

No desktop (a partir de 1024 px) a barra inferior vira lateral esquerda e as telas ganham duas colunas: lista à esquerda, detalhe à direita.

## 2. Telas

### Abertura

Fundo Gramado escuro com linhas de campo em giz. Logo empilhado. "Continuar" é o botão principal quando existe save. Rodapé com versão.

### Sorteio do time

Momento de teatro: os escudos passam como bobina de caça-níquel e param no seu time. Mostra nome, cidade, divisão, estádio e o objetivo da diretoria. Botão "Assumir o cargo".

### Escritório

A folha de rosto da semana, em formato de jornal:

- **Manchete**: resultado da última rodada ou notícia principal.
- **Próximo jogo**: adversário, mando, posição dos dois na tabela, últimos 5 resultados (bolinhas V/E/D) e o **estilo do técnico adversário** (postura e formação preferidas, por exemplo "Retranqueiro · 5-3-2"). É a informação que orienta a escolha da postura (doc 02, seção 4.1).
- **Recados** (no máximo 3): lesão, proposta recebida, contrato vencendo, caixa negativo. Cada recado leva direto à tela que resolve.
- **Mini tabela**: seu time e os dois vizinhos de cima e de baixo.
- Faixa com saldo, confiança da diretoria e semana da temporada.

### Elenco

- Topo: formação (seletor), postura (3 botões), botão **Melhor escalação**.
- Campo em miniatura com os 11 nas posições; tocar num jogador e depois em outro troca os dois.
- Lista abaixo, agrupada em Titulares, Banco e Fora, com: posição, nome, Força (número grande), barra de condição, ícones de situação.
- Jogador indisponível escalado: aviso em vermelho e o botão JOGAR fica bloqueado com explicação.
- Tocar e segurar abre a **ficha do jogador**: dados, contrato, histórico na temporada, ações (renovar, pôr à venda, dispensar).

### Rodada ao vivo (a tela mais importante)

Fundo Gramado escuro, tela cheia.

- **Topo**: relógio grande em Plex Mono ("37'"), nome da competição e rodada, controle de velocidade (1×, 2×, 4×, pular).
- **Seu jogo** em destaque no alto: escudos, placar grande, lista de quem marcou com o minuto, cartões.
- **Demais jogos** da divisão em lista compacta: uma linha por jogo, placar em amarelo. Quando sai gol, a linha pisca, o número vira e aparece o nome do autor por 3 segundos.
- **Classificação ao vivo** em gaveta que sobe de baixo: mostra a tabela "se a rodada acabasse agora", com setinhas de quem subiu e desceu.
- **Intervalo**: o relógio para em 45'. Painel com substituições e mudança de tática. Botão "Segundo tempo". Com vários técnicos, cada um confirma.
- **Pausa**: botão para parar a qualquer momento e mexer no time (gasta substituições, não tem limite de pausas).
- **Fim**: resumo com placar, público, renda e melhor em campo. Botão "Ver rodada completa".

Duração-alvo em 1×: 70 segundos por jogo de futebol. Em 4×, menos de 20 segundos.

### Tabela

Abas: Liga, Copa, Continental, Artilharia, Outros.

- Liga: P, J, V, E, D, SG, GP. Zonas de acesso e rebaixamento com faixa lateral colorida e legenda. Seu time em negrito com fundo Papel claro.
- Copa: chaveamento rolável na horizontal.
- Outros: seletor de país e divisão para ver qualquer tabela.
- **No Modo Clássico**: as abas são Liga, Grande Copa, Artilharia e Divisões (seletor da 1ª à 4ª ou à 8ª). Não há aba Continental.

### Mercado

Abas: Disponíveis, Meus à venda, Propostas.

- Filtros por posição, faixa de Força, idade e preço máximo. Ordenação por Força, preço ou idade.
- Linha do jogador: posição, nome, idade, Força, clube, preço pedido, salário pedido.
- Ao tocar: folha de proposta com dois campos (valor e salário), mostrando o saldo depois da compra e o impacto na folha. Resposta na hora: aceito, recusado com motivo, ou contraproposta.

### Clube

Subtelas em lista:

- **Caixa**: saldo, gráfico de barras das últimas 10 semanas, extrato por categoria.
- **Banco**: limite, saldo devedor, juros da semana, botões pegar e pagar.
- **Estádio**: capacidade, preço do ingresso (com sugerido), último público, botão ampliar com custo e prazo.
- **Estrutura**: nível do centro de treinamento e da base, efeito nos juvenis, botão investir.
- **Diretoria**: objetivo, barra de confiança, frase de humor da diretoria.
- **Carreira**: reputação, histórico de clubes, sala de troféus.

### Fim de temporada

Sequência de folhas que se passam com um toque, como virar página (ver `02-futebol-jogabilidade.md`, seção 9). Título conquistado ganha tela própria com manchete de jornal e chuva de papel picado.

### Editor de times

Lista por país e divisão. Ao abrir um time: nome, sigla, cidade, cores (paleta de 16), formato e padrão do escudo, com prévia ao vivo. Exportar e importar pacote em arquivo. Aviso claro: "As edições valem para novos jogos."

### Opções

Som, velocidade padrão da rodada, tema (claro, escuro, automático), idioma, salvar e exportar save, apagar dados.

## 3. Diferenças no gridiron

- Elenco: 24 titulares em três grupos recolhíveis (Ataque, Defesa, Especiais). O campo em miniatura mostra a formação ofensiva; um botão alterna para a defensiva.
- O bloco de tática vira **Plano de jogo** com as quatro decisões do documento 04.
- Rodada ao vivo: relógio em quartos; seu jogo ganha uma faixa de campo de 100 jardas com a bola, a descida e a distância.
- Tabela: colunas V, D, %, PF, PC; conferências e divisões como abas; chave de playoffs.
- Clube: indicador de teto salarial nas ligas que têm.

## 4. Padrões de interação

- **Um botão principal por tela**, sempre em Gramado, sempre no mesmo lugar (rodapé).
- Ações destrutivas (dispensar, vender, apagar save) pedem confirmação com o custo escrito.
- Nada de tutorial em janelas. Na primeira semana, o Escritório traz recados do "auxiliar técnico" apontando o que fazer, um por vez.
- Números sempre com sinal e cor quando são variação (+3, −120k).
- Estado vazio sempre com frase e próxima ação ("Nenhuma proposta por enquanto. Coloque alguém à venda.").
- Salvamento automático depois de cada rodada e a cada mudança de tela importante. O jogador nunca perde mais que uma rodada.

## 5. Acessibilidade

- Contraste mínimo 4,5:1 para texto. Conferir Tinta suave sobre Papel e amarelo sobre Gramado.
- Cor nunca é o único sinal: zonas da tabela têm legenda; resultado tem letra.
- Tamanho de fonte respeita o ajuste do sistema; layout testado em 130%.
- Navegação completa por teclado no desktop: setas na lista, Enter abre, Espaço joga a rodada.
- Leitor de tela: gols anunciados em região viva; escudos com texto alternativo.
- Opção de reduzir movimento desliga piscadas e viradas de placar.

## 6. Desempenho

- Primeira carga abaixo de 300 kB comprimidos (sem contar fontes).
- Simulação fora da thread principal, para a rodada nunca engasgar.
- Funciona 100% offline depois da primeira visita.
- Simular uma semana inteira de todos os países em menos de 300 ms num celular intermediário.
