"""Gera as peças de marca do Prancheta em SVG (docs/05, seções 3 e 11), com o texto já convertido em curvas.

Uso:
    npm pack @fontsource/barlow-condensed && tar xzf fontsource-barlow-condensed-*.tgz     (fonte Barlow Condensed, licença OFL)
    python3 gerar_marca.py <pasta package/files> [pasta de saída, padrão ../../brand]

Precisa do pacote Python fonttools. As peças são a fonte da verdade da marca: mude aqui e gere de novo.
"""
import os
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

PAPEL, PAPEL_CLARO, TINTA, TINTA_SUAVE = "#F2EAD3", "#FBF6E6", "#1B1B1F", "#5B574E"
GRAMADO, GRAMADO_ESCURO, VERMELHO, AZUL = "#1F6B3A", "#144A28", "#D23B2A", "#2A4FA8"
AMARELO, MADEIRA, METAL, LINHA = "#F2C230", "#B07A45", "#8C939B", "#D8CDAE"

FONTES = {}


def texto(s, x, y, tam, peso=800, cor=TINTA, espaco=0.0, ancora="inicio"):
    """Texto em Barlow Condensed convertido em <path>. (x, y) é a linha de base; espaco é fração do tamanho."""
    f = FONTES[peso]
    cmap, glifos, upm = f.getBestCmap(), f.getGlyphSet(), f["head"].unitsPerEm
    k = tam / upm
    s = "".join(c if ord(c) in cmap else "?" for c in s)
    larg = sum(glifos[cmap[ord(c)]].width * k + espaco * tam for c in s) - espaco * tam
    cx = x - (larg / 2 if ancora == "meio" else larg if ancora == "fim" else 0)
    partes = []
    for c in s:
        g = glifos[cmap[ord(c)]]
        pen = SVGPathPen(glifos, ntos=lambda v: f"{v:.1f}")
        g.draw(TransformPen(pen, (k, 0, 0, -k, cx, y)))
        partes.append(pen.getCommands())
        cx += g.width * k + espaco * tam
    return f'<path d="{" ".join(partes)}" fill="{cor}"/>'


def largura(s, tam, peso=800, espaco=0.0):
    f = FONTES[peso]
    cmap, glifos, upm = f.getBestCmap(), f.getGlyphSet(), f["head"].unitsPerEm
    return sum(glifos[cmap[ord(c)]].width * tam / upm + espaco * tam for c in s) - espaco * tam


def simbolo(x, y, h, modo="cor"):
    """Prancheta com X, O e seta. (x, y) é o canto superior esquerdo da caixa; h é a altura total (inclui o clipe).
    modo: cor | tinta (uma cor) | negativo (Papel sobre Tinta)."""
    u = h / 250.0                                  # desenho base: 190 de largura por 250 de altura
    t = lambda v: f"{v * u:.1f}"
    if modo == "cor":
        madeira, papel, metal, traco, cx_, co_, furo = MADEIRA, PAPEL_CLARO, METAL, TINTA, VERMELHO, AZUL, PAPEL
    elif modo == "tinta":
        madeira, papel, metal, traco, cx_, co_, furo = "none", "none", "none", TINTA, TINTA, TINTA, "none"
    else:
        madeira, papel, metal, traco, cx_, co_, furo = "none", "none", "none", PAPEL, PAPEL, PAPEL, "none"
    return f'''<g transform="translate({x:.1f} {y:.1f})" stroke-linecap="round" stroke-linejoin="round">
  <rect x="{t(3)}" y="{t(17)}" width="{t(184)}" height="{t(230)}" rx="{t(22)}" fill="{madeira}" stroke="{traco}" stroke-width="{t(6)}"/>
  <rect x="{t(21)}" y="{t(45)}" width="{t(148)}" height="{t(186)}" rx="{t(6)}" fill="{papel}" stroke="{traco}" stroke-width="{t(4)}"/>
  <rect x="{t(58)}" y="{t(3)}" width="{t(74)}" height="{t(40)}" rx="{t(10)}" fill="{metal}" stroke="{traco}" stroke-width="{t(6)}"/>
  <circle cx="{t(95)}" cy="{t(21)}" r="{t(7)}" fill="{furo}" stroke="{traco}" stroke-width="{t(4)}"/>
  <g stroke="{cx_}" stroke-width="{t(13)}"><line x1="{t(43)}" y1="{t(175)}" x2="{t(75)}" y2="{t(207)}"/><line x1="{t(75)}" y1="{t(175)}" x2="{t(43)}" y2="{t(207)}"/></g>
  <circle cx="{t(131)}" cy="{t(91)}" r="{t(19)}" fill="none" stroke="{co_}" stroke-width="{t(13)}"/>
  <path d="M{t(75)} {t(165)} C {t(83)} {t(129)}, {t(95)} {t(115)}, {t(111)} {t(109)}" fill="none" stroke="{traco}" stroke-width="{t(7)}" stroke-dasharray="{t(3)} {t(15)}"/>
  <path d="M{t(98)} {t(107)} L{t(113)} {t(107)} L{t(106)} {t(120)}" fill="none" stroke="{traco}" stroke-width="{t(7)}"/>
</g>'''


