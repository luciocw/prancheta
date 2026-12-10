"""Gera as peças para loja de aplicativos (docs/05, seção 11): cinco capturas de 1290×2796 e o destaque de 1024×500.

As telas são MAQUETES desenhadas a partir do doc 06, com times e jogadores fictícios dos arquivos de dados.
Quando o jogo existir (Fase 6), trocar por capturas reais mantendo a moldura e as manchetes.

Uso: python3 gerar_loja.py <Barlow Condensed: package/files> <IBM Plex Sans: package/files> <IBM Plex Mono: package/files> [saída]
"""
import os
import random
import sys

from fontTools.ttLib import TTFont

import gerar_marca as m
from gerar_marca import (AMARELO, AZUL, GRAMADO, GRAMADO_ESCURO, LINHA, MADEIRA, METAL, PAPEL, PAPEL_CLARO, TINTA, TINTA_SUAVE, VERMELHO, simbolo, svg, texto)

AQUI = os.path.dirname(os.path.abspath(__file__))
DADOS = os.path.join(AQUI, "..", "..", "data")
W, H = 1080, 2000                      # área útil de cada tela (o celular desenhado)
CORES = dict(preto="#1B1B1F", branco="#FFFDF5", cinza="#8C939B", vermelho="#D23B2A", grena="#7A1F2B", laranja="#E8772E", amarelo="#F2C230", ouro="#C79A3A",
             verde="#2E9E55", celeste="#6DB7E8", azul="#2A5FC4", marinho="#1B2A55", roxo="#6A3FA0", rosa="#E77FA8", marrom="#7A4E2D")
CORES["verde-escuro"] = "#1F5A3A"


def T(s, x, y, tam, cor=TINTA, peso="s4", ancora="inicio", esp=0.0):
    """Texto das telas: s4/s6 = IBM Plex Sans, m5/m7 = IBM Plex Mono, b6/b8 = Barlow Condensed."""
    return texto(s, x, y, tam, peso, cor, esp, ancora)


def times_serie_d():
    with open(os.path.join(DADOS, "futebol-times.csv"), encoding="utf-8") as f:
        linhas = [l.strip().split(";") for l in f][1:]
    return [dict(nome=l[2], c1=CORES[l[5]], c2=CORES[l[6]]) for l in linhas if l[0] == "BR" and l[1] == "4"]


def jogadores(rng, n):
    def ler(a):
        with open(os.path.join(DADOS, "nomes", a), encoding="utf-8") as f:
            return [x.strip() for x in f if x.strip()]
    pre, sob, ape = ler("brasileiro-prenomes.txt"), ler("brasileiro-sobrenomes.txt"), ler("brasileiro-apelidos.txt")
    bloq = {x.lower() for x in ler("bloqueados.txt") if not x.startswith("#")}
    out = []
    while len(out) < n:
        nome = rng.choice(ape) if rng.random() < 0.35 else f"{rng.choice(pre)} {rng.choice(sob)}"
        if nome.lower() not in bloq and nome not in out:
            out.append(nome)
    return out


def escudo(x, y, r, t):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="{t["c1"]}" stroke="{TINTA}" stroke-width="{max(2, r * 0.09):.1f}"/>'
            f'<rect x="{x - r * 0.28:.1f}" y="{y - r * 0.93:.1f}" width="{r * 0.56:.1f}" height="{r * 1.86:.1f}" fill="{t["c2"]}" clip-path="circle({r * 0.93:.1f}px at {r * 0.28:.1f}px {r * 0.93:.1f}px)"/>')


def barra_abas(ativa):
    abas = ["Escritório", "Elenco", "Tabela", "Mercado", "Clube"]
    out = [f'<rect x="0" y="{H - 150}" width="{W}" height="150" fill="{PAPEL_CLARO}"/><line x1="0" y1="{H - 150}" x2="{W}" y2="{H - 150}" stroke="{LINHA}" stroke-width="3"/>']
    for i, a in enumerate(abas):
        cx = W / 10 + i * W / 5
        cor = GRAMADO if a == ativa else TINTA_SUAVE
        out.append(f'<circle cx="{cx}" cy="{H - 98}" r="16" fill="none" stroke="{cor}" stroke-width="6"/>' + T(a, cx, H - 40, 30, cor, "s6" if a == ativa else "s4", "meio"))
    return "".join(out)


