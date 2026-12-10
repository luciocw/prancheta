"""Simulação de várias temporadas da Liga Nacional (formato NFL) com elenco individual:
teto salarial, draft de 7 rodadas, mercado livre, evolução, aposentadoria, reputação do técnico e playoffs (docs/04).

Uso: python3 economia_gridiron.py [semente] [temporadas]
Tabela pela fórmula oficial de 17 jogos; playoffs com 14 times; ordem do draft pela fase de eliminação.
"""
import os
import random
import statistics as st
import sys

import gridiron as motor
import nucleo

LIMITE_SO_REPUTACAO = os.environ.get("LIMITE_SOMA") != "1"

G = dict(
    faixa=(78, 90),
    elenco={"QB": 3, "RB": 4, "WR": 6, "TE": 3, "OL": 9, "DL": 9, "LB": 7, "DB": 10, "K": 1, "P": 1},
    titulares={"QB": 1, "RB": 1, "WR": 3, "TE": 1, "OL": 5, "DL": 4, "LB": 3, "DB": 4, "K": 1, "P": 1},
    peso_sal={"QB": 3.0, "RB": 0.7, "WR": 1.2, "TE": 0.7, "OL": 1.1, "DL": 1.2, "LB": 0.9, "DB": 1.0, "K": 0.3, "P": 0.25},
    sal_base=1.0, sal_ref=75, sal_cresc=1.11,       # $ milhões por temporada = base × peso × cresc^(Força − ref)
    sal_min=0.8,
    calouro_desconto=0.45,                          # contrato de calouro: 4 anos a 45% do valor de mercado
    teto_folga=1.00,                                # teto = folha média inicial da liga × folga
    draft_media1=79.0, draft_queda=2.6, draft_dp=4.5,   # Força média do calouro na 1ª rodada, queda por rodada, desvio
    nao_draftado=62,
    draft_slot=4.0,                                 # quanto a primeira escolha de cada rodada vale mais que a última
    lesao_titular=0.0375,                           # 24 titulares × 3,75% ≈ 0,9 lesão por time por jogo
    renova_ate=0.97, renova_prob=0.85,              # renova titulares enquanto a folha couber em 97% do teto
    vantagem_max=float(os.environ.get("VANTAGEM_MAX", "0.12")),                              # limite da soma de reputação e habilidade do técnico
    tecnico_efeito=0.09,                            # ±9% nas unidades a cada 15 pontos de reputação do técnico acima ou abaixo de 50
    rep_inercia=0.40, rep_ganho=0.8, rep_ruido=13.0,  # reputação: volta 60% à média por ano, +0,8 por vitória acima de 8,5, acaso de ±13
    rep_novo=(45, 12),                              # técnico recém-contratado
    gestao_draft=1.5,                               # pontos de Força por unidade de qualidade da diretoria
)
POS = list(G["elenco"])


def mercado_sal(j):
    idade = 1.0 if j["i"] <= 29 else (0.8 if j["i"] <= 31 else 0.55)
    return max(G["sal_min"], G["sal_base"] * G["peso_sal"][j["pos"]] * G["sal_cresc"] ** (j["f"] - G["sal_ref"]) * idade)


def novo(pos, f, idade, anos, calouro=False):
    j = dict(pos=pos, f=max(30, min(99, round(f))), i=idade, anos=anos)
    j["sal"] = mercado_sal(j) * (G["calouro_desconto"] if calouro else 1.0)
    return j


def melhores(time, pos, n, so_disponiveis=False):
    return sorted((j for j in time["elenco"] if j["pos"] == pos and not (so_disponiveis and j.get("fora", 0) > 0)), key=lambda j: -j["f"])[:n]


