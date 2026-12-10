"""Simulação do mundo do futebol (docs/02 e 03): dez países, copas nacionais e continentais,
mercado global, e a carreira dos técnicos com reputação, confiança da diretoria, demissão e convites.
O rendimento do time depende da reputação do técnico (alavanca B).

Uso: python3 mundo_futebol.py [semente] [temporadas]              → relatório do mundo (todos IA)
     python3 mundo_futebol.py carreira [temporadas] [sementes]    → carreiras de um técnico humano
"""
import random
import statistics as st
import sys

import economia_futebol as eco
import futebol as motor
import nucleo

E = eco.E
salario, valor, novo_jogador, titulares, efetiva, forca_xi, folha, folha_ref, capacidade = (
    eco.salario, eco.valor, eco.novo_jogador, eco.titulares, eco.efetiva, eco.forca_xi, eco.folha, eco.folha_ref, eco.capacidade)
XI, PLANO = eco.XI, eco.PLANO

W = dict(
    # pais, nível, times, faixa de Força, base de valores (0 = Série A … 3 = Série D), fator de riqueza
    ligas=[
        ("BR", 1, 16, (68, 86), 0, 1.00), ("BR", 2, 16, (58, 68), 1, 1.00), ("BR", 3, 16, (50, 59), 2, 1.00), ("BR", 4, 16, (42, 51), 3, 1.00),
        ("EN", 1, 16, (68, 86), 0, 1.00), ("EN", 2, 16, (56, 68), 1, 0.60),
        ("ES", 1, 16, (68, 86), 0, 1.00), ("ES", 2, 16, (56, 68), 1, 0.60),
        ("IT", 1, 16, (68, 86), 0, 1.00), ("IT", 2, 16, (56, 68), 1, 0.60),
        ("DE", 1, 16, (68, 86), 0, 1.00), ("DE", 2, 16, (56, 68), 1, 0.60),
        ("PT", 1, 16, (60, 82), 0, 0.60), ("PT", 2, 16, (50, 60), 2, 0.70),
        ("AR", 1, 16, (62, 82), 0, 0.60), ("AR", 2, 16, (52, 62), 2, 0.80),
        ("UY", 1, 12, (54, 72), 1, 1.00), ("CL", 1, 12, (54, 72), 1, 1.00), ("CO", 1, 12, (54, 72), 1, 1.00),
    ],
    vagas_americas={"BR": 5, "AR": 4, "UY": 2, "CL": 2, "CO": 2},
    vagas_europa={"EN": 4, "ES": 4, "IT": 3, "DE": 3, "PT": 2},
    cont_semanas=dict(grupos=[5, 7, 10, 12, 15, 17], quartas=[19, 22], semis=[24, 27], final=32),
    cont_premios=dict(grupo=1_500_000, quartas=1_500_000, semis=2_500_000, final=4_000_000, campeao=10_500_000),
    inter_premio=5_000_000, inter_semana=33,
    vagas_americas2={"BR": 4, "AR": 4, "UY": 3, "CL": 3, "CO": 2},      # Copa Sul-Americana de Clubes (segundo escalão)
    vagas_europa2={"EN": 3, "ES": 3, "IT": 3, "DE": 3, "PT": 4},        # Taça Europa
    seg_semanas=dict(oitavas=[6, 9], quartas=[11, 13], semis=[16, 18], final=29),
    seg_premios=dict(oitavas=500_000, quartas=500_000, semis=1_000_000, final=1_500_000, campeao=2_500_000),
    supercopa_premio=1_000_000, rep_segundo=4,
    # carreira
    tecnico_efeito=0.06,          # ±6% a cada 15 pontos de reputação acima ou abaixo do que o clube pede (limite ±12%)
    conf_inicial=50, conf_ganho=3.0, conf_demite=15, conf_rodadas=3, conf_carencia=8,
    rep_desempenho=25, rep_acesso=5, rep_titulo=6, rep_copa=4, rep_continental=8, rep_queda=-6, rep_demissao=-5,
    rep_ancora=0.10,              # a cada temporada, 10% de volta em direção ao nível do clube
    troca_fim=0.15,               # chance de o clube trocar no fim da temporada um técnico abaixo do nível
)


import os
HABS = tuple(float(x) for x in os.environ.get("HABS", "0,0.03,0.06").split(","))   # níveis de habilidade testados nas carreiras
POLITICA_HUMANO = None      # None: o humano negocia como a IA (gestão prudente); "formador": estratégia agressiva de jovens


def rep_alvo(c):
    return max(5.0, min(97.0, (c["prest"] - 40) * 2.0 + 5))


def mult_tecnico(c):
    return 1 + W["tecnico_efeito"] * max(-2.0, min(2.0, (c["tec"]["rep"] - rep_alvo(c)) / 15)) + c["tec"].get("hab", 0.0)


def receita_sem(c):
    l = c["liga"]
    jogo = c["cap"] * 0.6 * l["ingresso"] + l["tv"]
    return E["patrocinio"] * folha_ref(c["prest"]) + jogo * (l["n"] - 1) / E["semanas"]


def criar(rng):
    ligas, clubes, tecnicos = [], [], []
    for pais, nivel, n, faixa, base, riq in W["ligas"]:
        l = dict(pais=pais, nivel=nivel, n=n, faixa=faixa, tv=E["tv_jogo"][base] * riq, premio=E["premio_campeao"][base] * riq,
                 ingresso=E["ingresso"][base] * riq ** 0.5, nome=f"{pais}{nivel}", clubes=[])
        ligas.append(l)
        for pos in range(n):
            alvo = motor.forca_media(pos, n, *faixa)
            elenco = []
            for p, k in PLANO.items():
                for i in range(k):
                    idade = rng.randint(18, 34)
                    elenco.append(novo_jogador(p, rng.gauss(alvo - (0 if i < XI[p] else 7), 3.5) - max(0, 22 - idade) * 1.5, idade))
            c = dict(id=len(clubes), liga=l, prest=alvo, elenco=elenco, cap=capacidade(alvo), estrutura=0.0, politica=None, pos=pos,
                     conf=W["conf_inicial"], baixa=0, cont=None)
            c["saldo"] = receita_sem(c) * 4
            c["tec"] = dict(id=len(tecnicos), rep=max(1.0, min(99.0, rng.gauss(rep_alvo(c), 8))), clube=c, humano=False, modo=None,
                            demissoes=0, clubes=1, titulos=[])
            tecnicos.append(c["tec"])
            clubes.append(c); l["clubes"].append(c)
    return ligas, clubes, tecnicos


