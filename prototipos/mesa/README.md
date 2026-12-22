# Protótipo: mesa única

Interface nova, em teste, sobre o motor real do futebol. Não entra no app publicado e grava em um espaço próprio do aparelho.

O que se quer testar:

1. **Mesa única**: escalação, tática e próximo jogo numa tela; Tabela, Mercado e Clube abrem por cima.
2. **Cores do clube em tudo**: topo e titulares nas cores do time.
3. **Rodada em faixas**: cada time numa faixa das suas cores, com o jogo do técnico fixo no alto.
4. **Visual de programa antigo**: cantos retos, linhas compactas e botões em relevo.

Fica de fora: compras no mercado, leilão, obras, banco, convites e o futebol americano.

`npm run prototipo` gera `prototipos/mesa/dist/`, que abre em qualquer servidor de arquivos.

Os textos estão direto no código porque o protótipo é descartável. Se a ideia for aprovada, eles passam para `src/i18n`.