def unidades(time):
    m = lambda pos: (lambda l: sum(j["f"] for j in l) / len(l) if l else 45)(melhores(time, pos, G["titulares"][pos], so_disponiveis=True))
    qb, rb, wr, te, ol, dl, lb, db = (m(p) for p in ("QB", "RB", "WR", "TE", "OL", "DL", "LB", "DB"))
    k = G["tecnico_efeito"] * max(-2, min(2, (time["rep"] - 50) / 15))    # reputação do técnico (50 é a média da liga)
    if LIMITE_SO_REPUTACAO:                                              # como o jogo real funciona: o limite vale para o bônus de reputação;
        k = 1 + max(-G["vantagem_max"], min(G["vantagem_max"], k)) + time.get("hab", 0.0)   # o que o jogador ganha com as próprias decisões entra por cima
    else:                                                                # primeira versão do teste: limite sobre a soma
        k = 1 + max(-G["vantagem_max"], min(G["vantagem_max"], k + time.get("hab", 0.0)))
    return dict(PASSE=k * (0.45 * qb + 0.30 * wr + 0.05 * te + 0.20 * ol), CORRIDA=k * (0.45 * rb + 0.45 * ol + 0.10 * te),
                DEF_PASSE=k * (0.55 * db + 0.30 * dl + 0.15 * lb), DEF_CORR=k * (0.50 * dl + 0.40 * lb + 0.10 * db), K=m("K"), P=m("P"))


def forca_tit(time):
    js = [j for p in POS for j in melhores(time, p, G["titulares"][p])]
    return sum(j["f"] for j in js) / len(js)


def folha(time):
    return sum(j["sal"] for j in time["elenco"])


def criar(rng):
    times = []
    ordem = list(range(32))
    for idx in range(32):
        conf, div, pos = idx // 16, (idx % 16) // 4, idx % 4
        alvo = motor_forca(ordem[idx] if False else rng.randrange(32), 32)
        elenco = []
        for p, n in G["elenco"].items():
            for k in range(n):
                tit = k < G["titulares"][p]
                idade = rng.randint(22, 33)
                elenco.append(novo(p, rng.gauss(alvo - (0 if tit else 10), 4), idade, rng.randint(1, 4)))
        times.append(dict(id=idx, conf=conf, div=div, elenco=elenco, rank=pos, v=0, gestao=rng.gauss(0, 1), rep=max(10, min(95, rng.gauss(50, 15))), ruins=0, elim=0))
    return times


def motor_forca(pos, n):
    fmin, fmax = G["faixa"]
    return fmax - (fmax - fmin) * (pos / (n - 1)) ** 0.85


def tabela(times, ano):
    """Fórmula oficial: 6 de divisão + 4 intraconferência + 4 interconferência + 2 por posição + 1 (17º jogo)."""
    d = {(t["conf"], t["div"]): [] for t in times}
    for t in times:
        d[(t["conf"], t["div"])].append(t)
    for k in d:
        d[k].sort(key=lambda t: t["rank"])
    jogos = []
    par_intra = [[(0, 1), (2, 3)], [(0, 2), (1, 3)], [(0, 3), (1, 2)]][ano % 3]
    for c in (0, 1):
        for dv in range(4):
            ts = d[(c, dv)]
            for i in range(4):
                for j in range(4):
                    if i != j:
                        jogos.append((ts[i], ts[j]))                     # ida e volta na divisão
        for a, b in par_intra:
            for i, ta in enumerate(d[(c, a)]):
                for j, tb in enumerate(d[(c, b)]):
                    jogos.append((ta, tb) if (i + j) % 2 == 0 else (tb, ta))
        parceiro = {a: b for a, b in par_intra} | {b: a for a, b in par_intra}
        for a in range(4):
            for b in range(a + 1, 4):
                if parceiro[a] != b:
                    for r in range(4):                                   # mesma posição, divisões restantes
                        ta, tb = d[(c, a)][r], d[(c, b)][r]
                        jogos.append((ta, tb) if (a + b + r + ano) % 2 == 0 else (tb, ta))
    for dv in range(4):
        outro = (dv + ano) % 4
        for i, ta in enumerate(d[(0, dv)]):
            for j, tb in enumerate(d[(1, outro)]):
                jogos.append((ta, tb) if (i + j) % 2 == 0 else (tb, ta))
        outro17 = (dv + ano + 2) % 4
        for r in range(4):                                               # 17º jogo: a conferência com 9 em casa alterna
            ta, tb = d[(0, dv)][r], d[(1, outro17)][r]
            jogos.append((ta, tb) if ano % 2 == 0 else (tb, ta))
    return jogos