# ---------------------------------------------------------------- mercado global

def limite_humano(c):
    return 0.95 * (receita_sem(c) * (1 - E["operacional"]) - c["cap"] * E["manutencao"]) + max(0.0, c["saldo"]) * 0.8 / E["semanas"]


def politica_formador(rng, c, oferta):
    limite = limite_humano(c)
    for j in list(c["elenco"]):
        if j["i"] >= 29 and len(c["elenco"]) > E["elenco_min"]:
            oferta.append((j, c))
    for _ in range(8):
        verba = c["saldo"] - folha(c) * 2
        xi = titulares(c)
        pos = min(XI, key=lambda p: sum(j["f"] for j in xi[p]) / max(1, len(xi[p])))
        pior = min((j["f"] for j in xi[pos]), default=0)
        cands = [(j, d) for j, d in oferta if d is not c and j["pos"] == pos and j["i"] <= 22 and j["f"] > pior - 3
                 and valor(j) * 1.3 <= verba and folha(c) + salario(j["f"]) <= limite]
        if not cands or len(c["elenco"]) >= 30:
            break
        j, dono = max(cands, key=lambda x: x[0]["f"])
        preco = valor(j) * rng.uniform(0.9, 1.3)
        c["saldo"] -= preco; c["elenco"].append(j)
        if dono is not None:
            dono["saldo"] += preco; dono["elenco"].remove(j)
        oferta[:] = [(x, d) for x, d in oferta if x is not j]


def mercado(rng, clubes, ligas, stats):
    oferta = []
    ia = [c for c in clubes if not c["politica"]]
    for c in ia:
        limite = (0.72 if c.get("gastador") else E["teto_folha"]) * receita_sem(c)
        for _ in range(12):
            if folha(c) <= limite:
                break
            tit = {id(j) for l in titulares(c).values() for j in l}
            reservas = [j for j in c["elenco"] if id(j) not in tit]
            cheio = len(c["elenco"]) > E["elenco_min"]
            j = max(reservas if (reservas and cheio) else c["elenco"], key=lambda j: salario(j["f"]))
            c["saldo"] += valor(j) * E["venda_exterior"]; c["elenco"].remove(j)
            if not cheio:
                c["elenco"].append(novo_jogador(j["pos"], rng.gauss(sum(c["liga"]["faixa"]) / 2 - 8, 3), rng.randint(22, 29)))
    for c in ia:
        excesso = len(c["elenco"]) - 24
        if excesso > 0:
            oferta += [(j, c) for j in sorted(c["elenco"], key=valor)[:excesso]]
        if c["saldo"] < 0:
            falta = -c["saldo"]
            for j in sorted(c["elenco"], key=valor, reverse=True):
                if falta <= 0 or len(c["elenco"]) <= E["elenco_min"]:
                    break
                oferta.append((j, c)); falta -= valor(j) * E["venda_exterior"]
    for l in ligas:                                                     # jogadores sem clube, no nível de cada liga
        for _ in range(8):
            oferta.append((novo_jogador(rng.choice("GDDDMMMAA"), rng.uniform(l["faixa"][0] - 2, l["faixa"][1]), rng.randint(21, 30)), None))
    for c in clubes:
        if c["politica"]:
            politica_formador(rng, c, oferta)
    por_pos = {p: [x for x in oferta if x[0]["pos"] == p] for p in XI}
    vendidos = set()
    for c in sorted(ia, key=lambda c: -c["saldo"]):
        for _ in range(3):
            verba = (c["saldo"] - folha(c) * 2) * 0.9 if c.get("gastador") else (c["saldo"] - folha(c) * 4) * 0.6
            if verba <= 0 or len(c["elenco"]) >= 28:
                break
            xi = titulares(c)
            pos = min(XI, key=lambda p: sum(j["f"] for j in xi[p]) / max(1, len(xi[p])))
            pior = min((j["f"] for j in xi[pos]), default=0)
            folga = (0.72 if c.get("gastador") else E["teto_folha"]) * receita_sem(c) - folha(c)
            cands = [(j, d) for j, d in por_pos[pos] if id(j) not in vendidos and d is not c and j["f"] > pior + 1
                     and valor(j) * 1.1 <= verba and salario(j["f"]) <= folga and (d is None or j in d["elenco"])]
            if not cands:
                break
            j, dono = max(cands, key=lambda x: x[0]["f"])
            preco = valor(j) * rng.uniform(0.9, 1.3)
            if preco > verba:
                break
            c["saldo"] -= preco; c["elenco"].append(j); vendidos.add(id(j))
            if dono is not None:
                dono["saldo"] += preco; dono["elenco"].remove(j)
                stats["entre_paises"] += dono["liga"]["pais"] != c["liga"]["pais"]
            stats["compras"] += 1
    for j, dono in oferta:
        if dono is None or dono["politica"] or j not in dono["elenco"]:
            continue
        if dono["saldo"] < 0 and len(dono["elenco"]) > E["elenco_min"]:
            dono["saldo"] += valor(j) * E["venda_exterior"]; dono["elenco"].remove(j)
        elif len(dono["elenco"]) > E["elenco_max"]:
            dono["saldo"] -= salario(j["f"]) * 4; dono["elenco"].remove(j)


# ---------------------------------------------------------------- partidas

MEIO = False            # True enquanto se jogam as partidas de meio de semana (copas)
LIMIAR_POUPAR = 80


def setores(c):
    xi = {}
    poupa = MEIO and c.get("poupar")
    chave = (lambda j: efetiva(j) - (20 if j["cond"] < LIMIAR_POUPAR else 0)) if poupa else efetiva   # rodízio: cansado não joga a copa
    for pos, n in XI.items():
        cand = [j for j in c["elenco"] if j["pos"] == pos and j["les"] == 0 and j["susp"] == 0]
        xi[pos] = sorted(cand, key=chave, reverse=True)[:n]
    k = mult_tecnico(c)
    med = lambda pos: (k * sum(efetiva(j) for j in xi[pos]) / XI[pos]) if xi[pos] else 20
    return dict(GOL=med("G"), DEF=med("D"), MEI=med("M"), ATA=med("A")), xi


