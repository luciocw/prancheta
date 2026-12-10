"""Protótipo de calibragem do motor de futebol (docs/02, seção 4).

Uso: python3 tools/calibragem/futebol.py [semente]
Referência para a implementação em TypeScript: os mesmos parâmetros devem
reproduzir métricas dentro das mesmas faixas.
"""
import random
import sys
from itertools import combinations

P = dict(
    chance_base=0.135,      # chances por minuto, somando os dois times
    expo_posse=2.8,
    expo_duelo=2.0,
    gol_base=0.2165,        # P(gol) quando ataque e defesa se equivalem
    gol_min=0.04, gol_max=0.45,
    peso_def=0.65, peso_gol=0.35,
    mando=1.055,
    penalti_frac=0.025, penalti_conv=0.76,
    amarelo=0.022, vermelho=0.0006,
    retranca=(1.10, 0.88), ofensiva=(0.86, 1.10),   # (DEF, ATA)
    ritmo={'retranca': 0.86, 'equilibrada': 1.0, 'ofensiva': 1.08},  # multiplica as chances dos dois times
    # encaixe entre posturas: (minha, dele) → (setor, multiplicador). Cada postura vence uma e perde para outra.
    encaixe={('ofensiva', 'equilibrada'): ('ATA', 1.12), ('retranca', 'ofensiva'): ('ATA', 1.35), ('equilibrada', 'retranca'): ('MEI', 1.18)},
    curva={0: 0.0, 1: 0.60, 2: 0.80, 3: 0.92, 4: 1.00, 5: 1.05, 6: 1.08},
    curva_def={0: 0.0, 1: 0.50, 2: 0.70, 3: 0.86, 4: 1.00, 5: 1.05, 6: 1.08},   # a defesa sente mais a falta de um homem
    curva_ata={0: 0.0, 1: 0.66, 2: 0.86, 3: 0.94, 4: 1.00, 5: 1.04, 6: 1.06},   # um atacante a mais rende menos que um zagueiro a menos custa
)
FORMACOES = [(4, 4, 2), (4, 3, 3), (4, 5, 1), (3, 5, 2), (3, 4, 3), (5, 3, 2), (5, 4, 1), (4, 2, 4)]


def setores(forca, formacao, postura="equilibrada", casa=False, expulsos=0):
    d, m, a = formacao
    # expulsão tira um jogador do setor mais povoado
    for _ in range(expulsos):
        if m >= d and m >= a and m > 0:
            m -= 1
        elif d >= a and d > 0:
            d -= 1
        elif a > 0:
            a -= 1
    c = P["curva"]
    k = P["mando"] if casa else 1.0
    fd, fa = {"retranca": P["retranca"], "ofensiva": P["ofensiva"]}.get(postura, (1.0, 1.0))
    # forca pode ser um número (time homogêneo) ou as médias por setor de um elenco real
    b = forca if isinstance(forca, dict) else dict(GOL=forca, DEF=forca, MEI=forca, ATA=forca)
    return dict(GOL=b["GOL"] * k, DEF=b["DEF"] * P["curva_def"][d] * k * fd, MEI=b["MEI"] * c[m] * k, ATA=b["ATA"] * P["curva_ata"][a] * k * fa)


def partida(rng, fa, fb, forma_a=(4, 4, 2), forma_b=(4, 4, 2), post_a="equilibrada", post_b="equilibrada", mando=True):
    gols = [0, 0]
    amarelos = [0, 0]
    vermelhos = [0, 0]
    minutos = 90 + rng.randint(1, 3) + rng.randint(2, 6)
    forcas, formas, posts = (fa, fb), (forma_a, forma_b), (post_a, post_b)
    ritmo = P['ritmo'][post_a] * P['ritmo'][post_b]
    visto = None
    for _ in range(minutos):
        if visto != vermelhos:                                  # só recalcula os setores quando alguém é expulso
            visto = vermelhos[:]
            s = [setores(forcas[i], formas[i], posts[i], casa=(mando and i == 0), expulsos=vermelhos[i]) for i in (0, 1)]
            for i in (0, 1):
                enc = P["encaixe"].get((posts[i], posts[1 - i]))
                if enc:
                    s[i][enc[0]] *= enc[1]
            ma, mb = s[0]["MEI"] ** P["expo_posse"], s[1]["MEI"] ** P["expo_posse"]
            tot = ma + mb
            posse = [ma / tot, mb / tot] if tot > 0 else [0.5, 0.5]
        for i in (0, 1):
            j = 1 - i
            if rng.random() < P["chance_base"] * ritmo * posse[i]:
                if rng.random() < P["penalti_frac"]:
                    p = P["penalti_conv"]
                else:
                    k = P["expo_duelo"]
                    atq = s[i]["ATA"] ** k
                    dfs = (P["peso_def"] * s[j]["DEF"] + P["peso_gol"] * s[j]["GOL"]) ** k
                    duelo = atq / (atq + dfs) if atq + dfs > 0 else 0
                    p = min(P["gol_max"], max(P["gol_min"], P["gol_base"] * duelo / 0.5))
                if rng.random() < p:
                    gols[i] += 1
            if rng.random() < P["amarelo"]:
                amarelos[i] += 1
                if rng.random() < (amarelos[i] - 1) / 11 * 0.25:      # segundo amarelo do mesmo jogador
                    vermelhos[i] = min(4, vermelhos[i] + 1)
            if rng.random() < P["vermelho"]:
                vermelhos[i] = min(4, vermelhos[i] + 1)
    return gols, amarelos, vermelhos


