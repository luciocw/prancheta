"""Quanto vale a tática no futebol? (docs/02, seção 7, "habilidade")

Uso: python3 tatica_futebol.py [semente]
Um time numa liga de 16 (Força 68 a 86, elencos homogêneos) joga a temporada com três políticas:
  fixa      4-4-2 equilibrada sempre
  IA        a regra dos técnicos da IA: ofensiva em casa contra mais fraco, retranca fora contra mais forte
  esperta   a melhor formação e postura para cada adversário e mando (busca por simulação)
Os adversários usam sempre a regra da IA. O resultado é convertido em "habilidade": o aumento de Força
que daria o mesmo ganho de pontos.
"""
import random
import sys

import futebol as motor
import nucleo

FORMACOES = motor.FORMACOES
POSTURAS = ("retranca", "equilibrada", "ofensiva")
N_BUSCA, N_FINAL = 3000, 20000


def regra_ia(meu, dele, em_casa):
    if em_casa and meu > dele + 1: return (4, 4, 2), "ofensiva"
    if not em_casa and meu < dele - 1: return (4, 4, 2), "retranca"
    return (4, 4, 2), "equilibrada"


def pontos(rng, n, f_casa, f_fora, t_casa, t_fora, eu_casa):
    tot = 0
    for _ in range(n):
        g, _, _ = nucleo.partida_fut(rng, f_casa, f_fora, t_casa[0], t_fora[0], t_casa[1], t_fora[1])
        meu, dele = (g[0], g[1]) if eu_casa else (g[1], g[0])
        tot += 3 if meu > dele else (1 if meu == dele else 0)
    return tot / n


def temporada(rng, meu, k, liga, politica):
    """Pontos esperados em 30 jogos; meu = Força nominal (o adversário enxerga essa), k = multiplicador real."""
    total = 0.0
    escolhas = {}
    for dele in liga:
        for em_casa in (True, False):
            adv = regra_ia(dele, meu, not em_casa)
            if politica == "fixa":
                minha = ((4, 4, 2), "equilibrada")
            elif politica == "IA":
                minha = regra_ia(meu, dele, em_casa)
            else:
                melhor, minha = -1, None
                for f in FORMACOES:
                    for p in POSTURAS:
                        casa, fora = ((f, p), adv) if em_casa else (adv, (f, p))
                        x = pontos(rng, N_BUSCA, meu * k if em_casa else dele, dele if em_casa else meu * k, casa, fora, em_casa)
                        if x > melhor:
                            melhor, minha = x, (f, p)
                escolhas[minha] = escolhas.get(minha, 0) + 1
            casa, fora = (minha, adv) if em_casa else (adv, minha)
            total += pontos(rng, N_FINAL, meu * k if em_casa else dele, dele if em_casa else meu * k, casa, fora, em_casa)
    return total, escolhas


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    forcas = [motor.forca_media(i, 16, 68, 86) for i in range(16)]
    print("Pontos esperados em 30 rodadas, por política, e a habilidade equivalente da política esperta sobre a IA:")
    for rot, idx in (("favorito (2º mais forte)", 1), ("meio de tabela (8º)", 7), ("ameaçado (14º)", 13)):
        meu = forcas[idx]
        liga = [f for i, f in enumerate(forcas) if i != idx]
        fixa, _ = temporada(rng, meu, 1.0, liga, "fixa")
        ia, _ = temporada(rng, meu, 1.0, liga, "IA")
        esperta, esc = temporada(rng, meu, 1.0, liga, "esperta")
        curva = [(k, temporada(rng, meu, k, liga, "IA")[0]) for k in (1.02, 1.04, 1.06, 1.08)]
        ant_k, ant_p, hab = 1.0, ia, None
        for k, p in curva:
            if p >= esperta:
                hab = ant_k + (k - ant_k) * (esperta - ant_p) / max(1e-9, p - ant_p) - 1
                break
            ant_k, ant_p = k, p
        top = sorted(esc.items(), key=lambda x: -x[1])[:3]
        print(f"  {rot:<25} fixa {fixa:.1f} | IA {ia:.1f} | esperta {esperta:.1f} (+{esperta - ia:.1f} pts) → habilidade "
              + (f"+{hab:.1%}" if hab is not None else "acima de +8%")
              + " | escolhas mais comuns: " + ", ".join(f"{f[0]}-{f[1]}-{f[2]} {p} ({n})" for (f, p), n in top))
        print("      cada +2% de Força vale: " + ", ".join(f"+{(k - 1):.0%} → {p - ia:+.1f} pts" for k, p in curva))


if __name__ == "__main__":
    main()
