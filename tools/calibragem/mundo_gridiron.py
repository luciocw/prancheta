"""Simulação do mundo do futebol americano (docs/04): as seis ligas com elenco individual, importados,
peneira, orçamento, acesso e rebaixamento, reputação do técnico e a escada de carreira entre ligas.
A Liga Nacional roda com o modelo completo de economia_gridiron.py (teto, draft, playoffs, lesões).

Uso: python3 mundo_gridiron.py [semente] [temporadas]              → relatório das ligas (todos IA)
     python3 mundo_gridiron.py freio [temporadas] [sementes]        → compara freios de dinastia e o Brasil com 8 jogos
     python3 mundo_gridiron.py carreira [temporadas] [sementes]     → técnico humano da Grande Liga Brasileira D2 à Liga Nacional
"""
import os
import random
import statistics as st
import sys
from itertools import combinations

import economia_gridiron as eg
import nucleo

ELENCO = {"QB": 2, "RB": 3, "WR": 5, "TE": 2, "OL": 7, "DL": 7, "LB": 5, "DB": 7, "K": 1, "P": 1}     # 40
TIT = eg.G["titulares"]
PESO = eg.G["peso_sal"]
# opções de teste por variável de ambiente (doc 04, seção 8)
FAIXAS_BR = [tuple(int(x) for x in f.split("-")) for f in os.environ.get("FAIXAS_BR", "48-56,44-52,38-46").split(",")]
ACESSOS_D3 = int(os.environ.get("ACESSOS_D3", "2"))           # times que sobem da D3 para a D2 do Brasil
CONVITE_DEGRAUS = int(os.environ.get("CONVITE_DEGRAUS", "2"))  # de quantos degraus abaixo pode vir o técnico convidado
IMP_ACESSO = int(os.environ.get("IMP_ACESSO", "2"))             # importados extras para o recém-promovido no primeiro ano (adotado: 2)
REP_LEVA = float(os.environ.get("REP_LEVA", "0.3"))             # fração da reputação acima de 58 que o técnico leva ao subir de liga
REP_BASE = float(os.environ.get("REP_BASE", "45"))              # reputação de chegada na liga nova
MERITO = os.environ.get("MERITO", "1") == "1"                  # adotado: campeão de liga tem prioridade no convite de cima, qualquer que seja a reputação
ESCADA4 = os.environ.get("ESCADA") == "4"                      # teste: escada de quatro degraus (Brasil, Europa e México, Primavera, Liga Nacional)
HABS = tuple(float(x) for x in os.environ.get("HABS", "0,0.03,0.06").split(","))

M = dict(
    # nome, nível da escada (1ª e 2ª divisão), times (1ª, 2ª), faixas, conferências, limite de importados, teto salarial
    # por liga: nível na escada, times, faixa de Força e conferências de cada divisão; limite de importados; teto salarial
    ligas=[
        dict(nome="Primavera", nivel=[4 if ESCADA4 else 5], n=[8], faixas=[(68, 76)], confs=[1], imp=0, teto=True, formato="simples", extra=3),
        dict(nome="México", nivel=[3], n=[10], faixas=[(52, 62)], confs=[1], imp=6, teto=False, formato="simples", extra=0),
        dict(nome="Alemanha", nivel=[3 if ESCADA4 else 4, 2], n=[14, 16], faixas=[(58, 68), (46, 58)], confs=[2, 2], imp=6, teto=False, formato="alemanha", extra=0),
        dict(nome="Áustria", nivel=[3, 2], n=[8, 8], faixas=[(52, 62), (40, 52)], confs=[1, 1], imp=4, teto=False, formato="austria", extra=3),
        # Grande Liga Brasileira redesenhada: três divisões, 56 times; D1 e D2 com 2 conferências de 8 (10 jogos), D3 com 4 regionais de 6 (10 jogos)
        dict(nome="Brasil", nivel=[2, 1, 0], n=[16, 16, 24], faixas=FAIXAS_BR, confs=[2, 2, 4], imp=3, teto=False, formato="brasil", extra=3),
    ],
    lesao_titular=0.0375,
    protege_acesso=True,          # técnico não é demitido na temporada seguinte ao acesso
    bonus_acesso=float(os.environ.get("BONUS_ACESSO", "0.25")),   # prêmio de acesso, em fração da receita média da divisão de cima         # mesma chance por jogo da Liga Nacional
    imp_bonus=(5, 12),            # importado chega com Força entre o teto da faixa da divisão −1 e +6
    imp_salario=1.3,              # importado custa 30% a mais que um local de mesma Força
    folha_receita=0.62,           # a IA gasta até 62% da receita esperada em salários
    operacional=0.30,
    premio_campeao=0.15,          # fração da receita média da divisão
    prestigio_vel=0.20,           # quanto o prestígio anda por temporada rumo à campanha
    peneira=5, peneira_gap=10,
    reposicao_gap=5,              # local sem clube contratado para completar o elenco: nível do clube − 5
    folga_orcamento=1.15,         # a receita de referência cobre a folha padrão com 15% de folga (importados e variação)
    teto_suave=1.25,              # ligas sem teto: ninguém gasta mais que 1,25× a folha média da divisão (freio de dinastia)
    teto_primavera=1.08,          # teto da Primavera: 1,08× a folha média inicial
    dispensados=6, dispensados_gap=3,   # Primavera: jogadores dispensados da Liga Nacional que cada time recebe por temporada
    tecnico_efeito=0.06, rep_ganho=20.0, rep_inercia=0.75, rep_ruido=5.0,
    ruim=0.34,                    # aproveitamento abaixo disso por 2 temporadas demite
    troca_fim=0.20,               # técnico com reputação abaixo de 42 sai no fim da temporada com essa chance
    convite_rep=58,               # reputação mínima para ser chamado por uma liga de cima
    convite_prob=0.85,            # chance de a vaga ser preenchida por alguém de liga inferior (senão, estreante)
)