def cabecalho(titulo, sub):
    return f'<rect width="{W}" height="170" fill="{GRAMADO}"/>' + T(titulo, 48, 96, 72, PAPEL, "b8") + T(sub, 48, 144, 32, PAPEL, "s4")


def tela_rodada(rng, ts, js):
    o = [f'<rect width="{W}" height="{H}" fill="{GRAMADO_ESCURO}"/>']
    o.append(T("67'", 48, 130, 120, PAPEL, "m7") + T("Série D · Rodada 12", W - 48, 80, 34, PAPEL, "s4", "fim"))
    for i, v in enumerate(("1×", "2×", "4×", "Pular")):
        x = W - 48 - (3 - i) * 118
        o.append(f'<rect x="{x - 100}" y="100" width="100" height="56" rx="12" fill="{AMARELO if i == 1 else "none"}" stroke="{PAPEL}" stroke-opacity="0.5" stroke-width="2"/>' + T(v, x - 50, 139, 30, TINTA if i == 1 else PAPEL, "s6", "meio"))
    a, b = ts[5], ts[9]
    o.append(f'<rect x="36" y="200" width="{W - 72}" height="470" rx="24" fill="#0F3A1F" stroke="{PAPEL}" stroke-opacity="0.25" stroke-width="3"/>')
    o.append(escudo(190, 330, 80, a) + escudo(W - 190, 330, 80, b))
    o.append(T("2", W / 2 - 80, 380, 170, AMARELO, "m7", "meio") + T("1", W / 2 + 80, 380, 170, AMARELO, "m7", "meio"))
    o.append(T(a["nome"], 190, 470, 38, PAPEL, "b6", "meio") + T(b["nome"], W - 190, 470, 38, PAPEL, "b6", "meio"))
    o.append(T(f"{js[0]} 12'", 80, 550, 30, PAPEL, "s4") + T(f"{js[1]} 58'", 80, 598, 30, PAPEL, "s4") + T(f"{js[2]} 40'", W - 80, 550, 30, PAPEL, "s4", "fim"))
    placares = [(0, 0), (1, 3), (1, 0), (2, 2), (0, 1), (3, 1), (0, 0)]
    pares = [k for k in range(len(ts)) if k not in (5, 9)]
    for i, (ga, gb) in enumerate(placares):
        y = 760 + i * 118
        ta, tb = ts[pares[2 * i]], ts[pares[2 * i + 1]]
        pisca = i == 2
        if pisca:
            o.append(f'<rect x="36" y="{y - 72}" width="{W - 72}" height="104" rx="14" fill="{AMARELO}" fill-opacity="0.16"/>')
        o.append(f'<line x1="48" y1="{y + 34}" x2="{W - 48}" y2="{y + 34}" stroke="{PAPEL}" stroke-opacity="0.14" stroke-width="2"/>')
        o.append(escudo(84, y - 18, 30, ta) + T(ta["nome"], 134, y - 4, 36, PAPEL, "s6" if pisca else "s4"))
        o.append(T(f"{ga}", W / 2 + 60, y, 52, AMARELO, "m7", "meio") + T(f"{gb}", W / 2 + 130, y, 52, AMARELO, "m7", "meio"))
        o.append(T(tb["nome"], W - 134, y - 4, 36, PAPEL, "s4", "fim") + escudo(W - 84, y - 18, 30, tb))
    o.append(f'<rect x="0" y="{H - 400}" width="{W}" height="400" rx="0" fill="{PAPEL}"/><rect x="{W / 2 - 60}" y="{H - 384}" width="120" height="10" rx="5" fill="{LINHA}"/>')
    o.append(T("CLASSIFICAÇÃO AO VIVO", 48, H - 320, 40, TINTA, "b8", esp=0.03))
    for i, (pos, t, pts, seta) in enumerate(((4, ts[2], 22, ""), (5, a, 21, "▲"), (6, ts[7], 20, "▼"), (7, b, 17, ""))):
        y = H - 250 + i * 62
        cor = GRAMADO if seta == "▲" else VERMELHO if seta == "▼" else TINTA_SUAVE
        o.append(T(f"{pos}º", 48, y, 34, TINTA_SUAVE, "m5") + T(t["nome"], 130, y, 34, TINTA, "s6" if t is a else "s4") + T(str(pts), W - 150, y, 36, TINTA, "m7", "fim"))
        if seta:
            d = 1 if seta == "▲" else -1
            o.append(f'<path d="M{W - 100} {y - 12 + 12 * d} l16 {-24 * d} l16 {24 * d} z" fill="{cor}"/>')
    return "".join(o)