def lote(rng, n, **kw):
    v = e = d = g = am = vm = 0
    for _ in range(n):
        gols, a, r = partida(rng, **kw)
        g += sum(gols); am += sum(a); vm += sum(r)
        if gols[0] > gols[1]: v += 1
        elif gols[0] == gols[1]: e += 1
        else: d += 1
    return dict(v=v / n, e=e / n, d=d / n, gols=g / n, amarelos=am / n, vermelhos=vm / n)


def forca_media(pos, n, fmin, fmax):
    return fmax - (fmax - fmin) * (pos / (n - 1)) ** 0.85


def temporada(rng, forcas):
    n = len(forcas)
    pts = [0] * n
    for a, b in combinations(range(n), 2):
        for casa, fora in ((a, b), (b, a)):
            gols, _, _ = partida(rng, forcas[casa], forcas[fora])
            if gols[0] > gols[1]: pts[casa] += 3
            elif gols[0] == gols[1]: pts[casa] += 1; pts[fora] += 1
            else: pts[fora] += 3
    return pts


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    N = 10000
    r = lote(rng, N, fa=70, fb=70)
    print(f"Equivalentes (70x70, com mando): gols {r['gols']:.2f} | V {r['v']:.1%} E {r['e']:.1%} D {r['d']:.1%} | amarelos {r['amarelos']:.2f} vermelhos {r['vermelhos']:.2f}")
    r = lote(rng, N, fa=75, fb=65, mando=False)
    print(f"+10 de Força (campo neutro): vence {r['v']:.1%} empata {r['e']:.1%} perde {r['d']:.1%}")
    r = lote(rng, N, fa=70, fb=70, forma_a=(5, 0, 5), mando=False)
    print(f"5-0-5 contra 4-4-2: aproveitamento {(3 * r['v'] + r['e']) / 3:.1%}")
    print("Formações contra 4-4-2 (campo neutro, aproveitamento):")
    for f in FORMACOES:
        r = lote(rng, 3000, fa=70, fb=70, forma_a=f, mando=False)
        print(f"  {f[0]}-{f[1]}-{f[2]}: {(3 * r['v'] + r['e']) / 3:.1%}  gols/jogo {r['gols']:.2f}")
    print("Posturas contra equilibrada (4-4-2, campo neutro):")
    for p in ("retranca", "ofensiva"):
        r = lote(rng, 5000, fa=70, fb=70, post_a=p, mando=False)
        print(f"  {p}: aproveitamento {(3 * r['v'] + r['e']) / 3:.1%}  gols/jogo {r['gols']:.2f}")
    print("Azarão (65) visitando favorito (75), por postura do azarão:")
    for p in ("equilibrada", "retranca", "ofensiva"):
        r = lote(rng, 5000, fa=75, fb=65, post_b=p)
        print(f"  {p}: azarão pontua em {r['e'] + r['d']:.1%}, aproveitamento {(3 * r['d'] + r['e']) / 3:.1%}")
    forcas = [forca_media(i, 16, 68, 86) for i in range(16)]
    campeoes, acima90, pts_camp, pts_ult = [], 0, 0, 0
    T = 50
    for _ in range(T):
        pts = temporada(rng, forcas)
        lider = max(range(16), key=lambda i: pts[i])
        campeoes.append(lider)
        acima90 += max(pts) / 90 > 0.9
        pts_camp += max(pts); pts_ult += min(pts)
    print(f"Série A, {T} temporadas: campeão com média de {pts_camp / T:.0f} pts de 90; lanterna {pts_ult / T:.0f}; "
          f"favorito campeão em {campeoes.count(0) / T:.0%}; campeão entre os 4 mais fortes em {sum(c < 4 for c in campeoes) / T:.0%}; "
          f"líder acima de 90%: {acima90}")


if __name__ == "__main__":
    main()