def svg(w, h, corpo, titulo, fundo=None):
    f = f'<rect width="{w}" height="{h}" fill="{fundo}"/>\n' if fundo else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{titulo}">\n<title>{titulo}</title>\n{f}{corpo}\n</svg>\n'


def horizontal(fundo, modo, cor_nome, cor_sub, sub=None):
    corpo = simbolo(40, 25, 250, modo) + texto("PRANCHETA", 258, 176 if sub else 196, 118, 800, cor_nome, -0.01)
    if sub:
        corpo += texto(sub, 261, 232, 53, 600, cor_sub, 0.14)
    return svg(790, 300, corpo, "Prancheta" + (f" {sub.title()}" if sub else ""), fundo)


def empilhado(fundo, modo, cor_nome, cor_sub, assinatura=True):
    corpo = simbolo(205, 30, 250, modo) + texto("PRANCHETA", 300, 392, 118, 800, cor_nome, -0.01, "meio")
    if assinatura:
        corpo += texto("VOCÊ ESCALA. A RODADA DECIDE.", 300, 438, 30, 600, cor_sub, 0.08, "meio")
    return svg(600, 480, corpo, "Prancheta", fundo)


def giz(w, h, opac=0.10, cor=PAPEL):
    """Linhas de campo em giz: lateral, meio-campo, círculo central e grande área, bem discretas."""
    m = min(w, h) * 0.06
    r = min(w, h) * 0.16
    return (f'<g fill="none" stroke="{cor}" stroke-opacity="{opac}" stroke-width="{max(3, min(w, h) * 0.006):.1f}">'
            f'<rect x="{m:.0f}" y="{m:.0f}" width="{w - 2 * m:.0f}" height="{h - 2 * m:.0f}"/>'
            + (f'<line x1="{m:.0f}" y1="{h / 2:.0f}" x2="{w - m:.0f}" y2="{h / 2:.0f}"/>' if h > w else f'<line x1="{w / 2:.0f}" y1="{m:.0f}" x2="{w / 2:.0f}" y2="{h - m:.0f}"/>')
            + f'<circle cx="{w / 2:.0f}" cy="{h / 2:.0f}" r="{r:.0f}"/></g>')


def rabiscos(w, h, cor=TINTA, opac=0.10):
    """Rabiscos táticos de fundo: X, O e setas tracejadas espalhados (posições fixas, para a peça ser reprodutível)."""
    pts = [(0.08, 0.20, "x"), (0.20, 0.72, "o"), (0.33, 0.12, "o"), (0.90, 0.25, "x"), (0.80, 0.78, "o"), (0.66, 0.90, "x"), (0.94, 0.60, "o"), (0.05, 0.88, "x")]
    s = min(w, h) * 0.035
    out = [f'<g fill="none" stroke="{cor}" stroke-opacity="{opac}" stroke-width="{s * 0.38:.1f}" stroke-linecap="round">']
    for px, py, tipo in pts:
        x, y = px * w, py * h
        out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{s:.0f}"/>' if tipo == "o" else f'<path d="M{x - s:.0f} {y - s:.0f} L{x + s:.0f} {y + s:.0f} M{x + s:.0f} {y - s:.0f} L{x - s:.0f} {y + s:.0f}"/>')
    for (a, b, _), (c, d, _) in zip(pts[::2], pts[1::2]):
        out.append(f'<path d="M{a * w:.0f} {b * h:.0f} Q {(a + c) / 2 * w:.0f} {(b + d) / 2 * h - h * 0.12:.0f}, {c * w:.0f} {d * h:.0f}" stroke-dasharray="{s * 0.2:.0f} {s * 0.9:.0f}"/>')
    out.append("</g>")
    return "".join(out)


