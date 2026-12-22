# Protótipo: mesa única

**Adotado em dezembro de 2026**: a interface foi levada para o app (`src/ui/telas/mesa/` e `src/ui/telas/rodada/`). Esta pasta fica como registro.

Interface sobre o motor real do futebol. Não entra no app publicado e grava em um espaço próprio do aparelho.

O que se testou:

1. **Mesa única**: escalação, tática e próximo jogo numa tela; Tabela, Mercado e Clube abrem por cima.
2. **Cores do clube em tudo**: topo e titulares nas cores do time.
3. **Rodada em faixas**: cada time numa faixa das suas cores, com o jogo do técnico fixo no alto.
4. **Visual de programa antigo**: cantos retos, linhas compactas e botões em relevo.

Fica de fora: compras no mercado, leilão, obras, banco, convites e o futebol americano.

`npm run prototipo` gera `prototipos/mesa/dist/`, que abre em qualquer servidor de arquivos.

Os textos estão direto no código porque o protótipo é descartável; no app, eles ficam em `src/i18n`.
