"""Cansaço dentro da partida: quanto passam a valer as substituições? (docs/02, seção 4.3)

Regra testada: a partir dos 60 minutos, cada titular que continua em campo rende CANSACO a menos.
Quem entra rende 100% da própria Força. O adversário (IA) faz 3 trocas aos 60, com reservas 4 pontos mais fracos.

Uso: python3 cansaco_futebol.py [semente]
"""
import random
import sys

import nucleo

N = 80000
BASE = 70.0


def forca_final(k, reserva, cansaco):
    """Força do time nos últimos 30 minutos com k trocas e reservas `reserva` pontos abaixo dos titulares."""
    return ((11 - k) * BASE * (1 - cansaco) + k * (BASE - reserva)) / 11


def pontos(rng, k, reserva, cansaco, n=N):
    tot = 0
    adv = forca_final(3, 4, cansaco)
    eu = forca_final(k, reserva, cansaco)
    for i in range(n):
        casa = i % 2 == 0
        a1, b1 = BASE, BASE
        est = nucleo.trecho_fut(rng, a1, b1, 60)
        a2, b2 = (eu, adv) if casa else (adv, eu)
        est = nucleo.trecho_fut(rng, a2, b2, 30 + rng.randint(3, 9), estado=est)
        meu, dele = (est[0], est[1]) if casa else (est[1], est[0])
        tot += 3 if meu > dele else (1 if meu == dele else 0)
    return tot / n


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    for cansaco in (0.06, 0.10):
        print(f"\nCansaço de {cansaco:.0%} depois dos 60 minutos. Pontos por jogo (e diferença em 30 rodadas contra fazer 3 trocas):")
        for nome, reserva in (("banco forte (reservas 2 pontos abaixo)", 2), ("banco médio (4 abaixo)", 4), ("banco fraco (8 abaixo)", 8)):
            r = {k: pontos(rng, k, reserva, cansaco) for k in (0, 3, 5)}
            print(f"  {nome:<40} sem trocas {r[0]:.3f} ({(r[0] - r[3]) * 30:+.1f}) | 3 trocas {r[3]:.3f} | 5 trocas {r[5]:.3f} ({(r[5] - r[3]) * 30:+.1f})")


if __name__ == "__main__":
    main()
