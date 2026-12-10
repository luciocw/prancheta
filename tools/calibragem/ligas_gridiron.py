"""Simulação de formato e equilíbrio das outras cinco ligas de futebol americano (docs/04, seção 2).

Uso: python3 ligas_gridiron.py [semente] [temporadas]
Aqui cada time é uma Força única que acompanha o orçamento (prestígio) do clube, mais a reputação do técnico.
Não há elenco individual nem finanças: o objetivo é conferir tabelas, playoffs, acesso e rebaixamento e o
grau de domínio dos melhores times em cada formato.
"""
import random
import statistics as st
import sys
from itertools import combinations

import gridiron as motor

TEC = 0.06


def novo_time(rng, nome, alvo):
    return dict(nome=nome, prest=alvo, f=alvo, rep=max(10, min(95, rng.gauss(50, 15))), ruins=0)


def forca(t):
    return t["f"] * (1 + TEC * max(-2, min(2, (t["rep"] - 50) / 15)))


def jogo(rng, a, b, neutro=False, decide=True):
    pts, _ = motor.partida(rng, forca(a), forca(b), mando=not neutro)
    while decide and pts[0] == pts[1]:
        pts[rng.random() < 0.5] += 3
    return pts


def turno(rng, grupo, tab, ida_volta):
    for a, b in combinations(grupo, 2):
        pares = [(a, b), (b, a)] if ida_volta else [((a, b) if rng.random() < 0.5 else (b, a))]
        for casa, fora in pares:
            pts = jogo(rng, casa, fora)
            v = casa if pts[0] > pts[1] else fora
            tab[v["nome"]][0] += 1
            tab[casa["nome"]][1] += pts[0] - pts[1]; tab[fora["nome"]][1] += pts[1] - pts[0]
            for t in (casa, fora):
                tab[t["nome"]][2] += 1


def ordem(grupo, tab):
    return sorted(grupo, key=lambda t: (-tab[t["nome"]][0] / max(1, tab[t["nome"]][2]), -tab[t["nome"]][1]))


def mata(rng, a, b, neutro=False):
    pts = jogo(rng, a, b, neutro)
    return a if pts[0] > pts[1] else b


def virada(rng, times, tab, faixa):
    """Força acompanha o prestígio com ruído (peneira, importados, aposentadorias); prestígio e técnico acompanham a campanha."""
    fmin, fmax = faixa
    cl = sorted(times, key=lambda t: -tab[t["nome"]][0] / max(1, tab[t["nome"]][2]))
    for i, t in enumerate(cl):
        aproveit = tab[t["nome"]][0] / max(1, tab[t["nome"]][2])
        alvo = fmax - (fmax - fmin) * i / max(1, len(cl) - 1)
        t["prest"] = max(fmin - 6, min(fmax + 2, 0.8 * t["prest"] + 0.2 * alvo))
        t["f"] = 0.6 * t["f"] + 0.4 * t["prest"] + rng.gauss(0, 2.0)
        t["ruins"] = t["ruins"] + 1 if aproveit < 0.34 else 0
        if t["ruins"] >= 2 or rng.random() < 0.04:
            t["rep"], t["ruins"] = max(10, min(95, rng.gauss(45, 12))), 0
        else:
            t["rep"] = max(5, min(99, 50 + 0.75 * (t["rep"] - 50) + 20 * (aproveit - 0.5) + rng.gauss(0, 5)))


def liga_simples(rng, T, nome, n, faixa, jogos_extra=0, vagas=4):
    """Tabela única, turno único (+ jogos extras de returno), semifinais e final. Primavera, México."""
    times = [novo_time(rng, i, faixa[1] - (faixa[1] - faixa[0]) * i / (n - 1)) for i in range(n)]
    camp, lider, melhor, pior = [], 0, [], []
    for _ in range(T):
        tab = {t["nome"]: [0, 0, 0] for t in times}
        turno(rng, times, tab, ida_volta=False)
        for _ in range(jogos_extra):                                     # rodadas extras contra adversários sorteados
            ts = times[:]; rng.shuffle(ts)
            for k in range(0, n - 1, 2):
                turno(rng, [ts[k], ts[k + 1]], tab, ida_volta=False)
        cl = ordem(times, tab)
        f = mata(rng, mata(rng, cl[0], cl[3]), mata(rng, cl[1], cl[2]), neutro=True)
        camp.append(f["nome"]); lider += f is cl[0]
        ap = [tab[t["nome"]][0] / tab[t["nome"]][2] for t in times]
        melhor.append(max(ap)); pior.append(min(ap))
        virada(rng, times, tab, faixa)
    resumo(nome, T, camp, lider, melhor, pior, tab[times[0]["nome"]][2])


