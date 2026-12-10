"""Quanto vale mexer na postura no intervalo? (docs/02, seção 7, "habilidade")

Uso: python3 intervalo_futebol.py [semente]
Dois times iguais (4-4-2). O adversário segue o estilo dele o jogo todo. Compara três condutas do meu time:
  manter     a postura inicial até o fim
  simples    vencendo → retranca, perdendo → ofensiva, empatando → mantém
  esperta    a melhor postura para cada placar no intervalo e cada postura do adversário (busca por simulação)
"""
import random
import sys

import nucleo

POSTURAS = ("retranca", "equilibrada", "ofensiva")
N = 60000


def jogo(rng, minha1, dele, regra, em_casa):
    """regra(diferença de gols no intervalo) → minha postura no segundo tempo."""
    a, b = (70, 70)
    pa, pb = (minha1, dele) if em_casa else (dele, minha1)
    est = nucleo.trecho_fut(rng, a, b, 45 + rng.randint(1, 3), post_a=pa, post_b=pb)
    dif = (est[0] - est[1]) if em_casa else (est[1] - est[0])
    minha2 = regra(dif)
    pa, pb = (minha2, dele) if em_casa else (dele, minha2)
    est = nucleo.trecho_fut(rng, a, b, 45 + rng.randint(2, 6), estado=est, post_a=pa, post_b=pb)
    meu, d = (est[0], est[1]) if em_casa else (est[1], est[0])
    return 3 if meu > d else (1 if meu == d else 0)


def media(rng, minha1, dele, regra, n=N):
    return sum(jogo(rng, minha1, dele, regra, em_casa) for em_casa in (True, False) for _ in range(n // 2)) / (n // 2 * 2)


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    print("Pontos por jogo do meu time (média de casa e fora) contra cada estilo de adversário; início com a postura que vence o estilo dele")
    contra = {"ofensiva": "retranca", "retranca": "equilibrada", "equilibrada": "ofensiva"}
    tot = {"manter": 0.0, "simples": 0.0, "esperta": 0.0}
    for dele in POSTURAS:
        ini = contra[dele]
        manter = media(rng, ini, dele, lambda d: ini)
        simples = media(rng, ini, dele, lambda d: "retranca" if d > 0 else ("ofensiva" if d < 0 else ini))
        tabela = {}
        for d in (-2, -1, 0, 1, 2):                                   # melhor postura por placar no intervalo
            melhor, qual = -1, None
            for p in POSTURAS:
                x = media(rng, ini, dele, lambda dd, p=p, d=d: p if max(-2, min(2, dd)) == d else ini, n=30000)
                if x > melhor:
                    melhor, qual = x, p
            tabela[d] = qual
        esperta = media(rng, ini, dele, lambda d: tabela[max(-2, min(2, d))])
        tot["manter"] += manter / 3; tot["simples"] += simples / 3; tot["esperta"] += esperta / 3
        print(f"  adversário {dele:<12} manter {manter:.3f} | simples {simples:.3f} | esperta {esperta:.3f} | melhor postura por placar (−2, −1, 0, +1, +2): "
              + ", ".join(tabela[d] for d in (-2, -1, 0, 1, 2)))
    g1, g2 = (tot["simples"] - tot["manter"]) * 30, (tot["esperta"] - tot["manter"]) * 30
    print(f"Em 30 rodadas: regra simples {g1:+.1f} pts, conduta esperta {g2:+.1f} pts sobre quem não mexe (cada +2% de Força vale cerca de 2,3 pts → {g2 / 2.3 * 2:+.1f}%)")


if __name__ == "__main__":
    main()
