# Protótipo: leilão entre rodadas

O jogo inteiro de `src/`, sem nenhuma mudança, com uma janela de leilão por cima da mesa depois de cada rodada. Não faz parte do jogo publicado, e o save fica separado dele. O dono do projeto aprovou a ideia em 22/12/2026: a regra está no doc 02, seção 5, e entra no jogo na Fase 10 (doc 08).

## Como rodar

```bash
npm run prototipo:leilao
```

O resultado sai em `prototipos/leilao/dist/`. Para medir as finanças (cerca de 1 segundo por carreira):

```bash
npx tsx prototipos/leilao/medir.ts 14
```

## A regra em teste

- Depois de cada rodada aparecem **2 jogadores sem clube**, um por vez, na faixa de Força da divisão do técnico.
- O lance é de **salário semanal**. Começa em 70% do salário normal e sobe 5% por vez. Três batidas do martelo sem lance novo fecham a venda.
- Só os clubes da mesma divisão disputam. Cada um entra se o jogador melhora o time dele, e para no que cabe na folha e no caixa.
- Quem leva paga **4 semanas de salário na hora** (luvas). O contrato vai até o fim da temporada.
- Clube da IA que arremata dispensa o mais fraco da posição. O técnico humano escolhe se dispensa.
- **A revenda não rende dinheiro.** Sem essa trava, daria para arrematar por 4 semanas de salário e vender ao exterior por 54.

## Efeito nas finanças

Série D, uma temporada, 14 carreiras por linha, os mesmos sorteios de partida. Valores médios no fim da temporada. O técnico simulado só escala o melhor time: não vende, não pega empréstimo e não mexe no ingresso.

| Conduta | Caixa (início → fim) | Folha semanal | Força do time | Posição | Datas no vermelho | Compras |
|---|---|---|---|---|---|---|
| Sem leilão | 241k → 46k | 44k | 46,1 | 4,4 | 1,7 | 0 |
| Com leilão, só assiste | 241k → 54k | 44k | 46,0 | 5,5 | 2,3 | 0 |
| Compra até o salário normal e dispensa um | 241k → 4k | 48k | 46,9 | 5,4 | 4,5 | 3,4 |
| Paga até 50% a mais, sem dispensar | 241k → −130k | 69k | 48,1 | 3,1 | 14,1 | 9,0 |

- O preço ficou perto do salário normal: 1,01 a 1,05 vez, em média.
- Comprar sem olhar a folha deixa o time mais forte e quebra o caixa. Comprar só até o salário normal, dispensando um a cada compra, custa cerca de 50k no ano, e o ganho é pequeno.
- Os rivais ficam cerca de 1 ponto de Força mais fortes, com o caixa saudável. Quem ignora o leilão perde terreno.
- Com 14 carreiras, diferença de 1 posição na tabela pode ser acaso.

## O que falta para entrar no jogo

- Rodar a calibragem completa (20 temporadas), porque os elencos da IA mudam mais durante o ano. Aqui só foi medida a Série D, por uma temporada.
- Decidir o preço ao lado do mercado normal, que custa 90 semanas de salário: o leilão é muito mais barato para entrar.
- Vários técnicos no mesmo aparelho: aqui só disputa o técnico da vez.
- Textos em `src/i18n`, regra em `src/engine` e a trava da revenda gravada no save (com migração).