def liga_dupla(rng, T, nome, n1, n2, faixa1, faixa2, confs, jogos2_ida_volta=True, cruzado=True, cai=1):
    """Duas divisões com conferências, playoffs e acesso/rebaixamento. Alemanha, Áustria (1 conferência), Brasil."""
    def montar(n, faixa, prefixo):
        ts = [novo_time(rng, f"{prefixo}{i}", faixa[1] - (faixa[1] - faixa[0]) * i / (n - 1)) for i in range(n)]
        for i, t in enumerate(ts):
            t["conf"] = i % confs
        return ts
    d1, d2 = montar(n1, faixa1, "A"), montar(n2, faixa2, "B")
    camp, lider, melhor, pior, subiu_caiu, sobe_total, jogos = [], 0, [], [], 0, 0, 0
    recem = set()
    for _ in range(T):
        tab = {t["nome"]: [0, 0, 0] for t in d1 + d2}
        for div, iv in ((d1, nome == "Alemanha"), (d2, jogos2_ida_volta)):
            for c in range(confs):
                turno(rng, [t for t in div if t["conf"] == c], tab, ida_volta=iv)
        if nome == "Áustria":                                            # 7 jogos + 3 de returno
            for _ in range(3):
                ts = d1[:]; rng.shuffle(ts)
                for k in range(0, len(ts) - 1, 2):
                    turno(rng, [ts[k], ts[k + 1]], tab, ida_volta=False)
        jogos = tab[d1[0]["nome"]][2]
        cls = [ordem([t for t in d1 if t["conf"] == c], tab) for c in range(confs)]
        if confs == 1:
            cl = cls[0]
            f = mata(rng, mata(rng, cl[0], cl[3]), mata(rng, cl[1], cl[2]), neutro=True)
        elif confs == 2:                                                 # quartas cruzadas: 1N×4S, 2N×3S, 1S×4N, 2S×3N
            n, s_ = cls
            q = [mata(rng, n[0], s_[3]), mata(rng, s_[1], n[2]), mata(rng, s_[0], n[3]), mata(rng, n[1], s_[2])]
            f = mata(rng, mata(rng, q[0], q[1]), mata(rng, q[2], q[3]), neutro=True)
        else:                                                            # wild card, final de conferência, semis nacionais
            cc = [mata(rng, mata(rng, cl[0], cl[3]), mata(rng, cl[1], cl[2])) for cl in cls]
            cc.sort(key=lambda t: -tab[t["nome"]][0] / tab[t["nome"]][2])
            f = mata(rng, mata(rng, cc[0], cc[3]), mata(rng, cc[1], cc[2]), neutro=True)
        melhor_camp = max(d1, key=lambda t: (tab[t["nome"]][0] / tab[t["nome"]][2], tab[t["nome"]][1]))
        camp.append(f["nome"]); lider += f is melhor_camp
        ap = [tab[t["nome"]][0] / tab[t["nome"]][2] for t in d1]
        melhor.append(max(ap)); pior.append(min(ap))
        caem = [cl[-1] for cl in cls][:max(cai, confs)] if confs > 1 else [cls[0][-1]]
        sobem = [ordem([t for t in d2 if t["conf"] == c], tab)[0] for c in range(confs)]
        subiu_caiu += sum(t["nome"] in recem for t in caem); sobe_total += len(recem)
        virada(rng, d1, tab, faixa1); virada(rng, d2, tab, faixa2)
        recem = {t["nome"] for t in sobem}
        for cai_t, sobe_t in zip(caem, sobem):
            d1.remove(cai_t); d2.remove(sobe_t)
            cai_t["conf"], sobe_t["conf"] = sobe_t["conf"], cai_t["conf"]
            d1.append(sobe_t); d2.append(cai_t)
    resumo(nome, T, camp, lider, melhor, pior, jogos, extra=f" | recém-promovido cai de volta no ano seguinte em {subiu_caiu / max(1, sobe_total):.0%}")


def resumo(nome, T, camp, lider, melhor, pior, jogos, extra=""):
    maior = max(camp.count(c) for c in set(camp))
    print(f"  {nome:<10} {jogos:>2} jogos | {len(set(camp)):>2} campeões diferentes em {T} temporadas, maior vencedor com {maior} títulos | "
          f"melhor campanha da fase regular é campeã em {lider / T:.0%} | aproveitamento médio do melhor {st.mean(melhor):.0%}, do pior {st.mean(pior):.0%}{extra}")


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    T = int(sys.argv[2]) if len(sys.argv) > 2 else 30
    print(f"Formato e equilíbrio das ligas ({T} temporadas cada):")
    liga_simples(rng, T, "Primavera", 8, (70, 74), jogos_extra=3)      # teto salarial igual para todos: faixa estreita
    liga_simples(rng, T, "México", 10, (52, 62))
    liga_dupla(rng, T, "Alemanha", 14, 16, (58, 68), (46, 58), confs=2)
    liga_dupla(rng, T, "Áustria", 8, 8, (52, 62), (40, 52), confs=1, jogos2_ida_volta=False)
    liga_dupla(rng, T, "Brasil", 28, 16, (44, 56), (36, 46), confs=4)


if __name__ == "__main__":
    main()