def placar(x, y, w):
    """Recorte da tela da rodada: placar em amarelo sobre Gramado escuro e três jogos em lista (times de exemplo, genéricos)."""
    h = w * 0.52
    u = w / 520
    linhas = [("MANDANTE", "2", "1", "VISITANTE"), ("TIME A", "0", "0", "TIME B"), ("TIME C", "1", "3", "TIME D")]
    out = [f'<g><rect x="{x}" y="{y}" width="{w}" height="{h:.0f}" rx="{14 * u:.0f}" fill="{GRAMADO_ESCURO}" stroke="{TINTA}" stroke-width="{4 * u:.1f}"/>']
    out.append(texto("67'", x + 26 * u, y + 52 * u, 40 * u, 800, PAPEL))
    out.append(texto("RODADA 12", x + w - 26 * u, y + 48 * u, 26 * u, 600, PAPEL, 0.08, "fim"))
    for i, (a, ga, gb, b) in enumerate(linhas):
        yy = y + (112 + i * 62) * u
        tam = 44 if i == 0 else 30
        out.append(f'<line x1="{x + 22 * u:.0f}" y1="{yy - 44 * u:.0f}" x2="{x + w - 22 * u:.0f}" y2="{yy - 44 * u:.0f}" stroke="{PAPEL}" stroke-opacity="0.18" stroke-width="{2 * u:.1f}"/>')
        out.append(texto(a, x + w / 2 - 62 * u, yy, tam * u * 0.8, 600, PAPEL, 0.02, "fim"))
        out.append(texto(f"{ga}  {gb}", x + w / 2, yy, tam * u, 800, AMARELO, 0.0, "meio"))
        out.append(texto(b, x + w / 2 + 62 * u, yy, tam * u * 0.8, 600, PAPEL, 0.02))
    out.append("</g>")
    return "".join(out)


