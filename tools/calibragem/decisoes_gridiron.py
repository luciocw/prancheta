"""Quanto valem as decisões do jogador no futebol americano (docs/04, seção 8).

Um time escolhe, para cada adversário, o melhor plano de jogo (ataque, defesa e 4ª descida), conhecendo o elenco
e o estilo do técnico adversário. Compara com o mesmo time seguindo a regra da IA e converte a diferença em Força.

Uso: python3 decisoes_gridiron.py [semente]
"""
import random
import sys

import nucleo
from planos_gridiron import defesa

N = 2500                                   # jogos por combinação de plano
ATAQUES = {"terrestre": 0.35, "equilibrado": 0.52, "aereo": 0.68}
DEFESAS = {"equilibrada": (None, 1.0), "corrida": ("corrida", 1.0), "passe": ("passe", 1.0), "blitz": ("blitz", 1.35)}
QUARTAS = {"conservador": 0.10, "normal": 0.30, "agressivo": 0.60}
FIDELIDADE = 0.70                          # o técnico da IA segue a própria regra em 70% dos jogos


def time(rng, base):
    """Unidades com um desvio entre passe e corrida, no ataque e na defesa (elencos nunca são perfeitamente equilibrados)."""
    da, dd = rng.gauss(0, 4), rng.gauss(0, 4)
    return dict(PASSE=base + da, CORRIDA=base - da, DEF_PASSE=base + dd, DEF_CORR=base - dd, K=base, P=base)


def regra_ia(eu, ele):
    d = eu["PASSE"] - eu["CORRIDA"]
    atq = "aereo" if d > 4 else "terrestre" if d < -4 else "equilibrado"
    d = ele["PASSE"] - ele["CORRIDA"]
    dfs = "passe" if d > 4 else "corrida" if d < -4 else "equilibrada"
    return atq, dfs, "normal"


def taxa(rng, eu, ele, meu, dele, n):
    """Chance de vitória de `eu` com o plano `meu` contra `ele`, que usa `dele` em 70% dos jogos e o plano padrão no resto."""
    v = 0
    ua = defesa(eu, DEFESAS[meu[1]][0])
    for k in range(n):
        d = dele if rng.random() < FIDELIDADE else ("equilibrado", "equilibrada", "normal")
        ub = defesa(ele, DEFESAS[d[1]][0])
        pa = (ATAQUES[meu[0]], QUARTAS[meu[2]], 1.0, DEFESAS[meu[1]][1])
        pb = (ATAQUES[d[0]], QUARTAS[d[2]], 1.0, DEFESAS[d[1]][1])
        p, _ = nucleo.partida_grid(rng, ua, ub, mando=False, plano_a=pa, plano_b=pb, ot=2)
        v += p[0] > p[1]
    return v / n


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    combos = [(a, d, q) for a in ATAQUES for d in DEFESAS for q in QUARTAS]
    for nome, delta in (("time mediano", 0), ("time 4 pontos mais forte", 4), ("time 4 pontos mais fraco", -4)):
        ia_v, esp_v, escolhas, curva = [], [], {}, {1.02: [], 1.04: [], 1.06: []}
        for _ in range(12):                                             # 12 adversários
            eu, ele = time(rng, 80 + delta), time(rng, 80)
            dele = regra_ia(ele, eu)
            ia = regra_ia(eu, ele)
            ia_v.append(taxa(rng, eu, ele, ia, dele, 4 * N))
            notas = {c: taxa(rng, eu, ele, c, dele, N) for c in combos}
            melhor = max(notas, key=notas.get)
            esp_v.append(taxa(rng, eu, ele, melhor, dele, 4 * N))        # nova amostra, para não premiar o acaso da busca
            escolhas[melhor] = escolhas.get(melhor, 0) + 1
            for k in curva:
                curva[k].append(taxa(rng, {u: x * k for u, x in eu.items()}, ele, ia, dele, 2 * N))
        ia_m, esp_m = sum(ia_v) / 12, sum(esp_v) / 12
        pts = [(1.0, ia_m)] + [(k, sum(v) / 12) for k, v in curva.items()]
        hab = next((a[0] + (b[0] - a[0]) * (esp_m - a[1]) / (b[1] - a[1]) for a, b in zip(pts, pts[1:]) if a[1] <= esp_m <= b[1]), None)
        hab = (pts[-1][0] if hab is None and esp_m > pts[-1][1] else hab if hab else 1.0) - 1
        top = sorted(escolhas.items(), key=lambda x: -x[1])[:3]
        print(f"  {nome:<26} regra da IA vence {ia_m:.1%} | melhor plano vence {esp_m:.1%} ({(esp_m - ia_m) * 17:+.1f} vitórias em 17 jogos) → habilidade {hab:+.1%}")
        print("      cada +2% de Força: " + ", ".join(f"+{k - 1:.0%} → {v:.1%}" for k, v in pts[1:]) + " | planos mais escolhidos: " + ", ".join(f"{'/'.join(c)} ({n})" for c, n in top))


if __name__ == "__main__":
    print("Valor do plano de jogo: melhor plano por adversário contra a regra da IA (12 adversários por linha)")
    main()