def temporada(rng, times, ano):
    for t in times:
        t.update(v=0, e=0, pf=0, pc=0)
    jogos = tabela(times, ano)
    cont = {t["id"]: 0 for t in times}
    empates = 0
    for t in times:
        for j in t["elenco"]:
            j["fora"] = 0
    for a, b in jogos:
        cont[a["id"]] += 1; cont[b["id"]] += 1
        pts, extra = nucleo.partida_grid(rng, unidades(a), unidades(b), ot=1)   # prorrogação da NFL: 10 minutos, posse para os dois
        for t in (a, b):                                                  # lesões: cada titular tem 3,75% de chance por jogo
            for j in t["elenco"]:
                if j.get("fora", 0) > 0:
                    j["fora"] -= 1
            for pos, n in G["titulares"].items():
                for j in melhores(t, pos, n, so_disponiveis=True):
                    if rng.random() < G["lesao_titular"]:
                        x = rng.random()
                        j["fora"] = rng.randint(1, 2) if x < 0.70 else (rng.randint(3, 6) if x < 0.90 else 17)
                        t["lesoes"] = t.get("lesoes", 0) + 1
        a["pf"] += pts[0]; a["pc"] += pts[1]; b["pf"] += pts[1]; b["pc"] += pts[0]
        if pts[0] == pts[1]:
            a["e"] += 1; b["e"] += 1; empates += 1
            continue
        venc = a if pts[0] > pts[1] else b
        venc["v"] += 1
    assert all(n == 17 for n in cont.values()), cont
    for c in (0, 1):
        for dv in range(4):
            ts = sorted((t for t in times if t["conf"] == c and t["div"] == dv), key=lambda t: -(t["v"] + t["e"] / 2 + (t["pf"] - t["pc"]) / 1e4))
            for r, t in enumerate(ts):
                t["rank"] = r
    return len(jogos), empates


def playoffs(rng, times):
    """14 times: 4 campeões de divisão + 3 wild cards por conferência; o 1 folga; chave refeita a cada rodada."""
    uni = {t["id"]: unidades(t) for t in times}
    camp = lambda t: t["v"] + t["e"] / 2 + (t["pf"] - t["pc"]) / 1e4
    for t in times:
        t["elim"] = 0

    def duelo(a, b, neutro=False):
        pts, _ = nucleo.partida_grid(rng, uni[a["id"]], uni[b["id"]], mando=not neutro, ot=2)   # até haver vencedor
        return (a, b) if pts[0] > pts[1] else (b, a)

    finalistas, cabeca = [], {}
    for c in (0, 1):
        conf = [t for t in times if t["conf"] == c]
        campeoes = sorted((t for t in conf if t["rank"] == 0), key=camp, reverse=True)
        wild = sorted((t for t in conf if t["rank"] != 0), key=camp, reverse=True)[:3]
        seeds = campeoes + wild
        for i, t in enumerate(seeds):
            cabeca[t["id"]] = i + 1
        vivos = [seeds[0]]
        for a, b in ((1, 6), (2, 5), (3, 4)):
            v, p = duelo(seeds[a], seeds[b]); vivos.append(v); p["elim"] = 1
        vivos.sort(key=lambda t: cabeca[t["id"]])
        prox = []
        for a, b in ((vivos[0], vivos[3]), (vivos[1], vivos[2])):
            v, p = duelo(a, b); prox.append(v); p["elim"] = 2
        prox.sort(key=lambda t: cabeca[t["id"]])
        v, p = duelo(prox[0], prox[1]); p["elim"] = 3
        finalistas.append(v)
    v, p = duelo(finalistas[0], finalistas[1], neutro=True)
    p["elim"], v["elim"] = 4, 5
    return v, cabeca[v["id"]]