def gerar(saida):
    pecas = {}
    # logos
    pecas["logo-horizontal.svg"] = horizontal(None, "cor", TINTA, GRAMADO)
    pecas["logo-horizontal-papel.svg"] = horizontal(PAPEL, "cor", TINTA, GRAMADO)
    pecas["logo-horizontal-gramado.svg"] = horizontal(GRAMADO, "cor", PAPEL, AMARELO)
    pecas["logo-horizontal-uma-cor.svg"] = horizontal(None, "tinta", TINTA, TINTA)
    pecas["logo-horizontal-negativo.svg"] = horizontal(TINTA, "negativo", PAPEL, PAPEL)
    pecas["logo-futebol.svg"] = horizontal(PAPEL, "cor", TINTA, GRAMADO, "FUTEBOL")
    pecas["logo-gridiron.svg"] = horizontal(PAPEL, "cor", TINTA, GRAMADO, "GRIDIRON")
    pecas["logo-empilhado.svg"] = empilhado(PAPEL, "cor", TINTA, TINTA_SUAVE)
    pecas["logo-empilhado-gramado.svg"] = empilhado(GRAMADO, "cor", PAPEL, PAPEL)
    # símbolo, ícones e favicon
    pecas["simbolo.svg"] = svg(250, 250, simbolo(30, 0, 250, "cor"), "Prancheta")
    pecas["simbolo-uma-cor.svg"] = svg(250, 250, simbolo(30, 0, 250, "tinta"), "Prancheta")
    pecas["icone.svg"] = svg(512, 512, f'<rect width="512" height="512" rx="96" fill="{GRAMADO}"/>' + simbolo(256 - 380 * 0.38, 66, 380, "cor"), "Ícone do Prancheta")
    pecas["icone-maskable.svg"] = svg(512, 512, f'<rect width="512" height="512" fill="{GRAMADO}"/>' + simbolo(256 - 300 * 0.38, 106, 300, "cor"), "Ícone do Prancheta (maskable, zona segura de 80%)")
    pecas["favicon.svg"] = svg(64, 64, f'<rect width="64" height="64" rx="12" fill="{GRAMADO}"/><g stroke-linecap="round" fill="none"><path d="M14 36 L26 48 M26 36 L14 48" stroke="{PAPEL}" stroke-width="6"/><circle cx="45" cy="21" r="8" stroke="{AMARELO}" stroke-width="6"/><path d="M27 33 Q 30 24, 36 22" stroke="{PAPEL}" stroke-width="3.5" stroke-dasharray="1.5 6"/></g>', "Prancheta")
    # banner do README: logo à esquerda, recorte da rodada à direita
    corpo = giz(1600, 400, 0.08) + simbolo(90, 75, 250, "cor") + texto("PRANCHETA", 308, 226, 118, 800, PAPEL, -0.01) + texto("VOCÊ ESCALA. A RODADA DECIDE.", 311, 278, 34, 600, AMARELO, 0.08) + placar(1010, 64, 520)
    pecas["banner-readme.svg"] = svg(1600, 400, corpo, "Prancheta: você escala, a rodada decide", GRAMADO)
    # prévia social e Open Graph: logo empilhado sobre Papel com rabiscos táticos
    for nome, (w, h) in (("previa-social.svg", (1280, 640)), ("open-graph.svg", (1200, 630))):
        corpo = rabiscos(w, h) + simbolo(w / 2 - 95 * 1.2, h * 0.11, 300, "cor") + texto("PRANCHETA", w / 2, h * 0.11 + 300 + 135, 150, 800, TINTA, -0.01, "meio") + texto("VOCÊ ESCALA. A RODADA DECIDE.", w / 2, h * 0.11 + 300 + 190, 38, 600, GRAMADO, 0.08, "meio")
        pecas[nome] = svg(w, h, corpo, "Prancheta: você escala, a rodada decide", PAPEL)
    # telas de abertura: logo empilhado sobre Gramado escuro, linhas de campo em giz
    for nome, (w, h) in (("abertura-celular.svg", (1170, 2532)), ("abertura-tablet.svg", (2048, 2732))):
        hs = w * 0.42
        corpo = giz(w, h) + simbolo(w / 2 - hs * 0.38, h * 0.27 - hs / 2, hs, "cor") + texto("PRANCHETA", w / 2, h * 0.27 + hs / 2 + w * 0.17, w * 0.19, 800, PAPEL, -0.01, "meio") + texto("VOCÊ ESCALA. A RODADA DECIDE.", w / 2, h * 0.27 + hs / 2 + w * 0.235, w * 0.047, 600, AMARELO, 0.08, "meio")
        pecas[nome] = svg(w, h, corpo, "Prancheta", GRAMADO_ESCURO)
    # post de lançamento: manchete de jornal
    w, h = 1080, 1350
    corpo = (f'<rect x="60" y="60" width="{w - 120}" height="{h - 120}" fill="{PAPEL_CLARO}" stroke="{TINTA}" stroke-width="6"/>'
             + f'<line x1="100" y1="170" x2="{w - 100}" y2="170" stroke="{TINTA}" stroke-width="4"/><line x1="100" y1="182" x2="{w - 100}" y2="182" stroke="{TINTA}" stroke-width="2"/>'
             + texto("EDIÇÃO EXTRA", 100, 145, 44, 600, TINTA_SUAVE, 0.12) + texto("VOLTOU.", w / 2, 470, 285, 800, TINTA, -0.01, "meio")
             + texto("O JOGO DE TÉCNICO QUE CABE NO BOLSO", w / 2, 560, 46, 600, VERMELHO, 0.06, "meio")
             + placar(160, 640, 760) + simbolo(w / 2 - 300, 1090, 170, "cor") + texto("PRANCHETA", w / 2 - 150, 1232, 110, 800, TINTA, -0.01))
    pecas["post-lancamento.svg"] = svg(w, h, corpo, "Voltou. Prancheta", PAPEL)
    os.makedirs(saida, exist_ok=True)
    for nome, conteudo in pecas.items():
        with open(os.path.join(saida, nome), "w", encoding="utf-8") as f:
            f.write(conteudo)
    return sorted(pecas)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    pasta = sys.argv[1]
    FONTES[800] = TTFont(os.path.join(pasta, "barlow-condensed-latin-800-normal.woff"))
    FONTES[600] = TTFont(os.path.join(pasta, "barlow-condensed-latin-600-normal.woff"))
    destino = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "brand")
    for n in gerar(destino):
        print(n)