def jogar(rng, a, b, mando=True):
    sa, xa = setores(a)
    sb, xb = setores(b)
    for c, xi in ((a, xa), (b, xb)):
        usados = [j for l in xi.values() for j in l]
        for j in c["elenco"]:
            if j["susp"] > 0 and j not in usados:
                j["susp"] -= 1
        for j in usados:
            j["cond"] = max(0, j["cond"] - rng.randint(*E["desgaste"]))
            if rng.random() < E["amarelo_jogador"]:
                j["am"] += 1
                if j["am"] % 3 == 0:
                    j["susp"] = 1
            if rng.random() < E["vermelho_jogador"]:
                j["susp"] = 1
        cansado = sum(j["cond"] < 60 for j in usados) / max(1, len(usados))
        if usados and rng.random() < E["lesao_time"] * (1 + cansado):
            rng.choice(usados)["les"] = rng.randint(1, 8)
    gols, _, _ = nucleo.partida_fut(rng, sa, sb, mando=mando)
    return gols


def decide(rng, a, b, gols):
    if gols[0] != gols[1]:
        return a if gols[0] > gols[1] else b
    return a if rng.random() < 0.5 + (forca_xi(a) - forca_xi(b)) * 0.004 else b


def paga(c, v, chave="extra"):
    c["saldo"] += v; c["rec"] += v; c[chave] = c.get(chave, 0) + v


def rodizio(n):
    return eco.rodizio(n)


# ---------------------------------------------------------------- carreira

def demitir(rng, c, tecnicos, stats, motivo):
    velho = c["tec"]
    velho["rep"] = max(1.0, velho["rep"] + W["rep_demissao"]); velho["clube"] = None; velho["demissoes"] += 1
    stats["demissoes"] += 1; stats[motivo] += 1
    if velho["humano"]:
        c["politica"] = None
    contratar(rng, c, tecnicos, stats, exceto=velho)


def contratar(rng, c, tecnicos, stats, exceto=None, aceita_empregado=False, fila=None):
    """Preenche a vaga com o melhor técnico disponível que não esteja muito abaixo do nível do clube."""
    alvo = rep_alvo(c)
    livres = [t for t in tecnicos if t is not exceto and t["clube"] is None and t["rep"] >= alvo - 12]
    empregados = []
    if aceita_empregado:
        empregados = [t for t in tecnicos if t is not exceto and t["clube"] is not None and t["rep"] >= alvo - 8
                      and rep_alvo(t["clube"]) <= alvo - 5 and (not t["humano"] or t["modo"] == "carreirista")]
    cands = livres + empregados
    if cands:
        novo = max(cands, key=lambda t: t["rep"])
        if novo["clube"] is not None:                                   # convite aceito: o clube antigo vira vaga
            antigo = novo["clube"]
            antigo["tec"] = None
            if novo["humano"]:
                antigo["politica"] = None
            if fila is not None:
                fila.append(antigo)
            stats["convites"] += 1
            if novo["humano"]:
                novo["subidas"] = novo.get("subidas", 0) + 1
        novo["clubes"] += 1
    else:
        novo = dict(id=len(tecnicos), rep=max(1.0, alvo - rng.uniform(6, 16)), clube=None, humano=False, modo=None, demissoes=0, clubes=1, titulos=[])
        tecnicos.append(novo); stats["estreantes"] += 1
    novo["clube"] = c; c["tec"] = novo
    c["conf"], c["baixa"] = W["conf_inicial"], 0
    if novo["humano"]:
        c["politica"] = POLITICA_HUMANO


def recolocar_humano(rng, clubes, tecnicos, stats):
    """Humano demitido: aceita o clube mais forte entre os que topam contratá-lo (nível até 12 acima da reputação)."""
    for t in tecnicos:
        if t["humano"] and t["clube"] is None:
            ops = [c for c in clubes if not c["tec"]["humano"] and rep_alvo(c) <= t["rep"] + 12 and c["tec"]["rep"] < t["rep"]]
            if not ops:
                ops = sorted(clubes, key=rep_alvo)[:8]
            c = max(ops, key=rep_alvo)
            velho = c["tec"]; velho["clube"] = None
            c["tec"] = t; t["clube"] = c; t["clubes"] += 1
            c["conf"], c["baixa"], c["politica"] = W["conf_inicial"], 0, POLITICA_HUMANO


# ---------------------------------------------------------------- temporada

def copa_nacional(rng, vivos, fase, final, liga_de):
    prox = []
    pot = 1
    while pot * 2 <= len(vivos):
        pot *= 2
    if pot != len(vivos):                                               # fase preliminar: só os de menor prestígio jogam, até sobrar uma potência de 2
        ordenados = sorted(vivos, key=lambda c: -c["prest"])
        folgam = len(vivos) - 2 * (len(vivos) - pot)
        prox = ordenados[:folgam]
        vivos = ordenados[folgam:]
        rng.shuffle(vivos)
    for k in range(0, len(vivos) - 1, 2):
        a, b = vivos[k], vivos[k + 1]
        if fase < 2 and a["liga"]["nivel"] != b["liga"]["nivel"]:
            casa, fora = (a, b) if a["liga"]["nivel"] > b["liga"]["nivel"] else (b, a)
        else:
            casa, fora = (a, b) if rng.random() < 0.5 else (b, a)
        venc = decide(rng, casa, fora, jogar(rng, casa, fora, mando=not final))
        bil = casa["cap"] * rng.uniform(0.45, 0.85) * casa["liga"]["ingresso"] * 1.2
        paga(casa, bil * (0.5 if final else 1.0)); paga(fora, bil * 0.5 if final else 0)
        riq = liga_de["premio"] / E["premio_campeao"][0]
        premios = [x * riq for x in E["copa_premios"]]
        if final:
            for c in (casa, fora):
                paga(c, premios[5])
            paga(venc, premios[6])
        else:
            paga(venc, premios[min(fase + 1, 4)])
        prox.append(venc)
    if len(vivos) % 2:
        prox.append(vivos[-1])
    rng.shuffle(prox)
    return prox