def tela_escalacao(rng, ts, js):
    o = [f'<rect width="{W}" height="{H}" fill="{PAPEL}"/>', cabecalho("ELENCO", ts[5]["nome"] + " · Série D")]
    o.append(f'<rect x="48" y="200" width="300" height="72" rx="14" fill="{PAPEL_CLARO}" stroke="{TINTA}" stroke-width="3"/>' + T("Formação 4-4-2", 198, 248, 32, TINTA, "s6", "meio"))
    o.append(f'<rect x="372" y="200" width="330" height="72" rx="14" fill="{PAPEL_CLARO}" stroke="{TINTA}" stroke-width="3"/>' + T("Postura: Ofensiva", 537, 248, 32, TINTA, "s6", "meio"))
    o.append(f'<rect x="48" y="300" width="{W - 96}" height="620" rx="18" fill="{GRAMADO}" stroke="{TINTA}" stroke-width="4"/>')
    o.append(f'<g fill="none" stroke="{PAPEL}" stroke-opacity="0.45" stroke-width="4"><line x1="48" y1="610" x2="{W - 48}" y2="610"/><circle cx="{W / 2}" cy="610" r="90"/><rect x="{W / 2 - 170}" y="800" width="340" height="120"/><rect x="{W / 2 - 170}" y="300" width="340" height="120"/></g>')
    linhas = [(820, [W / 2]), (680, [170, 400, 680, 910]), (530, [170, 400, 680, 910]), (390, [400, 680])]
    n = 1
    for y, xs in linhas:
        for x in xs:
            o.append(f'<circle cx="{x}" cy="{y}" r="38" fill="{ts[5]["c1"]}" stroke="{TINTA}" stroke-width="4"/>' + T(str(n), x, y + 13, 36, ts[5]["c2"], "m7", "meio"))
            n += 1
    o.append(f'<rect x="48" y="950" width="{W - 96}" height="96" rx="18" fill="{PAPEL_CLARO}" stroke="{TINTA}" stroke-width="3"/>' + T("Melhor escalação", W / 2, 1012, 40, TINTA, "s6", "meio"))
    pos = ["G", "D", "D", "D", "D", "M", "M", "M"]
    for i, p in enumerate(pos):
        y = 1140 + i * 86
        f = rng.randint(44, 58)
        cond = rng.choice((3, 4, 4, 5, 5))
        o.append(f'<line x1="48" y1="{y + 26}" x2="{W - 48}" y2="{y + 26}" stroke="{LINHA}" stroke-width="2"/>')
        o.append(f'<rect x="48" y="{y - 40}" width="54" height="54" rx="10" fill="{TINTA}"/>' + T(p, 75, y, 34, PAPEL, "b8", "meio") + T(f"{i + 1}", 150, y, 34, TINTA_SUAVE, "m5", "fim") + T(js[i + 3], 176, y, 36, TINTA, "s4"))
        o.append(T(f"F {f}", W - 270, y, 36, TINTA, "m7", "fim"))
        for k in range(5):
            o.append(f'<rect x="{W - 240 + k * 38}" y="{y - 30}" width="28" height="34" rx="4" fill="{GRAMADO if k < cond else LINHA}"/>')
    o.append(barra_abas("Elenco"))
    return "".join(o)


