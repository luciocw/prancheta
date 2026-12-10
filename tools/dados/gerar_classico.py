"""Gera data/futebol-classico.csv: os clubes do Modo Clássico, em divisões de 20 (docs/03, seção 7).

Uso: python3 gerar_classico.py
Regra: de cada país entram os clubes de maior Força inicial, pela cota abaixo. Os escolhidos são ordenados pela Força
e cortados em divisões de 20. A coluna `ordem` é a posição dentro da divisão (1 = mais forte); a Força de jogo sai dela
e da faixa da divisão (docs/09, "Da ordem à Força"). O arquivo traz as 8 divisões; o jogo de 4 divisões usa as 4 primeiras.
"""
import csv
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGEM = os.path.join(AQUI, "..", "..", "data", "futebol-times.csv")
DESTINO = os.path.join(AQUI, "..", "..", "data", "futebol-classico.csv")

# faixa de Força média por (país, divisão) no Modo Mundo (docs/03, seção 1)
FAIXAS = {("BR", 1): (68, 86), ("BR", 2): (58, 68), ("BR", 3): (50, 59), ("BR", 4): (42, 51)}
for p in ("EN", "ES", "IT", "DE"):
    FAIXAS[(p, 1)], FAIXAS[(p, 2)] = (68, 86), (56, 68)
FAIXAS.update({("PT", 1): (60, 82), ("PT", 2): (50, 60), ("AR", 1): (62, 82), ("AR", 2): (52, 62),
               ("UY", 1): (54, 72), ("CL", 1): (54, 72), ("CO", 1): (54, 72)})
COTA_80 = dict(BR=20, EN=10, ES=10, IT=10, DE=10, AR=8, PT=6, UY=2, CL=2, CO=2)        # jogo com 4 divisões
COTA_160 = {p: 2 * n for p, n in COTA_80.items()}                                      # jogo com 8 divisões


def ler():
    with open(ORIGEM, encoding="utf-8") as f:
        linhas = list(csv.DictReader(f, delimiter=";"))
    grupos = {}
    for l in linhas:
        grupos.setdefault((l["pais"], int(l["divisao"])), []).append(l)
    for (pais, div), times in grupos.items():
        mn, mx = FAIXAS[(pais, div)]
        for i, t in enumerate(times):
            t["forca"] = mx - (mx - mn) * (i / (len(times) - 1)) ** 0.85
    return linhas


def escolher(linhas, cota):
    out = []
    for pais, n in cota.items():
        do_pais = sorted((l for l in linhas if l["pais"] == pais), key=lambda l: -l["forca"])
        out += do_pais[:n]
    return out


def main():
    linhas = ler()
    primeiros = sorted(escolher(linhas, COTA_80), key=lambda l: -l["forca"])           # divisões 1 a 4
    nomes80 = {l["nome"] for l in primeiros}
    demais = sorted((l for l in escolher(linhas, COTA_160) if l["nome"] not in nomes80), key=lambda l: -l["forca"])   # 5 a 8
    todos = primeiros + demais
    assert len(primeiros) == 80 and len(todos) == 160 and len({l["nome"] for l in todos}) == 160
    with open(DESTINO, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, delimiter=";", lineterminator="\n")
        w.writerow(["divisao", "ordem", "nome", "cidade", "pais", "cor1", "cor2"])
        for i, l in enumerate(todos):
            w.writerow([i // 20 + 1, i % 20 + 1, l["nome"], l["cidade"], l["pais"], l["cor1"], l["cor2"]])
    for d in range(8):
        bloco = todos[d * 20:(d + 1) * 20]
        paises = {}
        for l in bloco:
            paises[l["pais"]] = paises.get(l["pais"], 0) + 1
        print(f"{d + 1}ª divisão: " + " ".join(f"{p} {n}" for p, n in sorted(paises.items(), key=lambda x: -x[1])) + f" | {bloco[0]['nome']} … {bloco[-1]['nome']}")


if __name__ == "__main__":
    main()