def temporada(rng, ligas, clubes, tecnicos, classificados, stats):
    mercado(rng, clubes, ligas, stats)
    pts = {c["id"]: 0 for c in clubes}
    sg = {c["id"]: 0 for c in clubes}
    for c in clubes:
        c.update(rec=0.0, neg=0, extra=0.0, saldo_ini=c["saldo"], conf=W["conf_inicial"], baixa=0, jogos=0, copa_t=False, cont_t=None, seg_t=False)
        for j in c["elenco"]:
            j.update(cond=100, les=0, susp=0, am=0)
    for l in ligas:
        ordem = sorted(l["clubes"], key=lambda c: -c["prest"])
        for i, c in enumerate(ordem):
            c["obj"] = i                                                 # posição esperada pela diretoria
        l["tabela"] = rodizio(l["n"]); l["inicio"] = 2 if l["n"] >= 16 else 10
    paises = sorted({l["pais"] for l in ligas})
    copas = {}
    for p in paises:
        ts = [c for l in ligas if l["pais"] == p for c in l["clubes"]]
        rng.shuffle(ts)
        copas[p] = ts
    # copas continentais: 4 grupos de 4, ida e volta
    conts = {}
    for nome, ids in classificados.items():
        if nome in ("segundo", "supercopa"):
            continue
        ts = [clubes[i] for i in ids]
        rng.shuffle(ts)
        grupos = [ts[k:k + 4] for k in range(0, 16, 4)]
        conts[nome] = dict(grupos=grupos, pts={c["id"]: [0, 0] for c in ts}, vivos=None, campeao=None, ida={})
        for c in ts:
            c["cont_t"] = "grupos"; paga(c, W["cont_premios"]["grupo"])
    segs = {}
    for nome, ids in classificados.get("segundo", {}).items():
        ts = [clubes[i] for i in ids]
        rng.shuffle(ts)
        segs[nome] = dict(vivos=ts, ida={}, campeao=None)
    # Supercopa: campeão da liga × campeão da copa da temporada anterior, jogo único em campo neutro
    for a_id, b_id in classificados.get("supercopa", []):
        a, b = clubes[a_id], clubes[b_id]
        if a is not b:
            venc = decide(rng, a, b, jogar(rng, a, b, mando=False))
            paga(venc, W["supercopa_premio"] * venc["liga"]["premio"] / E["premio_campeao"][0]); stats["supercopas"] += 1
    campeoes_cont = {}
    cs = W["cont_semanas"]
    ss = W["seg_semanas"]
    copa_campeao = {}
    for semana in range(E["semanas"]):
        if semana == 17:
            mercado(rng, clubes, ligas, stats)
        for c in clubes:
            f = folha(c)
            juros = -c["saldo"] * E["juros"] if c["saldo"] < 0 else 0
            pat = E["patrocinio"] * folha_ref(c["prest"])
            c["saldo"] += pat - f - c["cap"] * E["manutencao"] - E["operacional"] * receita_sem(c) - juros
            c["rec"] += pat
            for j in c["elenco"]:
                j["cond"] = min(100, j["cond"] + E["recupera"]); j["les"] = max(0, j["les"] - 1)
        global MEIO
        MEIO = True
        # copas nacionais
        if semana in E["copa_semanas"]:
            fase = E["copa_semanas"].index(semana)
            for p in paises:
                vivos = copas[p]
                restam = len(E["copa_semanas"]) - fase
                if len(vivos) <= 1 or len(vivos) <= 2 ** (restam - 1):   # país pequeno entra nas fases finais
                    continue
                liga1 = next(l for l in ligas if l["pais"] == p and l["nivel"] == 1)
                copas[p] = copa_nacional(rng, vivos, fase, len(vivos) == 2, liga1)
                if len(copas[p]) == 1:
                    copa_campeao[p] = copas[p][0]; copas[p][0]["copa_t"] = True
        # copas continentais
        for nome, k in conts.items():
            if semana in cs["grupos"]:
                r = cs["grupos"].index(semana)
                for g in k["grupos"]:
                    pares = [((0, 1), (2, 3)), ((0, 2), (1, 3)), ((0, 3), (1, 2))][r % 3]
                    for x, y in pares:
                        casa, fora = (g[x], g[y]) if r < 3 else (g[y], g[x])
                        gols = jogar(rng, casa, fora)
                        paga(casa, casa["cap"] * 0.8 * casa["liga"]["ingresso"] * 1.5)
                        for c, gp, gc in ((casa, gols[0], gols[1]), (fora, gols[1], gols[0])):
                            k["pts"][c["id"]][0] += 3 if gp > gc else (1 if gp == gc else 0); k["pts"][c["id"]][1] += gp - gc
                if r == 5:
                    prim, seg = [], []
                    for g in k["grupos"]:
                        o = sorted(g, key=lambda c: (-k["pts"][c["id"]][0], -k["pts"][c["id"]][1]))
                        prim.append(o[0]); seg.append(o[1])
                    k["vivos"] = [x for a, b in zip(prim, seg[1:] + seg[:1]) for x in (a, b)]   # 1º de um grupo × 2º de outro
            for etapa in ("quartas", "semis"):
                if semana == cs[etapa][0]:
                    for i in range(0, len(k["vivos"]), 2):
                        a, b = k["vivos"][i], k["vivos"][i + 1]
                        k["ida"][(a["id"], b["id"])] = jogar(rng, b, a)   # ida na casa do segundo
                        paga(b, b["cap"] * 0.9 * b["liga"]["ingresso"] * 1.5)
                        for c in (a, b):
                            c["cont_t"] = etapa; paga(c, W["cont_premios"][etapa])
                if semana == cs[etapa][1]:
                    prox = []
                    for i in range(0, len(k["vivos"]), 2):
                        a, b = k["vivos"][i], k["vivos"][i + 1]
                        ida = k["ida"][(a["id"], b["id"])]
                        volta = jogar(rng, a, b)
                        paga(a, a["cap"] * 0.9 * a["liga"]["ingresso"] * 1.5)
                        prox.append(decide(rng, a, b, [volta[0] + ida[1], volta[1] + ida[0]]))
                    k["vivos"] = prox
            if semana == cs["final"]:
                a, b = k["vivos"]
                for c in (a, b):
                    c["cont_t"] = "final"; paga(c, W["cont_premios"]["final"])
                venc = decide(rng, a, b, jogar(rng, a, b, mando=False))
                venc["cont_t"] = "campeao"; paga(venc, W["cont_premios"]["campeao"])
                k["campeao"] = venc; campeoes_cont[nome] = venc
        for nome, k in segs.items():                                    # segundo escalão: mata-mata em ida e volta, final única
            for etapa in ("oitavas", "quartas", "semis"):
                if semana == ss[etapa][0]:
                    for i in range(0, len(k["vivos"]), 2):
                        a, b = k["vivos"][i], k["vivos"][i + 1]
                        k["ida"][(a["id"], b["id"])] = jogar(rng, b, a)
                        paga(b, b["cap"] * 0.7 * b["liga"]["ingresso"] * 1.2)
                        for c in (a, b):
                            paga(c, W["seg_premios"][etapa])
                if semana == ss[etapa][1]:
                    prox = []
                    for i in range(0, len(k["vivos"]), 2):
                        a, b = k["vivos"][i], k["vivos"][i + 1]
                        ida = k["ida"][(a["id"], b["id"])]
                        volta = jogar(rng, a, b)
                        paga(a, a["cap"] * 0.7 * a["liga"]["ingresso"] * 1.2)
                        prox.append(decide(rng, a, b, [volta[0] + ida[1], volta[1] + ida[0]]))
                    k["vivos"] = prox
            if semana == ss["final"]:
                a, b = k["vivos"]
                for c in (a, b):
                    paga(c, W["seg_premios"]["final"])
                venc = decide(rng, a, b, jogar(rng, a, b, mando=False))
                paga(venc, W["seg_premios"]["campeao"]); venc["seg_t"] = True; k["campeao"] = venc
                stats["seg"].append((nome, venc["liga"]["pais"]))
        if semana == W["inter_semana"] and len(campeoes_cont) == 2:
            a, b = campeoes_cont["americas"], campeoes_cont["europa"]
            venc = decide(rng, a, b, jogar(rng, a, b, mando=False))
            paga(venc, W["inter_premio"]); stats["inter"].append(venc["liga"]["pais"])
        MEIO = False
        # ligas
        for l in ligas:
            r = semana - l["inicio"]
            if not 0 <= r < len(l["tabela"]):
                continue
            n = l["n"]
            ordem = sorted(l["clubes"], key=lambda c: (-pts[c["id"]], -sg[c["id"]]))
            rank = {c["id"]: i for i, c in enumerate(ordem)}
            elenco_liga = l["clubes"]
            for ia, ib in l["tabela"][r]:
                a, b = elenco_liga[ia], elenco_liga[ib]
                gols = jogar(rng, a, b)
                sg[a["id"]] += gols[0] - gols[1]; sg[b["id"]] += gols[1] - gols[0]
                res = (3, 0) if gols[0] > gols[1] else ((1, 1) if gols[0] == gols[1] else (0, 3))
                pts[a["id"]] += res[0]; pts[b["id"]] += res[1]
                interesse = max(0.15, min(1.0, 0.30 + 0.40 * (1 - rank[a["id"]] / (n - 1)) + 0.15 * (1 - rank[b["id"]] / (n - 1)) + rng.uniform(-0.05, 0.10)))
                paga(a, a["cap"] * interesse * l["ingresso"] + l["tv"], "liga_rec")
                for c, p in ((a, res[0]), (b, res[1])):                  # confiança da diretoria
                    esperado = 2.0 - 1.3 * c["obj"] / (n - 1)
                    c["conf"] = max(0.0, min(100.0, c["conf"] + W["conf_ganho"] * (p - esperado)))
                    c["jogos"] += 1
                    c["baixa"] = c["baixa"] + 1 if c["conf"] < W["conf_demite"] else 0
            for c in list(l["clubes"]):
                if c["baixa"] >= W["conf_rodadas"] and c["jogos"] >= W["conf_carencia"] and r < len(l["tabela"]) - 4:
                    demitir(rng, c, tecnicos, stats, "dem_resultado")
        for c in clubes:
            c["neg"] += c["saldo"] < 0
            if c["neg"] == 12:
                demitir(rng, c, tecnicos, stats, "dem_falencia")
        recolocar_humano(rng, clubes, tecnicos, stats)
    # fim: prêmios da liga e classificação
    for l in ligas:
        ordem = sorted(l["clubes"], key=lambda c: (-pts[c["id"]], -sg[c["id"]]))
        sobe = any(x["pais"] == l["pais"] and x["nivel"] == l["nivel"] - 1 for x in ligas)
        for i, c in enumerate(ordem):
            premio = l["premio"] * (1 - 0.85 * i / (l["n"] - 1))
            if sobe and i < 3:
                acima = next(x for x in ligas if x["pais"] == l["pais"] and x["nivel"] == l["nivel"] - 1)
                premio += acima["premio"] * E["bonus_acesso"]
            paga(c, premio); c["pos"] = i; c["pts"] = pts[c["id"]]
        l["ordem"] = ordem
    return conts, copa_campeao


