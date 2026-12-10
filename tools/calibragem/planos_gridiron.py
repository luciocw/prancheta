"""Equilíbrio do plano de jogo do futebol americano (docs/04, seção 4): nenhuma opção deve dominar.

Uso: python3 planos_gridiron.py [semente]
Cada linha: time A com a opção indicada contra time B no plano padrão, campo neutro, 100.000 jogos.
"""
import os
import random
import sys

import nucleo

N = 100_000
EQUIL = dict(PASSE=80, CORRIDA=80, DEF_PASSE=80, DEF_CORR=80, K=80, P=80)
# efeito de fechar um setor: (setor priorizado, o outro). Variável de ambiente FECHA="1.14,0.88" para testar
FECHA = tuple(float(x) for x in os.environ.get("FECHA", "1.14,0.88").split(","))
PADRAO = nucleo.PLANO_PADRAO          # passe 52%, arrisca 4ª em 30%, relógio 1,0, longa sofrida 1,0


def vence(rng, ua, ub, pa=PADRAO, pb=PADRAO):
    v = e = pts = 0
    for _ in range(N):
        p, _ = nucleo.partida_grid(rng, ua, ub, mando=False, plano_a=pa, plano_b=pb, ot=2)
        v += p[0] > p[1]; pts += p[0] + p[1]
    return v / N, pts / N


def defesa(u, modo):
    u = dict(u)
    if modo == "corrida": u["DEF_CORR"] *= FECHA[0]; u["DEF_PASSE"] *= FECHA[1]
    if modo == "passe": u["DEF_PASSE"] *= FECHA[0]; u["DEF_CORR"] *= FECHA[1]
    if modo == "blitz": u["DEF_PASSE"] *= 1.12; u["DEF_CORR"] *= 0.97
    return u


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    aereo = dict(EQUIL, PASSE=86, CORRIDA=74)
    terrestre = dict(EQUIL, PASSE=74, CORRIDA=86)
    print("Ataque (fração de passe): elenco equilibrado | elenco forte no passe (86/74) | elenco forte na corrida (74/86)")
    for nome, fr in (("Terrestre 35%", 0.35), ("Equilibrado 52%", 0.52), ("Aéreo 68%", 0.68)):
        pl = (fr, 0.30, 1.0, 1.0)
        print(f"  {nome:<16} {vence(rng, EQUIL, EQUIL, pl)[0]:.1%} | {vence(rng, aereo, EQUIL, pl)[0]:.1%} | {vence(rng, terrestre, EQUIL, pl)[0]:.1%}")
    print("4ª descida (chance de arriscar entre o meio-campo e a jarda 37):")
    for nome, q in (("Conservador 10%", 0.10), ("Normal 30%", 0.30), ("Agressivo 60%", 0.60)):
        v, pts = vence(rng, EQUIL, EQUIL, (0.52, q, 1.0, 1.0))
        print(f"  {nome:<16} vence {v:.1%} | pontos somados por jogo {pts:.1f}")
    print("Ritmo (tempo gasto por série): time igual | time 4 pontos mais forte | time 4 pontos mais fraco")
    forte, fraco = {k: v + 4 for k, v in EQUIL.items()}, {k: v - 4 for k, v in EQUIL.items()}
    for nome, r in (("Gastar relógio ×1,25", 1.25), ("Normal", 1.0), ("Acelerado ×0,80", 0.80)):
        pl = (0.52, 0.30, r, 1.0)
        print(f"  {nome:<21} {vence(rng, EQUIL, EQUIL, pl)[0]:.1%} | {vence(rng, forte, EQUIL, pl)[0]:.1%} | {vence(rng, fraco, EQUIL, pl)[0]:.1%}")
    print("Defesa contra ataque: equilibrado 52% | terrestre 35% | aéreo 68%")
    for nome, modo, longa in (("Equilibrada", None, 1.0), ("Fechar a corrida", "corrida", 1.0), ("Fechar o passe", "passe", 1.0), ("Blitz", "blitz", 1.35)):
        linha = []
        for fr in (0.52, 0.35, 0.68):
            linha.append(vence(rng, defesa(EQUIL, modo), EQUIL, (0.52, 0.30, 1.0, longa), (fr, 0.30, 1.0, 1.0))[0])
        print(f"  {nome:<17} " + " | ".join(f"{x:.1%}" for x in linha))


if __name__ == "__main__":
    main()