def entressafra(rng, times, teto, stats):
    livres = []
    for t in times:
        if "gestao_fixa" in t:                              # time de um humano: a qualidade das escolhas de draft e de elenco é a dele
            t["gestao"] = t["gestao_fixa"]
        else:
            t["gestao"] = max(-2, min(2, t["gestao"] * 0.85 + rng.gauss(0, 0.5)))   # qualidade da diretoria, muda devagar
        t["ruins"] = t["ruins"] + 1 if t["v"] < 6 else 0
        t["vaga"] = False
        if (t["ruins"] >= 2 or rng.random() < 0.04) and not t.get("protegido"):   # duas temporadas ruins (ou saída espontânea): técnico novo
            t["rep"], t["ruins"], t["vaga"] = max(10, min(95, rng.gauss(*G["rep_novo"]))), 0, True
            t["hab"] = 0.0
            stats["demissoes"] += 1
        else:
            vit = t["v"] + t["e"] / 2
            t["rep"] = max(5, min(99, 50 + G["rep_inercia"] * (t["rep"] - 50) + G["rep_ganho"] * (vit - 8.5) + rng.gauss(0, G["rep_ruido"])))
        for j in t["elenco"]:
            lento = 3 if j["pos"] in ("QB", "K", "P") else 0             # QB, K e P envelhecem mais devagar
            i = j["i"] - lento
            if i <= 24: d = rng.randint(0, 4) + (1 if rng.random() < t["gestao"] * 0.25 else 0)
            elif i <= 28: d = rng.randint(-1, 2)
            elif i <= 31: d = rng.randint(-3, 1)
            else: d = rng.randint(-5, -1)
            j["f"] = max(30, min(99, j["f"] + d)); j["i"] += 1; j["anos"] -= 1
        fica, vencidos = [], []
        for j in t["elenco"]:
            lento = 3 if j["pos"] in ("QB", "K", "P") else 0
            if (j["i"] - lento >= 33 and rng.random() < 0.35) or j["i"] - lento >= 38:
                stats["aposentados"] += 1
            elif j["anos"] <= 0:
                vencidos.append(j)
            else:
                fica.append(j)
        t["elenco"] = fica
        # renovação: o time segura quem ainda seria titular, do melhor para o pior, enquanto couber no teto
        for j in sorted(vencidos, key=lambda j: -j["f"]):
            j["sal"] = mercado_sal(j); j["anos"] = rng.randint(2, 4)
            seria_tit = sum(x["pos"] == j["pos"] and x["f"] > j["f"] for x in t["elenco"]) < G["titulares"][j["pos"]]
            cabe = folha(t) + j["sal"] <= teto * G["renova_ate"]
            if seria_tit and cabe and rng.random() < G["renova_prob"]:
                t["elenco"].append(j); stats["renovados"] += 1
            else:
                livres.append(j)
    # draft: 7 rodadas, ordem inversa da campanha
    ordem = sorted(times, key=lambda t: (t["elim"], t["v"] + t["e"] / 2 + (t["pf"] - t["pc"]) / 1e4))   # fora dos playoffs primeiro, depois por fase de eliminação
    for rodada in range(7):
        for slot, t in enumerate(ordem):
            falta = max(POS, key=lambda p: (G["elenco"][p] - sum(j["pos"] == p for j in t["elenco"])) / G["elenco"][p])
            f = rng.gauss(G["draft_media1"] - G["draft_queda"] * rodada - G["draft_slot"] * slot / 31 + t["gestao"] * G["gestao_draft"], G["draft_dp"])
            t["elenco"].append(novo(falta, f, rng.randint(21, 23), 4, calouro=True))
            stats["draft"][rodada].append(f)
    # mercado livre: quem tem mais folga no teto escolhe primeiro, preenchendo a maior carência
    livres.sort(key=lambda j: -j["f"])
    for _ in range(20):
        mexeu = False
        for t in sorted(times, key=folha):
            if len(t["elenco"]) >= 53:
                continue
            folga = teto - folha(t) - G["sal_min"] * (53 - len(t["elenco"]) - 1)
            carencia = sorted(POS, key=lambda p: -(G["elenco"][p] - sum(j["pos"] == p for j in t["elenco"])))
            for p in carencia[:3]:
                cand = next((j for j in livres if j["pos"] == p and j["sal"] <= folga), None)
                if cand:
                    livres.remove(cand); t["elenco"].append(cand); stats["contratados"] += 1; mexeu = True
                    break
        if not mexeu:
            break
    stats["sem_time"] += len(livres)
    for t in times:
        for p in POS:                                                    # completa com não draftados
            while sum(j["pos"] == p for j in t["elenco"]) < G["titulares"][p] + (0 if p in ("K", "P") else 1):
                t["elenco"].append(novo(p, rng.gauss(G["nao_draftado"], 4), rng.randint(22, 25), 2))
        while len(t["elenco"]) < 53:
            p = max(POS, key=lambda p: G["elenco"][p] - sum(j["pos"] == p for j in t["elenco"]))
            t["elenco"].append(novo(p, rng.gauss(G["nao_draftado"], 4), rng.randint(22, 25), 2))
        while len(t["elenco"]) > 53:                                     # corta o pior custo-benefício fora dos titulares
            tit = {id(j) for p in POS for j in melhores(t, p, G["titulares"][p])}
            res = [j for j in t["elenco"] if id(j) not in tit]
            t["elenco"].remove(min(res, key=lambda j: j["f"] - 3 * j["sal"]))
        guarda = 0
        while folha(t) > teto and guarda < 60:                           # acima do teto: dispensa o maior salário e repõe barato
            guarda += 1
            j = max(t["elenco"], key=lambda j: j["sal"] / max(1, j["f"] - 55))
            t["elenco"].remove(j)
            t["elenco"].append(novo(j["pos"], rng.gauss(G["nao_draftado"], 4), rng.randint(22, 25), 2))
            stats["cortes_teto"] += 1


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    T = int(sys.argv[2]) if len(sys.argv) > 2 else 30
    times = criar(rng)
    teto = st.mean(folha(t) for t in times) * G["teto_folga"]
    print(f"Teto salarial: ${teto:.0f}M (folha média inicial × {G['teto_folga']})")
    hist, vit_ant, pares, melhor, pior, dps, forcas, usos = [], None, [], [], [], [], [], []
    stats = dict(demissoes=0, renovados=0, aposentados=0, contratados=0, sem_time=0, cortes_teto=0, draft={r: [] for r in range(7)})
    ganho_top5, campeoes, seeds_camp, emps = [], [], [], []
    for ano in range(T):
        n, emp = temporada(rng, times, ano)
        emps.append(emp)
        campeao, seed = playoffs(rng, times)
        campeoes.append(campeao["id"]); seeds_camp.append(seed)
        v = {t["id"]: t["v"] + t["e"] / 2 for t in times}
        if vit_ant:
            pares += [(vit_ant[i], v[i]) for i in v]
            piores = sorted(vit_ant, key=vit_ant.get)[:5]
            ganho_top5.append(st.mean(v[i] - vit_ant[i] for i in piores))
        vit_ant = v
        melhor.append(max(v.values())); pior.append(min(v.values())); dps.append(st.pstdev(v.values()))
        forcas.append(st.mean(forca_tit(t) for t in times)); usos.append(st.mean(folha(t) for t in times) / teto)
        if ano in (0, 4, 9, 19, T - 1):
            print(f"  T{ano + 1:>2}: {n} jogos, {emp} empates | Força dos titulares {forcas[-1]:.1f} (melhor time {max(forca_tit(t) for t in times):.1f}, pior {min(forca_tit(t) for t in times):.1f}) | "
                  f"folha média {usos[-1]:.0%} do teto | idade {st.mean(j['i'] for t in times for j in t['elenco']):.1f} | melhor campanha {melhor[-1]:.1f} v, pior {pior[-1]:.1f} v")
        entressafra(rng, times, teto, stats)
        assert all(folha(t) <= teto * 1.001 for t in times), "time acima do teto"
        assert all(len(t["elenco"]) == 53 for t in times)
    xs, ys = zip(*pares)
    mx, my = st.mean(xs), st.mean(ys)
    corr = sum((x - mx) * (y - my) for x, y in pares) / (sum((x - mx) ** 2 for x in xs) * sum((y - my) ** 2 for y in ys)) ** 0.5
    q = max(1, T // 6)
    print(f"\nMédias de {T} temporadas:")
    print(f"  melhor campanha {st.mean(melhor):.1f} vitórias | pior {st.mean(pior):.1f} | desvio-padrão das vitórias {st.mean(dps):.2f}")
    print(f"  correlação das vitórias de um ano para o outro: {corr:.2f}")
    print(f"  os 5 piores times ganham em média {st.mean(ganho_top5):+.1f} vitórias no ano seguinte")
    bis = sum(campeoes[i] == campeoes[i - 1] for i in range(1, T))
    maior = max(campeoes.count(i) for i in set(campeoes))
    print(f"  playoffs: {len(set(campeoes))} campeões diferentes em {T} temporadas, {bis} bicampeonatos seguidos, maior vencedor com {maior} títulos | "
          f"cabeça de chave 1 campeão em {seeds_camp.count(1) / T:.0%}, wild card (5 a 7) campeão em {sum(x >= 5 for x in seeds_camp) / T:.0%}")
    print(f"  empates por temporada: {st.mean(emps):.1f} em 272 jogos | lesões de titulares por time por jogo: {sum(t.get('lesoes', 0) for t in times) / (32 * 17 * T):.2f}")
    print(f"  Força dos titulares: {st.mean(forcas[:q]):.1f} no começo, {st.mean(forcas[-q:]):.1f} no fim")
    print(f"  folha média: {st.mean(usos):.0%} do teto | nenhum time acima do teto em nenhuma temporada")
    print("  Força média do calouro por rodada do draft: " + " ".join(f"{r + 1}ª {st.mean(stats['draft'][r]):.0f}" for r in range(7)))
    print(f"  por temporada: {stats['aposentados'] / T:.0f} aposentados, {stats['renovados'] / T:.0f} renovações, {stats['contratados'] / T:.0f} contratações no mercado livre, "
          f"{stats['cortes_teto'] / T:.0f} dispensas por teto, {stats['sem_time'] / T:.0f} jogadores livres sem time, {stats['demissoes'] / T:.1f} trocas de técnico")


def teste_humano(T, sementes, casos=((0.0, None), (0.03, None), (0.06, None))):
    """Um técnico humano fixo num time mediano da Liga Nacional: ele domina?
    Cada caso é (habilidade em campo, qualidade fixa no draft e no elenco ou None para a diretoria da IA)."""
    print(f"Técnico humano num time da Liga Nacional, {T} temporadas, {len(sementes)} carreiras por linha (não é demitido, para medir o teto)")
    for hab, gestao in casos:
        vit, tit, po, reps, melhor = [], [], [], [], []
        for s in sementes:
            rng = random.Random(s)
            times = criar(rng)
            teto = st.mean(folha(t) for t in times) * G["teto_folga"]
            eu = sorted(times, key=forca_tit)[16]
            eu.update(hab=hab, protegido=True, rep=50)
            if gestao is not None:
                eu["gestao"] = eu["gestao_fixa"] = gestao
            stats = dict(demissoes=0, renovados=0, aposentados=0, contratados=0, sem_time=0, cortes_teto=0, draft={r: [] for r in range(7)})
            v, t_, p = [], 0, 0
            for ano in range(T):
                temporada(rng, times, ano)
                camp, _ = playoffs(rng, times)
                v.append(eu["v"] + eu["e"] / 2); t_ += camp is eu; p += eu["elim"] > 0
                entressafra(rng, times, teto, stats)
            vit.append(st.mean(v)); tit.append(t_); po.append(p / T); reps.append(eu["rep"]); melhor.append(max(v))
        print(f"  habilidade +{hab:.1%}" + (f", draft e elenco {gestao:+.0f}" if gestao is not None else "") + f": {st.mean(vit):.1f} vitórias por temporada | playoffs em {st.mean(po):.0%} das temporadas | "
              f"{st.mean(tit):.1f} títulos em {T} temporadas (máximo {max(tit)}) | reputação final {st.mean(reps):.0f}")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "gestao":
        # quanto vale escolher bem no draft e montar bem o elenco: 0 = diretoria média, +1 = boa (um desvio acima), +2 = a melhor da liga
        teste_humano(int(sys.argv[2]) if len(sys.argv) > 2 else 30, list(range(301, 301 + (int(sys.argv[3]) if len(sys.argv) > 3 else 12))),
                     casos=((0.0, 0), (0.0, 1), (0.0, 2), (0.015, 1), (0.015, 2)))
    elif len(sys.argv) > 1 and sys.argv[1] == "humano":
        teste_humano(int(sys.argv[2]) if len(sys.argv) > 2 else 30, list(range(301, 301 + (int(sys.argv[3]) if len(sys.argv) > 3 else 6))))
    else:
        main()