def virada(rng, ligas, clubes, tecnicos, conts, copa_campeao, stats):
    # reputação dos técnicos pelo desempenho
    for c in clubes:
        t, l = c["tec"], c["liga"]
        n = l["n"]
        tem_acima = any(x["pais"] == l["pais"] and x["nivel"] == l["nivel"] - 1 for x in ligas)
        tem_abaixo = any(x["pais"] == l["pais"] and x["nivel"] == l["nivel"] + 1 for x in ligas)
        d = W["rep_desempenho"] * (c["obj"] - c["pos"]) / (n - 1)
        if c["pos"] == 0:
            d += W["rep_titulo"]; t["titulos"].append(l["nome"])
        if tem_acima and c["pos"] < 3:
            d += W["rep_acesso"]
        if tem_abaixo and c["pos"] >= n - 3:
            d += W["rep_queda"]
        if c["copa_t"]:
            d += W["rep_copa"]; t["titulos"].append("copa")
        if c["cont_t"] == "campeao":
            d += W["rep_continental"]; t["titulos"].append("continental")
        if c["seg_t"]:
            d += W["rep_segundo"]; t["titulos"].append("segundo escalão")
        t["rep"] = max(1.0, min(99.0, t["rep"] + d))
    # prestígio, acesso e rebaixamento
    for l in ligas:
        for i, c in enumerate(l["ordem"]):
            c["prest"] = (1 - E["prestigio_vel"]) * c["prest"] + E["prestigio_vel"] * motor.forca_media(i, l["n"], *l["faixa"])
    for l in ligas:
        abaixo = next((x for x in ligas if x["pais"] == l["pais"] and x["nivel"] == l["nivel"] + 1), None)
        if abaixo:
            k = W.get("sobem", 3)                                    # vagas de acesso e rebaixamento (o Modo Clássico testa 4)
            caem, sobem = l["ordem"][-k:], abaixo["ordem"][:k]
            for c in caem:
                l["clubes"].remove(c); abaixo["clubes"].append(c); c["liga"] = abaixo
            for c in sobem:
                abaixo["clubes"].remove(c); l["clubes"].append(c); c["liga"] = l
                c["prest"] = max(c["prest"], l["faixa"][0] + E["prestigio_acesso"])
    prox = {}
    if W.get("continental", True):
        # classificados para as copas continentais da temporada seguinte
        for nome, vagas in (("americas", W["vagas_americas"]), ("europa", W["vagas_europa"])):
            ids = []
            for p, v in vagas.items():
                primeira = next(l for l in ligas if l["pais"] == p and l["nivel"] == 1)
                cands = [c for c in primeira["ordem"] if c["liga"] is primeira]
                if p == "BR" and copa_campeao.get(p) and copa_campeao[p]["liga"]["pais"] == "BR":
                    ids.append(copa_campeao[p]["id"]); v -= 1
                for c in cands:
                    if v == 0:
                        break
                    if c["id"] not in ids:
                        ids.append(c["id"]); v -= 1
            camp = conts[nome]["campeao"] if nome in conts else None
            if camp and camp["id"] not in ids:
                ids.append(camp["id"])
            k = 0
            todos = sorted((c for c in clubes if c["liga"]["pais"] in vagas and c["liga"]["nivel"] == 1), key=lambda c: -c["prest"])
            while len(ids) < 16:
                if todos[k]["id"] not in ids:
                    ids.append(todos[k]["id"])
                k += 1
            prox[nome] = ids[:16]
        prox["segundo"] = {}
        for nome, vagas, principal in (("americas2", W["vagas_americas2"], prox["americas"]), ("europa2", W["vagas_europa2"], prox["europa"])):
            ids = []
            for p, v in vagas.items():
                primeira = next(l for l in ligas if l["pais"] == p and l["nivel"] == 1)
                for c in primeira["ordem"]:
                    if v == 0:
                        break
                    if c["liga"] is primeira and c["id"] not in principal and c["id"] not in ids:
                        ids.append(c["id"]); v -= 1
            resto = sorted((c for c in clubes if c["liga"]["pais"] in vagas and c["liga"]["nivel"] == 1 and c["id"] not in principal and c["id"] not in ids), key=lambda c: -c["prest"])
            prox["segundo"][nome] = (ids + [c["id"] for c in resto])[:16]
        prox["supercopa"] = []
        for l in ligas:
            if l["nivel"] == 1 and copa_campeao.get(l["pais"]):
                prox["supercopa"].append((l["ordem"][0]["id"], copa_campeao[l["pais"]]["id"]))
    else:
        prox["supercopa"] = [(l["ordem"][0]["id"], copa_campeao[l["pais"]]["id"]) for l in ligas if l["nivel"] == 1 and copa_campeao.get(l["pais"])]
    # jogadores: evolução, aposentadoria, juvenis; caixa excedente
    for c in clubes:
        excedente = c["saldo"] - E["reserva_caixa"] * c["rec"]
        if excedente > 0 and not c["politica"]:
            alvo_cap = min(E["cap_max"], capacidade(c["prest"]) * 1.25)
            while c["cap"] < alvo_cap:
                lugares = min(alvo_cap - c["cap"], max(1000, c["cap"] * 0.10))
                custo = lugares * E["obra_custo_lugar"] * (1 + c["cap"] / 40_000)
                if custo > excedente:
                    break
                c["cap"] += lugares; c["saldo"] -= custo; excedente -= custo
            aporte = excedente * E["estrutura_fracao"]
            c["saldo"] -= aporte
            c["estrutura"] = min(E["estrutura_max"], c["estrutura"] * 0.9 + 2.0 * aporte / max(1, c["rec"]))
        else:
            c["estrutura"] *= 0.9
        jogaram = {id(j) for l in titulares(c).values() for j in l}
        for j in c["elenco"]:
            i = j["i"]
            if i <= 21: d = rng.randint(1, 4) + (1 if id(j) in jogaram and rng.random() < 0.5 else 0)
            elif i <= 23: d = rng.randint(0, 3)
            elif i <= 27: d = rng.randint(-1, 2)
            elif i <= 30: d = rng.randint(-2, 1)
            elif i <= 33: d = rng.randint(-3, 0)
            else: d = rng.randint(-5, -1)
            j["f"] = max(1, min(99, j["f"] + d)); j["i"] += 1
        c["elenco"] = [j for j in c["elenco"] if not (j["i"] >= 40 or (j["i"] >= 35 and rng.random() < 0.25))]
        alvo = sum(c["liga"]["faixa"]) / 4 + c["prest"] / 2
        for _ in range(E["juvenis"]):
            falta = max(PLANO, key=lambda p: PLANO[p] - sum(j["pos"] == p for j in c["elenco"]))
            c["elenco"].append(novo_jogador(falta, rng.gauss(alvo - E["juvenil_gap"] + c["estrutura"], E["juvenil_dp"]), rng.randint(17, 19)))
        for p, n in XI.items():
            while sum(j["pos"] == p for j in c["elenco"]) < n + 1:
                c["elenco"].append(novo_jogador(p, rng.gauss(alvo - 8, 3), rng.randint(22, 29)))
        while len(c["elenco"]) < E["elenco_min"]:
            c["elenco"].append(novo_jogador(rng.choice("DDMMA"), rng.gauss(alvo - 8, 3), rng.randint(22, 29)))
    # técnicos: âncora no nível do clube, trocas de fim de temporada e convites
    for t in tecnicos:
        if t["clube"] is not None:
            t["rep"] += W["rep_ancora"] * (rep_alvo(t["clube"]) - t["rep"])
        else:
            t["rep"] = max(1.0, t["rep"] - 2)
    fila = []
    for c in clubes:
        if not c["tec"]["humano"] and c["tec"]["rep"] < rep_alvo(c) - 8 and rng.random() < W["troca_fim"]:
            c["tec"]["clube"] = None; c["tec"]["demissoes"] += 1; c["tec"] = None
            stats["dem_fim"] += 1; stats["demissoes"] += 1
            fila.append(c)
    # clubes fortes procuram técnico melhor mesmo sem vaga: convite a quem está em clube menor
    for c in sorted(clubes, key=lambda c: -c["prest"]):
        if c["tec"] is not None and not c["tec"]["humano"] and c["tec"]["rep"] < rep_alvo(c) - 3 and rng.random() < 0.35:
            melhor = [t for t in tecnicos if t["clube"] is not None and t["clube"] is not c and t["rep"] >= rep_alvo(c) + 2
                      and rep_alvo(t["clube"]) <= rep_alvo(c) - 5 and (not t["humano"] or t["modo"] == "carreirista")]
            if melhor:
                c["tec"]["clube"] = None; c["tec"] = None; stats["dem_fim"] += 1; stats["demissoes"] += 1
                fila.append(c)
    guarda = 0
    while fila and guarda < 2000:
        guarda += 1
        fila.sort(key=lambda c: c["prest"])
        c = fila.pop()
        contratar(rng, c, tecnicos, stats, aceita_empregado=True, fila=fila)
    return prox