def tela_tabela(rng, ts, js):
    o = [f'<rect width="{W}" height="{H}" fill="{PAPEL}"/>', cabecalho("TABELA", "Série D · Rodada 12 de 30")]
    for i, a in enumerate(("Liga", "Copa", "Continental", "Artilharia")):
        x = 48 + i * 250
        o.append(T(a, x, 250, 36, GRAMADO if i == 0 else TINTA_SUAVE, "s6" if i == 0 else "s4") + (f'<rect x="{x}" y="266" width="70" height="8" fill="{GRAMADO}"/>' if i == 0 else ""))
    cab = [("P", 620), ("J", 720), ("V", 800), ("E", 870), ("D", 940), ("SG", 1030)]
    for c, x in cab:
        o.append(T(c, x, 340, 28, TINTA_SUAVE, "s6", "fim"))
    pts = sorted((rng.randint(7, 27) for _ in ts), reverse=True)
    ordem = ts[:]
    rng.shuffle(ordem)
    ordem.remove(ts[5]); ordem.insert(4, ts[5])
    for i, t in enumerate(ordem):
        y = 416 + i * 85
        zona = GRAMADO if i < 3 else None
        if t is ts[5]:
            o.append(f'<rect x="24" y="{y - 60}" width="{W - 48}" height="84" rx="10" fill="{PAPEL_CLARO}" stroke="{TINTA}" stroke-width="2"/>')
        if zona:
            o.append(f'<rect x="24" y="{y - 60}" width="12" height="84" fill="{zona}"/>')
        v = pts[i] // 3
        e = pts[i] - 3 * v
        d = 12 - v - e if 12 - v - e >= 0 else 0
        sg = (v - d) * 2 + rng.randint(-2, 2)
        o.append(f'<line x1="48" y1="{y + 26}" x2="{W - 48}" y2="{y + 26}" stroke="{LINHA}" stroke-width="2"/>')
        o.append(T(f"{i + 1}", 100, y, 34, TINTA_SUAVE, "m5", "fim") + escudo(150, y - 14, 28, t) + T(t["nome"], 196, y, 36, TINTA, "s6" if t is ts[5] else "s4"))
        for val, (_, x) in zip((pts[i], 12, v, e, d, f"{sg:+d}"), cab):
            o.append(T(str(val), x, y, 34, TINTA, "m7" if x == 620 else "m5", "fim"))
    o.append(f'<rect x="48" y="{H - 204}" width="24" height="24" fill="{GRAMADO}"/>' + T("Zona de acesso", 90, H - 182, 30, TINTA_SUAVE, "s4"))
    o.append(barra_abas("Tabela"))
    return "".join(o)


def tela_mercado(rng, ts, js):
    o = [f'<rect width="{W}" height="{H}" fill="{PAPEL}"/>', cabecalho("MERCADO", "Caixa R$ 412 mil · Folha 61% da receita")]
    for i, a in enumerate(("Comprar", "Vender", "Propostas")):
        x = 48 + i * 260
        o.append(T(a, x, 250, 36, GRAMADO if i == 0 else TINTA_SUAVE, "s6" if i == 0 else "s4") + (f'<rect x="{x}" y="266" width="120" height="8" fill="{GRAMADO}"/>' if i == 0 else ""))
    for i, f in enumerate(("Posição: todas", "Até R$ 300 mil", "Idade")):
        x = 48 + i * 340
        o.append(f'<rect x="{x}" y="310" width="310" height="70" rx="35" fill="{PAPEL_CLARO}" stroke="{TINTA}" stroke-width="3"/>' + T(f, x + 155, 357, 30, TINTA, "s4", "meio"))
    for i in range(8):
        y = 450 + i * 160
        p = rng.choice("ADMMAGDM")
        f = rng.randint(48, 62)
        idade = rng.randint(19, 33)
        preco = round(40 * 1.12 ** (f - 45) / 10) * 10
        t = ts[(i * 3 + 1) % len(ts)]
        o.append(f'<rect x="36" y="{y}" width="{W - 72}" height="140" rx="18" fill="{PAPEL_CLARO}" stroke="{LINHA}" stroke-width="3"/>')
        o.append(f'<rect x="64" y="{y + 38}" width="64" height="64" rx="12" fill="{TINTA}"/>' + T(p, 96, y + 86, 40, PAPEL, "b8", "meio"))
        o.append(T(js[i + 12], 156, y + 62, 40, TINTA, "s6") + escudo(172, y + 98, 16, t) + T(f"{t['nome']} · {idade} anos", 200, y + 110, 28, TINTA_SUAVE, "s4"))
        o.append(T(f"F {f}", W - 64, y + 62, 40, TINTA, "m7", "fim") + T(f"R$ {preco} mil", W - 64, y + 110, 32, AZUL, "m5", "fim"))
    o.append(barra_abas("Mercado"))
    return "".join(o)


