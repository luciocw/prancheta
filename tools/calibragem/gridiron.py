"""Protótipo de calibragem do motor de futebol americano (docs/04, seção 5).

Uso: python3 tools/calibragem/gridiron.py [semente]
Simula por campanha e por série (conjunto de descidas).
"""
import random
import sys
from collections import Counter

P = dict(
    mando=1.02,
    expo=1.2,                 # sensibilidade da vantagem entre unidades
    fd_base=0.70,            # P(primeira descida) com unidades equivalentes
    fd_min=0.40, fd_max=0.90,
    to_passe=0.047, to_corrida=0.024,
    longa_passe=0.125, longa_corrida=0.05,   # jogada longa numa série (média de 9% com 52% de passe)
    serie_seg=(42, 82),      # relógio por série
    inicio=25,                # jarda inicial após kickoff
    fg_limite=63,             # tenta FG a partir da jarda 37 do adversário
    quarta_normal=0.30,       # arrisca a 4ª descida na zona intermediária
    pat=0.94,
)
PASSE = {"terrestre": 0.35, "equilibrado": 0.52, "aereo": 0.68}


def unidades(f, casa=False):
    k = P["mando"] if casa else 1.0
    if isinstance(f, dict):      # unidades de um elenco real
        return {**{n: f[n] * k for n in ("PASSE", "CORRIDA", "DEF_PASSE", "DEF_CORR")}, "K": f["K"], "P": f["P"]}
    return dict(PASSE=f * k, CORRIDA=f * k, DEF_PASSE=f * k, DEF_CORR=f * k, K=f, P=f)


def p_fg(dist, forca_k):
    base = 0.97 if dist <= 30 else max(0.35, 0.97 - (dist - 30) * 0.0168)   # 55 jardas ≈ 55%
    return min(0.99, base * (0.92 + 0.16 * forca_k / 100))


def campanha(rng, of, df, jarda, plano="equilibrado", modo=0):
    """Devolve (resultado, pontos, segundos, jarda em que o adversário começa).
    modo: 0 normal; 1 fim de jogo em que um field goal basta (chuta assim que chega à jarda 38 do adversário);
    2 fim de jogo em que só o touchdown serve (não chuta nem devolve a bola)."""
    seg = 0
    while True:
        if modo == 1 and jarda >= 62:
            if rng.random() < p_fg(100 - jarda + 17, of["K"]):
                return "fg", 3, seg, P["inicio"]
            return "fg_errado", 0, seg, max(20, 100 - jarda + 7)
        seg += rng.randint(*P["serie_seg"])
        passe = rng.random() < PASSE[plano]
        o = of["PASSE"] if passe else of["CORRIDA"]
        d = df["DEF_PASSE"] if passe else df["DEF_CORR"]
        v = o ** P["expo"] / (o ** P["expo"] + d ** P["expo"])
        if rng.random() < (P["to_passe"] if passe else P["to_corrida"]) * (1.5 - v):
            return "turnover", 0, seg, max(1, 100 - jarda - rng.randint(-5, 15))
        if rng.random() < (P["longa_passe"] if passe else P["longa_corrida"]) * (0.5 + v):
            jarda += rng.randint(25, 60)
        elif rng.random() < min(P["fd_max"], max(P["fd_min"], P["fd_base"] * v / 0.5)):
            jarda += rng.randint(10, 18)
        else:
            jarda += rng.randint(0, 9)
            if jarda >= 100:
                return "td", 6, seg, P["inicio"]
            if jarda >= P["fg_limite"] and modo != 2:
                if rng.random() < p_fg(100 - jarda + 17, of["K"]):
                    return "fg", 3, seg, P["inicio"]
                return "fg_errado", 0, seg, max(20, 100 - jarda + 7)
            if modo == 2 or (jarda >= 50 and rng.random() < P["quarta_normal"]):
                if rng.random() < 0.50 * v / 0.5:
                    jarda += rng.randint(1, 8)
                    if jarda >= 100:
                        return "td", 6, seg, P["inicio"]
                    continue
                return "downs", 0, seg, 100 - jarda
            punt = rng.randint(36, 50) + int((of["P"] - 60) / 10)
            return "punt", 0, seg, max(20, 100 - (jarda + punt)) if jarda + punt < 100 else 20
        if jarda >= 100:
            return "td", 6, seg, P["inicio"]


def partida(rng, fa, fb, mando=True):
    u = [unidades(fa, casa=mando), unidades(fb)]
    pts = [0, 0]
    stats = [Counter(), Counter()]
    posse = rng.randint(0, 1)
    primeiro = posse
    for metade in (0, 1):
        relogio = 1800
        posse = primeiro if metade == 0 else 1 - primeiro
        jarda = P["inicio"]
        while relogio > 0:
            dif = pts[posse] - pts[1 - posse]
            modo = (1 if -3 <= dif <= 0 else (2 if dif < -3 else 0)) if (metade == 1 and relogio <= 200) else 0
            res, p, seg, prox = campanha(rng, u[posse], u[1 - posse], jarda, modo=modo)
            relogio -= seg
            if relogio < 0 and res in ("td", "fg") and modo == 0 and rng.random() < 0.5:
                res, p = "fim", 0          # o tempo acabou antes
            stats[posse][res] += 1
            stats[posse]["campanhas"] += 1
            if res == "td":
                p += 1 if rng.random() < P["pat"] else 0
            pts[posse] += p
            posse, jarda = 1 - posse, prox
    return pts, stats


def lote(rng, n, fa, fb, mando=True):
    v = e = 0
    tot = Counter()
    margens = Counter()
    soma = 0
    for _ in range(n):
        pts, st = partida(rng, fa, fb, mando)
        soma += sum(pts)
        v += pts[0] > pts[1]
        e += pts[0] == pts[1]
        margens[abs(pts[0] - pts[1])] += 1
        tot.update(st[0]); tot.update(st[1])
    t = 2 * n
    return dict(v=v / n, e=e / n, pts=soma / t, td=tot["td"] / t, fg=tot["fg"] / t, to=tot["turnover"] / t,
                punt=tot["punt"] / t, camp=tot["campanhas"] / t, margens=margens.most_common(6))


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    N = 10000
    r = lote(rng, N, 80, 80)
    print(f"Equivalentes (80x80, com mando): pontos/time {r['pts']:.1f} | TD {r['td']:.2f} FG {r['fg']:.2f} turnovers {r['to']:.2f} "
          f"punts {r['punt']:.2f} campanhas {r['camp']:.1f}")
    print(f"  mandante vence {r['v'] / (1 - r['e']):.1%} dos jogos decididos; {r['e']:.1%} vão à prorrogação")
    print(f"  margens mais comuns: {', '.join(f'{m} ({c / N:.1%})' for m, c in r['margens'])}")
    r = lote(rng, N, 84, 76, mando=False)
    print(f"+8 de Força (campo neutro): vence {r['v'] / (1 - r['e']):.1%} dos jogos decididos")
    r = lote(rng, N, 82, 78, mando=False)
    print(f"+4 de Força (campo neutro): vence {r['v'] / (1 - r['e']):.1%} dos jogos decididos")
    r = lote(rng, N, 50, 50)
    print(f"Liga fraca (50x50): pontos/time {r['pts']:.1f} (deve ficar igual: o motor é relativo)")


if __name__ == "__main__":
    main()