def classificados_iniciais(ligas, clubes):
    prox = {}
    for nome, vagas in (("americas", W["vagas_americas"]), ("europa", W["vagas_europa"])):
        ids = []
        for p, v in vagas.items():
            primeira = next(l for l in ligas if l["pais"] == p and l["nivel"] == 1)
            ids += [c["id"] for c in primeira["clubes"][:v]]
        extra = sorted((c for c in clubes if c["liga"]["pais"] in vagas and c["liga"]["nivel"] == 1 and c["id"] not in ids), key=lambda c: -c["prest"])
        prox[nome] = (ids + [c["id"] for c in extra])[:16]
    return prox


def novas_stats():
    return dict(compras=0, entre_paises=0, demissoes=0, dem_resultado=0, dem_falencia=0, dem_fim=0, convites=0, estreantes=0, inter=[], seg=[], supercopas=0)


def relatorio(semente, T):
    rng = random.Random(semente)
    ligas, clubes, tecnicos = criar(rng)
    classificados = classificados_iniciais(ligas, clubes)
    ini = {l["nome"]: st.mean(forca_xi(c) for c in l["clubes"]) for l in ligas}
    camp = {"americas": [], "europa": []}
    finais = {"americas": [], "europa": []}
    dem, conv, estre, compras, entre, falidos, reps, tenures = [], [], [], [], [], [], [], []
    stats_total = novas_stats()
    desde = {c["id"]: 0 for c in clubes}
    hist_rep, hist_mult, hist_b = [], [], []
    for t in range(1, T + 1):
        stats = novas_stats()
        antes = {c["id"]: c["tec"]["id"] for c in clubes}
        conts, copa_campeao = temporada(rng, ligas, clubes, tecnicos, classificados, stats)
        for nome, k in conts.items():
            camp[nome].append(k["campeao"]["liga"]["pais"])
        falidos.append(sum(c["neg"] >= 12 for c in clubes))
        classificados = virada(rng, ligas, clubes, tecnicos, conts, copa_campeao, stats)
        for c in clubes:
            if c["tec"]["id"] != antes[c["id"]]:
                tenures.append(desde[c["id"]] + 1); desde[c["id"]] = 0
            else:
                desde[c["id"]] += 1
        dem.append(stats["demissoes"]); conv.append(stats["convites"]); estre.append(stats["estreantes"])
        compras.append(stats["compras"]); entre.append(stats["entre_paises"])
        stats_total["inter"] += stats["inter"]; stats_total["seg"] += stats["seg"]; stats_total["supercopas"] += stats["supercopas"]
        hist_rep.append(st.mean(tt["rep"] for tt in tecnicos if tt["clube"] is not None)); hist_mult.append(st.mean(mult_tecnico(c) for c in clubes) - 1)
        hist_b.append(st.mean(forca_xi(c) for c in clubes if c["liga"]["nivel"] == 2))
        for k in ("dem_resultado", "dem_falencia", "dem_fim"):
            stats_total[k] += stats[k]
    print(f"Mundo do futebol: {len(clubes)} clubes, {len(ligas)} ligas, {T} temporadas\n")
    print("Força média dos titulares por liga, início → fim (faixa planejada):")
    linha = []
    for l in ligas:
        fim = st.mean(forca_xi(c) for c in l["clubes"])
        linha.append(f"{l['nome']} {ini[l['nome']]:.0f}→{fim:.0f} ({l['faixa'][0]}–{l['faixa'][1]})")
    for i in range(0, len(linha), 4):
        print("  " + " | ".join(linha[i:i + 4]))
    tops = sorted(clubes, key=lambda c: -forca_xi(c))[:20]
    print("\nOs 20 times mais fortes do mundo no fim, por país: " + ", ".join(f"{p} {sum(c['liga']['pais'] == p for c in tops)}" for p in sorted({c['liga']['pais'] for c in tops})))
    for nome, rot in (("americas", "Taça das Américas"), ("europa", "Copa dos Campeões da Europa")):
        cs = camp[nome]
        print(f"{rot}: títulos por país " + ", ".join(f"{p} {cs.count(p)}" for p in sorted(set(cs), key=lambda p: -cs.count(p))))
    it = stats_total["inter"]
    sul = sum(p in W["vagas_americas"] for p in it)
    print(f"Taça Intercontinental: América do Sul {sul} × {len(it) - sul} Europa" + (f" (Brasil {it.count('BR')})" if it else ""))
    for nome, rot in (("americas2", "Copa Sul-Americana de Clubes"), ("europa2", "Taça Europa")):
        cs = [p for n, p in stats_total["seg"] if n == nome]
        print(f"{rot}: títulos por país " + ", ".join(f"{p} {cs.count(p)}" for p in sorted(set(cs), key=lambda p: -cs.count(p))))
    print(f"Supercopas disputadas: {stats_total['supercopas']}")
    pontos = [k for k in (0, 9, 19, 29, 39, 49) if k < T]
    print("Ao longo do tempo (temporada: reputação média dos técnicos empregados / efeito médio no rendimento / Força média das segundas divisões):")
    print("  " + " | ".join(f"T{k + 1}: {hist_rep[k]:.0f} / {hist_mult[k]:+.1%} / {hist_b[k]:.1f}" for k in pontos))
    print(f"\nMercado: {st.mean(compras):.0f} compras por temporada, {st.mean(entre) / max(1, st.mean(compras)):.0%} entre países | clubes com 12+ semanas no vermelho: {st.mean(falidos):.1f} por temporada")
    n = len(clubes)
    print(f"\nTécnicos: {st.mean(dem) / n:.0%} dos clubes trocam de técnico por temporada "
          f"(por resultado {stats_total['dem_resultado'] / T:.0f}, por falência {stats_total['dem_falencia'] / T:.1f}, no fim da temporada {stats_total['dem_fim'] / T:.0f}) | "
          f"{st.mean(conv):.0f} convites aceitos por técnicos empregados | {st.mean(estre):.0f} estreantes")
    print(f"  permanência média no cargo: {st.mean(tenures):.1f} temporadas | técnicos sem clube no fim: {sum(t['clube'] is None for t in tecnicos)}")
    for nivel, rot in ((1, "elite (BR1, EN1, ES1, IT1, DE1)"),):
        el = [c for c in clubes if c["liga"]["nome"] in ("BR1", "EN1", "ES1", "IT1", "DE1")]
        print(f"  reputação média dos técnicos: {rot} {st.mean(c['tec']['rep'] for c in el):.0f} | Série B {st.mean(c['tec']['rep'] for c in clubes if c['liga']['nome'] == 'BR2'):.0f} | "
              f"Série C {st.mean(c['tec']['rep'] for c in clubes if c['liga']['nome'] == 'BR3'):.0f} | Série D {st.mean(c['tec']['rep'] for c in clubes if c['liga']['nome'] == 'BR4'):.0f}")
    mults = [mult_tecnico(c) for c in clubes]
    print(f"  efeito do técnico no rendimento: média {st.mean(mults) - 1:+.1%}, desvio {st.pstdev(mults):.1%}, de {min(mults) - 1:+.0%} a {max(mults) - 1:+.0%}")