def taca(x, y, s, cor):
    return (f'<g transform="translate({x} {y}) scale({s})" stroke="{TINTA}" stroke-width="5" stroke-linejoin="round" fill="{cor}">'
            '<path d="M-50 -80 H50 V-30 C50 20 20 40 0 40 C-20 40 -50 20 -50 -30 Z"/><path d="M-50 -64 H-78 C-78 -20 -60 -6 -44 -4" fill="none"/><path d="M50 -64 H78 C78 -20 60 -6 44 -4" fill="none"/>'
            '<rect x="-10" y="40" width="20" height="30"/><rect x="-44" y="70" width="88" height="22" rx="4"/></g>')


def tela_trofeus(rng, ts, js):
    o = [f'<rect width="{W}" height="{H}" fill="{PAPEL}"/>', cabecalho("SALA DE TROFÉUS", "12 temporadas · 3 clubes · reputação 71")]
    for linha, itens in enumerate(((("Série D", "ouro", 8), ("Copa Nacional", "prata", 9), ("Série C", "ouro", 10)), (("Supercopa", "prata", 11), ("Série B", "ouro", 12)))):
        y = 480 + linha * 430
        o.append(f'<rect x="36" y="{y + 110}" width="{W - 72}" height="34" rx="6" fill="{MADEIRA}" stroke="{TINTA}" stroke-width="4"/>')
        for i, (nome, metal, temp) in enumerate(itens):
            x = 200 + i * 340
            o.append(taca(x, y, 1.45, "#C79A3A" if metal == "ouro" else METAL) + T(nome, x, y + 200, 36, TINTA, "b8", "meio") + T(f"Temporada {temp}", x, y + 242, 28, TINTA_SUAVE, "s4", "meio"))
    o.append(T("HISTÓRICO", 48, 1310, 44, TINTA, "b8", esp=0.03))
    hist = [("T12", ts[0], "Série B", "1º", GRAMADO), ("T11", ts[0], "Série B", "5º", TINTA_SUAVE), ("T10", ts[0], "Série C", "1º", GRAMADO), ("T9", ts[3], "Série C", "7º", TINTA_SUAVE), ("T8", ts[3], "Série D", "1º", GRAMADO), ("T7", ts[5], "Série D", "4º", TINTA_SUAVE)]
    for i, (t, clube, div, pos, cor) in enumerate(hist):
        y = 1400 + i * 76
        o.append(f'<line x1="48" y1="{y + 24}" x2="{W - 48}" y2="{y + 24}" stroke="{LINHA}" stroke-width="2"/>')
        o.append(T(t, 48, y, 32, TINTA_SUAVE, "m5") + escudo(170, y - 12, 24, clube) + T(clube["nome"], 212, y, 34, TINTA, "s4") + T(div, W - 190, y, 30, TINTA_SUAVE, "s4", "fim") + T(pos, W - 48, y, 36, cor, "m7", "fim"))
    o.append(barra_abas("Clube"))
    return "".join(o)


