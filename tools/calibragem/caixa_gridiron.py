"""Caixa semanal do futebol americano (docs/04, seção 6): a divisão da receita ao longo da temporada deixa algum time no vermelho?

Receita e custos por temporada já foram simulados (mundo_gridiron.py). Aqui só se confere o caminho semana a semana:
o pior saldo durante a temporada e quantas semanas no vermelho, para um time com folha de 65% da receita e custos de 30%.

Uso: python3 caixa_gridiron.py [semente]
"""
import random
import statistics as st
import sys

LIGAS = {
    # semanas de temporada regular, jogos em casa, divisão da receita (TV e cota, patrocínio, bilheteria, prêmios)
    "Liga Nacional": dict(semanas=18, casa=(8, 9), div=(0.55, 0.20, 0.20, 0.05)),
    "Liga da Primavera": dict(semanas=10, casa=(5, 5), div=(0.55, 0.20, 0.20, 0.05)),
    "Demais ligas (10 jogos)": dict(semanas=10, casa=(5, 5), div=(0.10, 0.50, 0.30, 0.10)),
}
FOLHA, OPERACIONAL = 0.65, 0.30
N = 20000


def temporada(rng, liga, adiantado, premio_fixo, var=0.25, div=None):
    """Devolve (pior saldo, semanas no vermelho, saldo final), em fração da receita da temporada.
    adiantado: fração do patrocínio paga na semana 1. premio_fixo: fração dos prêmios paga a todos por participação."""
    w = liga["semanas"]
    tv, pat, bil, pre = div or liga["div"]
    casa = rng.choice(liga["casa"])
    em_casa = set(rng.sample(range(w), casa))
    fase = rng.uniform(1 - var, 1 + var)                 # bilheteria varia com a fase do time (±25% na primeira proposta)
    campanha = rng.random()                              # 0 = lanterna, 1 = campeão
    saldo, pior, vermelho = 0.0, 0.0, 0
    for s in range(w):
        saldo += tv / w + pat * (1 - adiantado) / w + (pat * adiantado if s == 0 else 0)
        if s in em_casa:
            saldo += bil / casa * fase * rng.uniform(0.85, 1.15)
        saldo -= (FOLHA + OPERACIONAL) / w
        pior = min(pior, saldo)
        vermelho += saldo < 0
    saldo += pre * (premio_fixo + (1 - premio_fixo) * 2 * campanha ** 2 * 1.5)   # prêmio por campanha: média igual à fração prevista
    return pior, vermelho, saldo


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    print(f"Time com folha de {FOLHA:.0%} da receita e custos de {OPERACIONAL:.0%}. Valores em % da receita da temporada; {N} temporadas por linha.\n")
    for nome, liga in LIGAS.items():
        print(nome)
        menor = nome.startswith("Demais")
        adotada = (0.10, 0.55, 0.30, 0.05) if menor else None          # ligas menores: mais patrocínio, menos prêmio
        for rotulo, adi, fixo, var, div in (("patrocínio semanal, prêmio só por campanha", 0.0, 0.0, 0.25, None),
                                            ("metade do patrocínio na semana 1", 0.5, 0.0, 0.25, None),
                                            ("metade do patrocínio na semana 1 + metade do prêmio garantida", 0.5, 0.5, 0.25, None),
                                            ("ADOTADA: idem, bilheteria ±15%" + (", patrocínio 55% e prêmio 5%" if menor else ""), 0.5, 0.5, 0.15, adotada)):
            r = [temporada(rng, liga, adi, fixo, var, div) for _ in range(N)]
            pior = sorted(x[0] for x in r)
            print(f"  {rotulo:<62} pior saldo típico {st.median(pior):+.1%} (1 em 20: {pior[N // 20]:+.1%}) | semanas no vermelho {st.mean(x[1] for x in r):.1f} de {liga['semanas']} | "
                  f"fecha a temporada no vermelho em {sum(x[2] < 0 for x in r) / N:.0%}")
        print()


if __name__ == "__main__":
    main()