def experimento(flag, T, sementes):
    """Metade dos clubes, sorteada, recebe a conduta; compara pontos por jogo e prestígio com a outra metade."""
    ganho_pts, ganho_prest, fal_a, fal_b = [], [], 0, 0
    for s in sementes:
        rng = random.Random(s)
        ligas, clubes, tecnicos = criar(rng)
        for c in clubes:
            c[flag] = rng.random() < 0.5
        prest0 = {c["id"]: c["prest"] for c in clubes}
        classificados = classificados_iniciais(ligas, clubes)
        for t in range(T):
            stats = novas_stats()
            conts, copa_campeao = temporada(rng, ligas, clubes, tecnicos, classificados, stats)
            a = [c["pts"] / (len(c["liga"]["tabela"])) for c in clubes if c[flag]]
            b = [c["pts"] / (len(c["liga"]["tabela"])) for c in clubes if not c[flag]]
            ganho_pts.append(st.mean(a) - st.mean(b))
            fal_a += sum(c["neg"] >= 12 for c in clubes if c[flag]); fal_b += sum(c["neg"] >= 12 for c in clubes if not c[flag])
            classificados = virada(rng, ligas, clubes, tecnicos, conts, copa_campeao, stats)
        ganho_prest.append(st.mean(c["prest"] - prest0[c["id"]] for c in clubes if c[flag]) - st.mean(c["prest"] - prest0[c["id"]] for c in clubes if not c[flag]))
    n = len(sementes) * T
    g = st.mean(ganho_pts) * 30
    print(f"  {flag:<9} pontos em 30 rodadas {g:+.2f} (≈ {g / 2.3 * 2:+.1f}% de Força) | prestígio após {T} temporadas {st.mean(ganho_prest):+.2f} | "
          f"clubes-temporada com 12+ semanas no vermelho: {fal_a} com a conduta, {fal_b} sem")