TELAS = [("rodada", tela_rodada, "A RODADA INTEIRA,", "AO MESMO TEMPO"), ("escalacao", tela_escalacao, "ESCALE EM", "UM TOQUE"), ("tabela", tela_tabela, "DA SÉRIE D", "AO TOPO"),
         ("mercado", tela_mercado, "COMPRE, VENDA,", "FECHE O CAIXA"), ("trofeus", tela_trofeus, "UMA CARREIRA", "PARA CONTAR")]


def celular(conteudo, x, y, larg, extra=""):
    k = larg / (W + 60)
    return (f'<g transform="translate({x:.1f} {y:.1f}) {extra} scale({k:.4f})"><rect x="0" y="0" width="{W + 60}" height="{H + 60}" rx="70" fill="{TINTA}"/>'
            f'<svg x="30" y="30" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs><clipPath id="c{abs(hash(conteudo)) % 10 ** 8}"><rect width="{W}" height="{H}" rx="44"/></clipPath></defs>'
            f'<g clip-path="url(#c{abs(hash(conteudo)) % 10 ** 8})">{conteudo}</g></svg></g>')


def gerar(saida):
    rng = random.Random(1998)
    ts = times_serie_d()
    js = jogadores(rng, 30)
    os.makedirs(saida, exist_ok=True)
    prontas = {}
    for i, (nome, fn, l1, l2) in enumerate(TELAS):
        tela = fn(random.Random(10 + i), ts, js)
        prontas[nome] = tela
        corpo = (m.giz(1290, 2796, 0.07) + texto(l1, 645, 250, 150, "b8", PAPEL, -0.01, "meio") + texto(l2, 645, 400, 150, "b8", AMARELO, -0.01, "meio")
                 + celular(tela, 145, 520, 1000) + simbolo(1290 - 170, 2796 - 210, 150, "cor"))
        with open(os.path.join(saida, f"loja-captura-{i + 1}-{nome}.svg"), "w", encoding="utf-8") as f:
            f.write(svg(1290, 2796, corpo, f"Prancheta: {l1} {l2}".title(), GRAMADO))
        with open(os.path.join(saida, f"tela-{nome}.svg"), "w", encoding="utf-8") as f:
            f.write(svg(W, H, tela, f"Maquete da tela: {nome}"))
    corpo = (m.giz(1024, 500, 0.07) + simbolo(60, 120, 150, "cor") + texto("PRANCHETA", 190, 215, 78, "b8", PAPEL, -0.01) + texto("VOCÊ ESCALA.", 62, 340, 46, "b6", AMARELO, 0.06)
             + texto("A RODADA DECIDE.", 62, 395, 46, "b6", AMARELO, 0.06)
             + celular(prontas["escalacao"], 540, 112, 180, "rotate(-8)") + celular(prontas["rodada"], 672, 52, 205) + celular(prontas["tabela"], 838, 92, 180, "rotate(8)"))
    with open(os.path.join(saida, "loja-destaque.svg"), "w", encoding="utf-8") as f:
        f.write(svg(1024, 500, corpo, "Prancheta: você escala, a rodada decide", GRAMADO))
    return sorted(x for x in os.listdir(saida) if x.startswith(("loja-", "tela-")))


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    b, s_, mo = sys.argv[1:4]
    F = m.FONTES
    F[800] = F["b8"] = TTFont(os.path.join(b, "barlow-condensed-latin-800-normal.woff"))
    F[600] = F["b6"] = TTFont(os.path.join(b, "barlow-condensed-latin-600-normal.woff"))
    F["s4"] = TTFont(os.path.join(s_, "ibm-plex-sans-latin-400-normal.woff"))
    F["s6"] = TTFont(os.path.join(s_, "ibm-plex-sans-latin-600-normal.woff"))
    F["m5"] = TTFont(os.path.join(mo, "ibm-plex-mono-latin-400-normal.woff"))
    F["m7"] = TTFont(os.path.join(mo, "ibm-plex-mono-latin-700-normal.woff"))
    destino = sys.argv[4] if len(sys.argv) > 4 else os.path.join(AQUI, "..", "..", "brand", "loja")
    for n in gerar(destino):
        print(n)
