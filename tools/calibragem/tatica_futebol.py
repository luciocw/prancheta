"""Quanto vale a tática no futebol? (docs/02, seção 7, "habilidade")

Uso: python3 tatica_futebol.py [semente]
Um time numa liga de 16 (Força 68 a 86, elencos homogêneos) joga a temporada com três políticas:
  fixa      4-4-2 equilibrada sempre
  IA        a regra dos técnicos da IA: ofensiva em casa contra mais fraco, retranca fora contra mais forte
  esperta   a melhor formação e postura para cada adversário e mando (busca por simulação)
Os adversários usam sempre a regra da IA. O resultado é convertido em "habilidade": o aumento de Força
que daria o mesmo ganho de pontos.
"""
import os
import random
import sys

import futebol as motor
import nucleo

FORMACOES = motor.FORMACOES
POSTURAS = ("retranca", "equilibrada", "ofensiva")
N_BUSCA, N_FINAL = 2500, 20000
HET = float(os.environ.get("HET", "3"))            # desvio da Força entre os setores de um mesmo time (0 = elenco homogêneo)
VARIANTES = {
    "v1": ((1.10, 1.0, 0.86), (0.88, 1.0, 1.10), (0.86, 1.0, 1.08)),      # posturas da primeira calibragem
    "v2": ((1.18, 1.0, 0.80), (0.82, 1.0, 1.18), (0.80, 1.0, 1.12)),      # posturas com efeito maior
    "v3": ((1.25, 1.0, 0.76), (0.78, 1.0, 1.25), (0.76, 1.0, 1.15)),
}


def setores(rng, f):
    return {k: f + rng.gauss(0, HET) for k in ("GOL", "DEF", "MEI", "ATA")} if HET else {k: f for k in ("GOL", "DEF", "MEI", "ATA")}


def vezes(s, k):
    return {x: v * k for x, v in s.items()}


def media(s):
    return sum(s.values()) / 4


def regra_ia(meu, dele, em_casa):
    if em_casa and meu > dele + 1: return "ofensiva"
    if not em_casa and meu < dele - 1: return "retranca"
    return "equilibrada"


FORMACOES_IA = [(4, 4, 2), (4, 3, 3), (3, 5, 2), (4, 5, 1), (5, 3, 2), (3, 4, 3)]
FIDELIDADE = float(os.environ.get("FIDELIDADE", "0.7"))     # com que frequência o técnico da IA segue o próprio estilo


def tatica_ia(time, adv_n, em_casa):
    """Técnico da IA: formação preferida fixa; postura do seu estilo em 70% dos jogos, a da regra nos outros 30%."""
    dist = {time["estilo"]: FIDELIDADE}
    r = regra_ia(time["n"], adv_n, em_casa)
    dist[r] = dist.get(r, 0) + 1 - FIDELIDADE
    return time["forma"], dist


def pontos(rng, n, f_casa, f_fora, t_casa, t_fora, eu_casa):
    tot = 0
    for _ in range(n):
        g, _, _ = nucleo.partida_fut(rng, f_casa, f_fora, t_casa[0], t_fora[0], t_casa[1], t_fora[1])
        meu, dele = (g[0], g[1]) if eu_casa else (g[1], g[0])
        tot += 3 if meu > dele else (1 if meu == dele else 0)
    return tot / n


def esperado(rng, n, meu_s, minha, adv, em_casa):
    """Pontos esperados da minha tática (formação, postura) contra a distribuição de posturas do adversário."""
    forma_adv, dist = adv["tatica"]
    tot = 0.0
    for post, prob in dist.items():
        casa, fora = (minha, (forma_adv, post)) if em_casa else ((forma_adv, post), minha)
        tot += prob * pontos(rng, max(200, int(n * prob)), meu_s if em_casa else adv["s"], adv["s"] if em_casa else meu_s, casa, fora, em_casa)
    return tot


def temporada(rng, eu, k, liga, politica):
    """Pontos esperados em 30 jogos; k = multiplicador real da Força (o adversário enxerga a Força nominal)."""
    total = 0.0
    escolhas = {}
    meu = vezes(eu["s"], k)
    for dele in liga:
        for em_casa in (True, False):
            adv = dict(dele, tatica=tatica_ia(dele, eu["n"], not em_casa))
            if politica == "fixa":
                opcoes = {((4, 4, 2), "equilibrada"): 1.0}
            elif politica == "IA":
                forma, dist = tatica_ia(eu, dele["n"], em_casa)
                opcoes = {(forma, p): pr for p, pr in dist.items()}
            else:
                melhor, minha = -1, None
                for f in FORMACOES:
                    for p in POSTURAS:
                        x = esperado(rng, N_BUSCA, meu, (f, p), adv, em_casa)
                        if x > melhor:
                            melhor, minha = x, (f, p)
                escolhas[minha] = escolhas.get(minha, 0) + 1
                opcoes = {minha: 1.0}
            for minha, pr in opcoes.items():
                total += pr * esperado(rng, N_FINAL, meu, minha, adv, em_casa)
    return total, escolhas


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    var = os.environ.get("POSTURAS", "v1")
    nucleo.config_posturas(*VARIANTES[var])
    enc = tuple(float(x) for x in os.environ.get("ENCAIXE", "1.18,1.50,1.28").split(","))
    nucleo.config_encaixe(*enc)
    if os.environ.get("CURVA5"):                       # teste: meio-campo de cinco rende menos
        c5 = float(os.environ["CURVA5"]); nucleo.config_curva_meio(c5, c5 + 0.02)   # padrão atual: 1,02 e 1,04
    print(f"Encaixe (ofensiva>equilibrada, retranca>ofensiva, equilibrada>retranca): {enc}")
    print(f"Posturas {var} (DEF, ATA, ritmo para retranca/equilibrada/ofensiva): {VARIANTES[var]} | desvio entre setores: {HET}")
    times = []
    for i in range(16):
        st_ = setores(rng, motor.forca_media(i, 16, 68, 86))
        times.append(dict(s=st_, n=media(st_), estilo=rng.choice(POSTURAS), forma=rng.choice(FORMACOES_IA)))
    print(f"Técnicos da IA seguem o próprio estilo em {FIDELIDADE:.0%} dos jogos; o humano conhece o estilo e a formação do adversário, não a escolha do dia")
    print("Pontos esperados em 30 rodadas, por política, e a habilidade equivalente da política esperta sobre a IA:")
    for rot, idx in (("favorito (2º mais forte)", 1), ("meio de tabela (8º)", 7), ("ameaçado (14º)", 13)):
        meu = dict(times[idx], forma=(4, 4, 2), estilo="equilibrada")
        liga = [t for i, t in enumerate(times) if i != idx]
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
        top = sorted(esc.items(), key=lambda x: -x[1])[:4]
        nform = len({f for (f, p) in esc}); npost = {p: sum(n for (f, pp), n in esc.items() if pp == p) for p in POSTURAS}
        print(f"  {rot:<25} fixa {fixa:.1f} | IA {ia:.1f} | esperta {esperta:.1f} (+{esperta - ia:.1f} pts) → habilidade "
              + (f"+{hab:.1%}" if hab is not None else "acima de +8%")
              + f" | {nform} formações usadas; posturas: " + ", ".join(f"{p} {n}" for p, n in npost.items())
              + " | mais comuns: " + ", ".join(f"{f[0]}-{f[1]}-{f[2]} {p} ({n})" for (f, p), n in top))
        print("      cada +2% de Força vale: " + ", ".join(f"+{(k - 1):.0%} → {p - ia:+.1f} pts" for k, p in curva))


if __name__ == "__main__":
    main()