def carreiras(T, sementes, modos=("fiel", "carreirista")):
    print(f"Carreira de um técnico humano começando no 8º clube da Série D do Brasil, {T} temporadas, {len(sementes)} carreiras por linha")
    print("Habilidade = quanto as decisões do jogador (escalação, tática, mercado) rendem acima de um técnico médio da IA.")
    print("O bônus da reputação (alavanca B) vale para todos e se soma à habilidade.\n")
    elite_ligas = ("BR1", "EN1", "ES1", "IT1", "DE1")
    for modo in modos:
        print(f"  Modo {modo}:")
        for hab in HABS:
            chegou_a, elite, tit_nac, tit_cont, dems, nclubes, reps, nivel10, nivelT = [], [], [], [], [], [], [], [], []
            for s in sementes:
                rng = random.Random(s)
                ligas, clubes, tecnicos = criar(rng)
                classificados = classificados_iniciais(ligas, clubes)
                c0 = next(l for l in ligas if l["nome"] == "BR4")["clubes"][7]
                eu = c0["tec"]; eu.update(humano=True, modo=modo, rep=rep_alvo(c0), hab=hab)
                prim_a = prim_elite = prim_nac = prim_cont = None
                for t in range(1, T + 1):
                    stats = novas_stats()
                    conts, copa_campeao = temporada(rng, ligas, clubes, tecnicos, classificados, stats)
                    meu = eu["clube"]
                    if meu["pos"] == 0 and meu["liga"]["nome"] in elite_ligas and prim_nac is None:
                        prim_nac = t
                    if meu["cont_t"] == "campeao" and prim_cont is None:
                        prim_cont = t
                    classificados = virada(rng, ligas, clubes, tecnicos, conts, copa_campeao, stats)
                    recolocar_humano(rng, clubes, tecnicos, stats)
                    meu = eu["clube"]
                    if meu["liga"]["nome"] in elite_ligas and prim_a is None:
                        prim_a = t + 1
                    if meu["liga"]["nome"] in elite_ligas and meu["prest"] >= 76 and prim_elite is None:
                        prim_elite = t + 1
                    if t == 10:
                        nivel10.append(meu["prest"])
                nivelT.append(eu["clube"]["prest"])
                chegou_a.append(prim_a); elite.append(prim_elite); tit_nac.append(prim_nac); tit_cont.append(prim_cont)
                dems.append(eu["demissoes"]); nclubes.append(eu["clubes"]); reps.append(eu["rep"])
            med = lambda xs: (f"temporada {st.median([x for x in xs if x]):.0f}" if any(xs) else "—")
            ok = lambda xs: f"{sum(1 for x in xs if x)}/{len(sementes)}"
            print(f"    habilidade +{hab:.0%}: primeira divisão de elite {ok(chegou_a)} ({med(chegou_a)}) | clube grande da elite {ok(elite)} ({med(elite)}) | "
                  f"título de liga de elite {ok(tit_nac)} ({med(tit_nac)}) | título continental {ok(tit_cont)} ({med(tit_cont)})")
            print(f"                     nível do clube após 10 e {T} temporadas: {st.mean(nivel10):.0f} e {st.mean(nivelT):.0f} (Série D ≈ 46, C ≈ 54, B ≈ 64, A ≈ 76) | "
                  f"reputação final {st.mean(reps):.0f} | clubes {st.mean(nclubes):.1f} | demissões {st.mean(dems):.1f}")
        print()


if os.environ.get("EFEITO"):
    W["tecnico_efeito"] = float(os.environ["EFEITO"])

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "condutas":
        T = int(sys.argv[2]) if len(sys.argv) > 2 else 15
        n = int(sys.argv[3]) if len(sys.argv) > 3 else 6
        print(f"Condutas do humano testadas em metade dos clubes do mundo ({T} temporadas, {n} sementes):")
        experimento("poupar", T, list(range(601, 601 + n)))
        experimento("gastador", T, list(range(601, 601 + n)))
    elif len(sys.argv) > 1 and sys.argv[1] == "carreira":
        T = int(sys.argv[2]) if len(sys.argv) > 2 else 20
        n = int(sys.argv[3]) if len(sys.argv) > 3 else 4
        carreiras(T, list(range(201, 201 + n)), tuple(sys.argv[4:]) or ("fiel", "carreirista"))
    else:
        relatorio(int(sys.argv[1]) if len(sys.argv) > 1 else 1998, int(sys.argv[2]) if len(sys.argv) > 2 else 15)