def salario(j):
    idade = 1.0 if j["i"] <= 29 else (0.8 if j["i"] <= 31 else 0.55)
    return max(0.01, PESO[j["pos"]] * 1.11 ** (j["f"] - 75) * idade * (M["imp_salario"] if j["imp"] else 1.0))


def novo(pos, f, idade, imp=False):
    return dict(pos=pos, f=max(20, min(99, round(f))), i=idade, imp=imp, anos=1)


def folha(t):
    return sum(salario(j) for j in t["elenco"])


def folha_par(prest):
    return sum(PESO[p] * (TIT[p] * 1.11 ** (prest - 75) + (n - TIT[p]) * 1.11 ** (prest - 9 - 75)) for p, n in ELENCO.items())


def receita_base(t):
    return folha_par(t["prest"]) * M["folga_orcamento"] / M["folha_receita"]


def forca_tit(t):
    js = [j for p in TIT for j in eg.melhores(t, p, TIT[p])]
    return sum(j["f"] for j in js) / len(js)


def gerar_importado(rng, liga, div, pos):
    teto = liga["faixas"][div][1]
    return novo(pos, rng.uniform(teto + M["imp_bonus"][0], teto + M["imp_bonus"][1]) - 6, rng.randint(23, 29), imp=True)


def contratar_importados(rng, t):
    """Dispensa os importados do ano anterior e traz os que mais melhoram o time, enquanto couber no orçamento."""
    liga, div = t["liga"], t["div"]
    t["elenco"] = [j for j in t["elenco"] if not j["imp"]]
    impacto = {"QB": 3.0, "OL": 1.0, "DL": 1.2, "WR": 1.0, "DB": 1.1, "LB": 0.8, "RB": 0.8, "TE": 0.4}
    extra = IMP_ACESSO if t.get("recem") else 0                       # reforço de acesso: importados extras no primeiro ano na divisão
    for _ in range((liga["imp"] if div == 0 else (max(1, liga["imp"] // 2) if div == 1 else 1)) + extra):
        melhor, quem = 0.0, None
        for pos, w in impacto.items():
            cand = gerar_importado(rng, liga, div, pos)
            tit = eg.melhores(t, pos, TIT[pos])
            pior = min((j["f"] for j in tit), default=20) if len(tit) >= TIT[pos] else 20
            ganho = (cand["f"] - pior) * w / TIT[pos]
            if ganho > melhor and folha(t) + salario(cand) <= t["orcamento"]:
                melhor, quem = ganho, cand
        if quem is None:
            break
        t["elenco"].append(quem)


def criar_time(rng, liga, div, idx, alvo):
    elenco = []
    for p, n in ELENCO.items():
        for k in range(n):
            elenco.append(novo(p, rng.gauss(alvo - (0 if k < TIT[p] else 9), 4), rng.randint(21, 32)))
    t = dict(nome=f"{liga['nome']}{div + 1}-{idx}", liga=liga, div=div, conf=idx % liga["confs"][div], prest=alvo, elenco=elenco,
             rep=max(10, min(95, rng.gauss(50, 15))), hab=0.0, ruins=0, saldo=0.0, humano=False, ap=0.5, titulos=0)
    t["orcamento"] = receita_base(t) * M["folha_receita"]
    contratar_importados(rng, t)
    return t


def criar(rng):
    ligas = []
    for cfg in M["ligas"]:
        l = dict(cfg)
        l["divs"] = []
        for div in range(len(l["n"])):
            n = l["n"][div]
            fmin, fmax = l["faixas"][div]
            l["divs"].append([criar_time(rng, l, div, i, fmax - (fmax - fmin) * i / (n - 1)) for i in range(n)])
        l["teto_valor"] = st.mean(folha(t) for t in l["divs"][0]) * M["teto_primavera"] if l["teto"] else None
        ligas.append(l)
    return ligas


# ---------------------------------------------------------------- temporada

def jogar(rng, uni, a, b, tab, neutro=False):
    """uni não é mais usado: as unidades são recalculadas a cada jogo por causa das lesões."""
    pts, _ = nucleo.partida_grid(rng, eg.unidades(a), eg.unidades(b), mando=not neutro, ot=2)
    for t in (a, b):
        for j in t["elenco"]:
            if j.get("fora", 0) > 0:
                j["fora"] -= 1
        for pos, n in TIT.items():
            for j in eg.melhores(t, pos, n, so_disponiveis=True):
                if rng.random() < M["lesao_titular"]:
                    x = rng.random()
                    j["fora"] = rng.randint(1, 2) if x < 0.70 else (rng.randint(3, 6) if x < 0.90 else 17)
                    t["lesoes"] = t.get("lesoes", 0) + 1
    v = a if pts[0] > pts[1] else b
    if tab is not None:
        tab[id(v)][0] += 1
        tab[id(a)][1] += pts[0] - pts[1]; tab[id(b)][1] += pts[1] - pts[0]
        tab[id(a)][2] += 1; tab[id(b)][2] += 1
    return v


def turno(rng, uni, grupo, tab, ida_volta):
    for a, b in combinations(grupo, 2):
        for casa, fora in ([(a, b), (b, a)] if ida_volta else [((a, b) if rng.random() < 0.5 else (b, a))]):
            jogar(rng, uni, casa, fora, tab)


def extras(rng, uni, times, tab, rodadas):
    for _ in range(rodadas):
        ts = times[:]
        rng.shuffle(ts)
        for k in range(0, len(ts) - 1, 2):
            jogar(rng, uni, ts[k], ts[k + 1], tab)


def ordem(grupo, tab):
    return sorted(grupo, key=lambda t: (-tab[id(t)][0] / max(1, tab[id(t)][2]), -tab[id(t)][1]))


def final4(rng, uni, cl):
    a = jogar(rng, uni, cl[0], cl[3], None)
    b = jogar(rng, uni, cl[1], cl[2], None)
    return jogar(rng, uni, a, b, None, neutro=True)


def temporada_liga(rng, l):
    divs = l["divs"]
    todos = [t for d in divs for t in d]
    for t in todos:
        for j in t["elenco"]:
            j["fora"] = 0
    tab = {id(t): [0, 0, 0] for t in todos}
    f = l["formato"]
    grupos = [[[t for t in d if t["conf"] == c] for c in range(l["confs"][i])] for i, d in enumerate(divs)]
    for i, d in enumerate(divs):                                        # fase regular
        if f == "alemanha" or (f == "brasil" and i == 2):
            ida_volta = True
        else:
            ida_volta = False
        for g in grupos[i]:
            turno(rng, None, g, tab, ida_volta)
        if l["extra"] and (i == 0 or (f == "brasil" and i == 1)):
            extras(rng, None, d, tab, l["extra"])
    cls = [[ordem(g, tab) for g in gs] for gs in grupos]
    # campeão da primeira divisão
    c1 = cls[0]
    if f in ("simples", "austria"):
        camp = final4(rng, None, c1[0])
    elif f == "alemanha":                                               # quartas cruzadas
        n, s_ = c1
        q = [jogar(rng, None, n[0], s_[3], None), jogar(rng, None, s_[1], n[2], None), jogar(rng, None, s_[0], n[3], None), jogar(rng, None, n[1], s_[2], None)]
        camp = jogar(rng, None, jogar(rng, None, q[0], q[1], None), jogar(rng, None, q[2], q[3], None), None, neutro=True)
    else:                                                               # Brasil: 4 melhores de cada conferência, final de conferência, Bowl Cruzeiro do Sul
        finalistas = [jogar(rng, None, jogar(rng, None, cl[0], cl[3], None), jogar(rng, None, cl[1], cl[2], None), None) for cl in c1]
        camp = jogar(rng, None, finalistas[0], finalistas[1], None, neutro=True)
    # acesso e rebaixamento entre divisões vizinhas
    trocas = []
    for i in range(len(divs) - 1):
        cima, baixo = cls[i], cls[i + 1]
        if f == "austria":
            caem, sobem = [cima[0][-1]], [jogar(rng, None, baixo[0][0], baixo[0][1], None)]
        elif f == "brasil" and i == 1:                                  # D3: os 4 campeões regionais jogam por 2 vagas
            ch = [cl[0] for cl in baixo]
            ch.sort(key=lambda t: -tab[id(t)][0] / tab[id(t)][2])
            sobem = [jogar(rng, None, ch[0], ch[3], None), jogar(rng, None, ch[1], ch[2], None)]
            caem = [cl[-1] for cl in cima]
            if ACESSOS_D3 == 3:                                         # terceira vaga: os dois campeões que perderam jogam por ela
                perd = [t for t in ch if t not in sobem]
                sobem.append(jogar(rng, None, perd[0], perd[1], None))
                penult = sorted((cl[-2] for cl in cima), key=lambda t: tab[id(t)][0] / tab[id(t)][2])
                caem.append(penult[0])
        elif f == "brasil":                                             # D2: final de cada conferência vale o acesso
            sobem = [jogar(rng, None, cl[0], cl[1], None) for cl in baixo]
            caem = [cl[-1] for cl in cima]
        else:
            caem, sobem = [cl[-1] for cl in cima], [cl[0] for cl in baixo]
        trocas.append((i, caem, sobem))
    for t in todos:
        t["ap"] = tab[id(t)][0] / max(1, tab[id(t)][2])
    camp["titulos"] += 1
    camp["camp_flag"] = True
    d1 = divs[0]
    melhor = max(d1, key=lambda t: (t["ap"], tab[id(t)][1]))
    return dict(campeao=camp, melhor=melhor, trocas=trocas, jogos=tab[id(d1[0])][2],
                melhor_ap=max(t["ap"] for t in d1), pior_ap=min(t["ap"] for t in d1))


def entressafra_liga(rng, l, res, stats):
    for div, times in enumerate(l["divs"]):
        fmin, fmax = l["faixas"][div]
        rec_media = st.mean(receita_base(t) for t in times)
        cl = sorted(times, key=lambda t: -t["ap"])
        for i, t in enumerate(cl):
            # finanças da temporada que acabou
            receita = receita_base(t) * (0.9 + 0.2 * t["ap"]) + (rec_media * M["premio_campeao"] if t is res["campeao"] else 0)
            if l["teto"]:
                receita = rec_media
            t["saldo"] += receita - folha(t) - M["operacional"] * receita_base(t)
            t["receita"] = receita
            stats["folha_rec"].append(folha(t) / receita)
            # prestígio e técnico
            alvo = fmax - (fmax - fmin) * i / max(1, len(cl) - 1)
            t["prest"] = max(fmin - 6, min(fmax + 3, (1 - M["prestigio_vel"]) * t["prest"] + M["prestigio_vel"] * alvo))
            t["ruins"] = t["ruins"] + 1 if t["ap"] < M["ruim"] else 0
            t["vaga"] = False
            if t.pop("recem", False) and M["protege_acesso"]:      # ano seguinte ao acesso: a diretoria não demite
                t["ruins"] = 0
            elif t["ruins"] >= 2 or rng.random() < 0.04 or (t["rep"] < 42 and rng.random() < M["troca_fim"]):
                t["vaga"], t["ruins"] = True, 0
                stats["demissoes"] += 1
            else:
                t["rep"] = max(5, min(99, 50 + M["rep_inercia"] * (t["rep"] - 50) + M["rep_ganho"] * (t["ap"] - 0.5) + rng.gauss(0, M["rep_ruido"])))
    # acesso e rebaixamento
    for i, caem, sobem in res["trocas"]:
        for cai, sobe in zip(caem, sobem):
            if cai not in l["divs"][i] or sobe not in l["divs"][i + 1]:
                continue
            l["divs"][i].remove(cai); l["divs"][i + 1].remove(sobe)
            cai["conf"], sobe["conf"] = sobe["conf"], cai["conf"]
            cai["div"], sobe["div"] = i + 1, i
            sobe["prest"] = max(sobe["prest"], l["faixas"][i][0] + 1)
            sobe["recem"] = True
            sobe["saldo"] += M["bonus_acesso"] * st.mean(receita_base(t) for t in l["divs"][i])
            l["divs"][i].append(sobe); l["divs"][i + 1].append(cai)
    # elencos
    for div, times in enumerate(l["divs"]):
        fmin, fmax = l["faixas"][div]
        for t in times:
            for j in t["elenco"]:
                lento = 3 if j["pos"] in ("QB", "K", "P") else 0
                i = j["i"] - lento
                if i <= 24: d = rng.randint(0, 4)
                elif i <= 28: d = rng.randint(-1, 2)
                elif i <= 31: d = rng.randint(-3, 1)
                else: d = rng.randint(-5, -1)
                j["f"] = max(20, min(99, j["f"] + d)); j["i"] += 1
            t["elenco"] = [j for j in t["elenco"] if not ((j["i"] - (3 if j["pos"] in ("QB", "K", "P") else 0) >= 33 and rng.random() < 0.35) or j["i"] >= 41)]
            if l["teto"]:
                t["orcamento"] = l["teto_valor"]
            else:
                t["orcamento"] = receita_base(t) * M["folha_receita"] + max(0.0, t["saldo"]) * 0.5
                if M["teto_suave"]:                                      # freio de dinastia
                    t["orcamento"] = min(t["orcamento"], M["teto_suave"] * st.mean(receita_base(x) * M["folha_receita"] for x in times))
            nivel = forca_tit(t) if t["elenco"] else t["prest"]
            for _ in range(M["peneira"] if not l["teto"] else 0):        # peneira: calouros locais
                falta = max(ELENCO, key=lambda p: (ELENCO[p] - sum(j["pos"] == p for j in t["elenco"])) / ELENCO[p])
                t["elenco"].append(novo(falta, rng.gauss(max(nivel, t["prest"]) - M["peneira_gap"], 4), rng.randint(20, 23)))
            for _ in range(M["dispensados"] if l["teto"] else 0):        # Primavera: recebe quem a Liga Nacional dispensou
                falta = max(ELENCO, key=lambda p: (ELENCO[p] - sum(j["pos"] == p for j in t["elenco"])) / ELENCO[p])
                t["elenco"].append(novo(falta, rng.gauss((fmin + fmax) / 2 - M["dispensados_gap"], 4), rng.randint(23, 27)))
            for p, n in ELENCO.items():                                  # completa com locais sem clube, no nível que o orçamento permite
                while sum(j["pos"] == p for j in t["elenco"]) < n:
                    t["elenco"].append(novo(p, rng.gauss(t["prest"] - M["reposicao_gap"], 4), rng.randint(22, 28)))
                extra = sum(j["pos"] == p for j in t["elenco"]) - n
                if extra > 0:
                    piores = sorted((j for j in t["elenco"] if j["pos"] == p), key=lambda j: j["f"] - max(0, j["i"] - 28))[:extra]
                    t["elenco"] = [j for j in t["elenco"] if j not in piores]
            guarda = 0
            while folha(t) > t["orcamento"] and guarda < 80:             # acima do orçamento: troca o mais caro por um barato
                guarda += 1
                j = max(t["elenco"], key=salario)
                t["elenco"].remove(j)
                t["elenco"].append(novo(j["pos"], rng.gauss(min(j["f"] - 6, t["prest"] - 10), 3), rng.randint(22, 26)))
            if l["imp"]:
                contratar_importados(rng, t)
                for p, n in ELENCO.items():                              # importado ocupa vaga de um local
                    extra = sum(j["pos"] == p for j in t["elenco"]) - n
                    if extra > 0:
                        piores = sorted((j for j in t["elenco"] if j["pos"] == p and not j["imp"]), key=lambda j: j["f"])[:extra]
                        t["elenco"] = [j for j in t["elenco"] if j not in piores]


# ---------------------------------------------------------------- escada de carreira

def nivel_de(t):
    return (5 if ESCADA4 else 6) if t.get("nacional") else t["liga"]["nivel"][t["div"]]


def escada(rng, ligas, nacional, humano, stats):
    """Preenche as vagas de cima para baixo, promovendo técnicos de ligas inferiores."""
    todos = [t for l in ligas for d in l["divs"] for t in d] + nacional
    vagas = sorted((t for t in todos if t.get("vaga")), key=lambda t: -nivel_de(t))
    fila = vagas[:]
    guarda = 0
    while fila and guarda < 500:
        guarda += 1
        fila.sort(key=nivel_de)
        t = fila.pop()
        t["vaga"] = False
        nv = nivel_de(t)
        cands = [c for c in todos if c is not t and not c.get("vaga") and nv - CONVITE_DEGRAUS <= nivel_de(c) < nv and (c["rep"] >= M["convite_rep"] or (MERITO and c.get("camp_flag")))
                 and (not c["humano"] or humano["modo"] == "carreirista")]
        if humano and humano["time"] is None and nv <= humano["nivel_max"]:
            # humano sem clube aceita a primeira vaga no seu nível ou abaixo
            t.update(rep=45, hab=humano["hab"], humano=True, ruins=0); humano["time"] = t; humano["clubes"] += 1
            continue
        if cands and rng.random() < M["convite_prob"]:
            c = max(cands, key=lambda c: c["rep"] + (30 if MERITO and c.get("camp_flag") else 0))
            t.update(rep=REP_BASE + (c["rep"] - M["convite_rep"]) * REP_LEVA, hab=c["hab"], humano=c["humano"], ruins=0)
            if c["humano"]:
                humano["time"] = t; humano["clubes"] += 1; humano["nivel_max"] = max(humano["nivel_max"], nv)
            c.update(hab=0.0, humano=False, vaga=True, rep=50)
            fila.append(c)
            stats["convites"] += 1
        else:
            t.update(rep=max(10, min(95, rng.gauss(45, 12))), hab=0.0, humano=False, ruins=0)
    if humano and humano["time"] is None:                                # sem vaga: assume o pior time do nível mais baixo já alcançado
        alvo = [t for t in todos if nivel_de(t) == max(0, humano["nivel_max"] - 1) and not t["humano"]]
        t = min(alvo or todos, key=lambda t: t["ap"] if "ap" in t else 0.5)
        t.update(rep=45, hab=humano["hab"], humano=True, ruins=0); humano["time"] = t; humano["clubes"] += 1


def mundo(rng, T, humano=None, por_temporada=None):
    ligas = criar(rng)
    nacional = eg.criar(rng)
    for t in nacional:
        t.update(nacional=True, humano=False, hab=0.0, ap=0.5, titulos=0)
    teto = st.mean(eg.folha(t) for t in nacional) * eg.G["teto_folga"]
    stats = dict(demissoes=0, convites=0, folha_rec=[], renovados=0, aposentados=0, contratados=0, sem_time=0, cortes_teto=0, draft={r: [] for r in range(7)})
    if humano is not None:
        br2 = next(l for l in ligas if l["nome"] == "Brasil")["divs"][-1]
        t0 = sorted(br2, key=forca_tit)[len(br2) // 2]
        t0.update(humano=True, hab=humano["hab"], rep=50)
        humano.update(time=t0, clubes=1, nivel_max=0, demissoes=0)
    hist = {l["nome"]: [] for l in ligas}
    for ano in range(T):
        resultados = {}
        for l in ligas:
            resultados[l["nome"]] = temporada_liga(rng, l)
        eg.temporada(rng, nacional, ano)
        camp_nac, _ = eg.playoffs(rng, nacional)
        camp_nac["titulos"] += 1
        for t in nacional:
            t["ap"] = (t["v"] + t["e"] / 2) / 17
        if por_temporada:
            por_temporada(ano, ligas, nacional, resultados, camp_nac)
        era_humano = humano["time"] if humano else None
        for l in ligas:
            r = resultados[l["nome"]]
            hist[l["nome"]].append(dict(camp=r["campeao"]["nome"], lider=r["campeao"] is r["melhor"], melhor=r["melhor_ap"], pior=r["pior_ap"],
                                        jogos=r["jogos"], sobem=[t["nome"] for _, _, ss in r["trocas"] for t in ss], caem=[t["nome"] for _, cc, _ in r["trocas"] for t in cc],
                                        forca=st.mean(forca_tit(t) for t in l["divs"][0]),
                                        forca2=[st.mean(forca_tit(t) for t in d) for d in l["divs"][1:]] or None,
                                        imp=st.mean(sum(j["imp"] for p in TIT for j in eg.melhores(t, p, TIT[p])) for t in l["divs"][0])))
            entressafra_liga(rng, l, r, stats)
        eg.entressafra(rng, nacional, teto, stats)
        if humano and era_humano is not None and (era_humano.get("vaga") or not era_humano["humano"]):
            era_humano["humano"] = False; era_humano["hab"] = 0.0
            humano["time"] = None; humano["demissoes"] += 1
        escada(rng, ligas, nacional, humano, stats)
        for l in ligas:
            for d in l["divs"]:
                for t in d:
                    t.pop("camp_flag", None)
    return ligas, nacional, hist, stats


def resumo_liga(nome, h, T):
    camp = [x["camp"] for x in h]
    maior = max(camp.count(c) for c in set(camp))
    volta = [any(n in h[i + 1]["caem"] for n in h[i]["sobem"]) for i in range(len(h) - 1) if h[i]["sobem"]]
    txt = (f"  {nome:<10} {h[0]['jogos']:>2} jogos | {len(set(camp)):>2} campeões diferentes, maior vencedor com {maior} títulos | melhor campanha é campeã em {sum(x['lider'] for x in h) / T:.0%} | "
           f"aproveitamento do melhor {st.mean(x['melhor'] for x in h):.0%}, do pior {st.mean(x['pior'] for x in h):.0%} | "
           f"Força {h[0]['forca']:.0f}→{h[-1]['forca']:.0f}" + ("".join(f" ({k + 2}ª divisão {a:.0f}→{b:.0f})" for k, (a, b) in enumerate(zip(h[0]["forca2"], h[-1]["forca2"]))) if h[0]["forca2"] else "")
           + f" | importados entre os 24 titulares: {st.mean(x['imp'] for x in h):.1f}")
    if volta:
        txt += f" | recém-promovido cai de volta em {sum(volta) / len(volta):.0%}"
    return txt


def relatorio(semente, T):
    rng = random.Random(semente)
    ligas, nacional, hist, stats = mundo(rng, T)
    print(f"Mundo do futebol americano: 5 ligas com elenco individual + Liga Nacional, {T} temporadas\n")
    for l in ligas:
        print(resumo_liga(l["nome"], hist[l["nome"]], T))
    n = sum(len(d) for l in ligas for d in l["divs"])
    negativos = sum(t["saldo"] < 0 for l in ligas for d in l["divs"] for t in d)
    print(f"\nFinanças (5 ligas): folha média {st.mean(stats['folha_rec']):.0%} da receita | times com saldo acumulado negativo no fim: {negativos} de {n}")
    les = sum(t.get("lesoes", 0) for l in ligas for d in l["divs"] for t in d)
    jogos_tot = sum(h["jogos"] for l in ligas for h in hist[l["nome"]]) and sum(len(l["divs"][0]) * hist[l["nome"]][0]["jogos"] * T for l in ligas)
    print(f"Lesões de titulares por time por jogo (primeiras divisões, aproximado): {les / max(1, sum(len(d) for l in ligas for d in l['divs']) * 10 * T):.2f}")
    print(f"Técnicos: {stats['demissoes'] / T / n:.0%} dos times das 5 ligas trocam de técnico por temporada | {stats['convites'] / T:.1f} técnicos sobem de liga por temporada")


def freio(T, sementes):
    print(f"Freios de dinastia: títulos do maior vencedor em {T} temporadas (média de {len(sementes)} sementes) e campeões diferentes\n")
    variantes = [("sem freio", dict(teto_suave=0)), ("teto suave 1,25× (padrão)", {}), ("teto suave 1,10×", dict(teto_suave=1.10)),
                 ("prestígio mais lento (10%/ano), sem teto", dict(prestigio_vel=0.10, teto_suave=0)), ("um importado a menos, sem teto", dict(imp_menos=1, teto_suave=0))]
    base = dict(M)
    cfg0 = [dict(l) for l in M["ligas"]]
    for rot, mud in variantes:
        M.update(base); M["ligas"] = [dict(l) for l in cfg0]
        for k, v in mud.items():
            if k in M:
                M[k] = v
        for l in M["ligas"]:
            if "imp_menos" in mud and l["imp"]:
                l["imp"] -= mud["imp_menos"]
        acc = {}
        for s in sementes:
            _, _, hist, _ = mundo(random.Random(s), T)
            for nome, h in hist.items():
                camp = [x["camp"] for x in h]
                acc.setdefault(nome, []).append((max(camp.count(c) for c in set(camp)), len(set(camp))))
        print(f"  {rot:<32} " + " | ".join(f"{nome} {st.mean(x[0] for x in v):.1f} ({st.mean(x[1] for x in v):.0f})" for nome, v in acc.items()))
    M.update(base); M["ligas"] = [dict(l) for l in cfg0]


def carreiras(T, sementes):
    print(f"Carreira de um técnico humano começando num time do meio da Grande Liga Brasileira D3, {T} temporadas, {len(sementes)} carreiras por linha")
    print("Degraus: 0 Brasil D3 · 1 Brasil D2 · 2 Brasil D1, Áustria 2, Alemanha 2 · 3 México, Áustria · 4 Alemanha · 5 Primavera · 6 Liga Nacional\n")
    for modo in ([os.environ["MODO"]] if os.environ.get("MODO") else ("fiel", "carreirista")):
        print(f"  Modo {modo}:")
        for hab in HABS:
            chegada = {k: [] for k in (1, 2, 3, 4, 5, 6)}
            tit_br, tit_nac, clubes, dems, nivel_fim = [], [], [], [], []
            for s in sementes:
                humano = dict(hab=hab, modo=modo)
                prim = {}
                titulos = dict(br=None, nac=None)

                def olhar(ano, ligas, nacional, resultados, camp_nac):
                    t = humano["time"]
                    if t is None:
                        return
                    nv = 6 if t.get("nacional") else nivel_de(t)
                    for k in chegada:
                        if nv >= k and k not in prim:
                            prim[k] = ano + 1
                    if t is resultados["Brasil"]["campeao"] and titulos["br"] is None:
                        titulos["br"] = ano + 1
                    if t is camp_nac and titulos["nac"] is None:
                        titulos["nac"] = ano + 1

                mundo(random.Random(s), T, humano=humano, por_temporada=olhar)
                for k in chegada:
                    chegada[k].append(prim.get(k))
                tit_br.append(titulos["br"]); tit_nac.append(titulos["nac"]); clubes.append(humano["clubes"]); dems.append(humano["demissoes"])
                nivel_fim.append(nivel_de(humano["time"]) if humano["time"] else 0)
            med = lambda xs: (f"T{st.median([x for x in xs if x]):.0f}" if any(xs) else "—")
            ok = lambda xs: f"{sum(1 for x in xs if x)}/{len(sementes)}"
            print(f"    habilidade +{hab:.0%}: Brasil D2 {ok(chegada[1])} ({med(chegada[1])}) | Brasil D1 ou equivalente {ok(chegada[2])} ({med(chegada[2])}) | degrau 3 {ok(chegada[3])} ({med(chegada[3])}) | degrau 4 {ok(chegada[4])} ({med(chegada[4])}) | "
                  f"degrau 5 {ok(chegada[5])} ({med(chegada[5])}) | Liga Nacional {ok(chegada[6])} ({med(chegada[6])})")
            print(f"                     campeão brasileiro {ok(tit_br)} ({med(tit_br)}) | campeão da Liga Nacional {ok(tit_nac)} ({med(tit_nac)}) | "
                  f"degrau final médio {st.mean(nivel_fim):.1f} | clubes {st.mean(clubes):.1f} | demissões {st.mean(dems):.1f}")
        print()


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "freio":
        freio(int(a[1]) if len(a) > 1 else 30, list(range(401, 401 + (int(a[2]) if len(a) > 2 else 4))))
    elif a and a[0] == "carreira":
        carreiras(int(a[1]) if len(a) > 1 else 25, list(range(501, 501 + (int(a[2]) if len(a) > 2 else 10))))
    else:
        relatorio(int(a[0]) if a else 1998, int(a[1]) if len(a) > 1 else 30)
