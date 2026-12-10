"""Simulação de várias temporadas do futebol com elenco individual (docs/02 e 03):
finanças, mercado, evolução, juvenis, condição física, lesões, suspensões, Copa Nacional,
destino do caixa excedente e técnicos "humanos" tentando explorar a economia.

Uso: python3 economia_futebol.py [semente] [temporadas]          → relatório geral (todos IA)
     python3 economia_futebol.py humano [temporadas] [sementes]  → teste de estratégias de um técnico humano
Modelo: as 4 divisões do Brasil (64 clubes).
"""
import random
import statistics as st
import sys

import futebol as motor

E = dict(
    faixas=[(68, 86), (58, 68), (50, 59), (42, 51)],       # Força média dos titulares por divisão
    sal_base=1300, sal_ref=40, sal_cresc=1.12,              # salário semanal = base × cresc^(Força − ref)
    valor_semanas=90,                                       # valor de mercado = salário × 90 × fator de idade
    ingresso=[60, 40, 25, 15],
    tv_jogo=[1_200_000, 230_000, 80_000, 42_000],           # cota por jogo de liga em casa
    patrocinio=0.55,                                        # fração da folha de referência do clube, por semana
    cap_base=3000, cap_ref=40, cap_cresc=1.08, cap_max=75_000,
    operacional=0.30,                                       # comissão, base, viagens e impostos, como fração da receita semanal estimada
    venda_exterior=0.6,                                     # fração do valor obtida numa venda de emergência
    manutencao=1.2,                                         # $ por lugar por semana
    premio_campeao=[12_000_000, 3_000_000, 900_000, 300_000],
    juros=0.004,
    semanas=34, rodadas=30,
    teto_folha=0.65,                                        # folha máxima da IA como fração da receita semanal estimada
    juvenis=2, juvenil_gap=15, juvenil_dp=4,
    elenco_min=20, elenco_max=26,
    # condição, lesões e suspensões
    desgaste=(10, 14), recupera=11,                         # por jogo disputado / por semana (todos)
    amarelo_jogador=0.19, vermelho_jogador=0.011, lesao_time=0.097,
    # Copa Nacional: semanas dos jogos de meio de semana e pagamento por fase alcançada
    copa_semanas=[3, 8, 14, 20, 26, 31],
    copa_premios=[0, 120_000, 240_000, 480_000, 900_000, 1_800_000, 6_000_000],
    # destino do caixa excedente no fim da temporada
    bonus_acesso=1.0, prestigio_acesso=1.0, prestigio_vel=0.3,  # prestígio anda 30% por temporada rumo ao desempenho
    reserva_caixa=0.5,                                      # fração da receita anual que o clube guarda
    obra_custo_lugar=1500, estrutura_fracao=0.6, estrutura_max=4.0,
)
PLANO = {"G": 3, "D": 7, "M": 7, "A": 5}
XI = {"G": 1, "D": 4, "M": 4, "A": 2}
NOMES = ["A", "B", "C", "D"]


def salario(f):
    return E["sal_base"] * E["sal_cresc"] ** (f - E["sal_ref"])


def fator_idade(i):
    for lim, v in ((21, 1.25), (23, 1.15), (27, 1.0), (29, 0.8), (31, 0.55), (33, 0.30)):
        if i <= lim:
            return v
    return 0.12


def valor(j):
    return salario(j["f"]) * E["valor_semanas"] * fator_idade(j["i"])


def novo_jogador(pos, f, idade):
    return dict(pos=pos, f=max(1, min(99, round(f))), i=idade, cond=100, les=0, susp=0, am=0)


def efetiva(j):
    return j["f"] * (0.6 + 0.4 * j["cond"] / 100)


def titulares(clube, real=False):
    """real=False: melhor time no papel. real=True: só quem está disponível, pesando a condição."""
    xi = {}
    for pos, n in XI.items():
        cand = [j for j in clube["elenco"] if j["pos"] == pos and (not real or (j["les"] == 0 and j["susp"] == 0))]
        xi[pos] = sorted(cand, key=(efetiva if real else lambda j: j["f"]), reverse=True)[:n]
    return xi


def setores(clube, real=False):
    xi = titulares(clube, real)
    med = lambda pos: (sum((efetiva(j) if real else j["f"]) for j in xi[pos]) / XI[pos]) if xi[pos] else 20   # vaga sem jogador conta zero
    return dict(GOL=med("G"), DEF=med("D"), MEI=med("M"), ATA=med("A")), xi


def forca_xi(clube):
    js = [j for l in titulares(clube).values() for j in l]
    return sum(j["f"] for j in js) / max(1, len(js))


def folha(clube):
    return sum(salario(j["f"]) for j in clube["elenco"])


def folha_ref(p):
    return 22 * salario(p - 3.5)


def capacidade(p):
    return min(E["cap_max"], E["cap_base"] * E["cap_cresc"] ** (p - E["cap_ref"]))


def receita_semanal_estimada(c):
    jogo = c["cap"] * 0.6 * E["ingresso"][c["div"]] + E["tv_jogo"][c["div"]]
    return E["patrocinio"] * folha_ref(c["prest"]) + jogo * 15 / E["semanas"]


def criar(rng):
    clubes = []
    for div, (fmin, fmax) in enumerate(E["faixas"]):
        for pos in range(16):
            alvo = motor.forca_media(pos, 16, fmin, fmax)
            elenco = []
            for p, n in PLANO.items():
                for k in range(n):
                    idade = rng.randint(18, 34)
                    f = rng.gauss(alvo - (0 if k < XI[p] else 7), 3.5) - max(0, 22 - idade) * 1.5
                    elenco.append(novo_jogador(p, f, idade))
            c = dict(id=len(clubes), div=div, prest=alvo, elenco=elenco, cap=capacidade(alvo), estrutura=0.0, politica=None)
            c["saldo"] = receita_semanal_estimada(c) * 4
            clubes.append(c)
    return clubes


def rodizio(n):
    ids = list(range(n))
    turno = []
    for _ in range(n - 1):
        turno.append([(ids[i], ids[n - 1 - i]) for i in range(n // 2)])
        ids = [ids[0]] + [ids[-1]] + ids[1:-1]
    return turno + [[(b, a) for a, b in r] for r in turno]


# ---------------------------------------------------------------- técnicos humanos (estratégias de teste)

def politica_veteranos(rng, c, oferta, stats):
    """Compra o mais forte que couber, de preferência velho e barato; folha até 95% do que sobra da receita."""
    limite = limite_humano(c)
    for _ in range(8):
        xi = titulares(c)
        pos = min(XI, key=lambda p: sum(j["f"] for j in xi[p]) / max(1, len(xi[p])))
        pior = min((j["f"] for j in xi[pos]), default=0)
        verba = c["saldo"] - folha(c) * 2
        cands = [(j, d) for j, d in oferta if d is not c and j["pos"] == pos and j["f"] > pior + 1
                 and valor(j) * 1.3 <= verba and folha(c) + salario(j["f"]) <= limite]
        if not cands or len(c["elenco"]) >= 30:
            break
        j, dono = max(cands, key=lambda x: (x[0]["f"], -valor(x[0])))
        preco = valor(j) * rng.uniform(0.9, 1.3)
        c["saldo"] -= preco; c["elenco"].append(j)
        if dono is not None:
            dono["saldo"] += preco; dono["elenco"].remove(j)
        oferta[:] = [(x, d) for x, d in oferta if x is not j]
    while len(c["elenco"]) > 24 or (folha(c) > limite and len(c["elenco"]) > E["elenco_min"]):   # enxuga o banco
        tit = {id(j) for l in titulares(c).values() for j in l}
        res = [j for j in c["elenco"] if id(j) not in tit]
        if not res:
            break
        j = max(res, key=lambda j: salario(j["f"]))
        c["saldo"] += valor(j) * E["venda_exterior"]; c["elenco"].remove(j)


def politica_formador(rng, c, oferta, stats):
    """Compra os melhores jovens que couberem, põe à venda quem chegou aos 29 e usa o lucro para subir."""
    limite = limite_humano(c)
    for j in list(c["elenco"]):
        if j["i"] >= 29 and len(c["elenco"]) > E["elenco_min"]:
            oferta.append((j, c))                                       # a IA compra pelo valor cheio se precisar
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


def limite_humano(c):
    """Folha que o humano aceita: o que a receita sustenta mais o caixa em mãos diluído numa temporada."""
    sustentavel = receita_semanal_estimada(c) * (1 - E["operacional"]) - c["cap"] * E["manutencao"]
    return 0.95 * sustentavel + max(0.0, c["saldo"]) * 0.8 / E["semanas"]


POLITICAS = {"veteranos": politica_veteranos, "formador": politica_formador}


# ---------------------------------------------------------------- mercado

def mercado(rng, clubes, stats):
    oferta = []
    ia = [c for c in clubes if not c["politica"]]
    for c in ia:                                                        # controle de folha: vende reservas caras para fora
        limite = E["teto_folha"] * receita_semanal_estimada(c)
        for _ in range(12):
            if folha(c) <= limite:
                break
            tit = {id(j) for l in titulares(c).values() for j in l}
            reservas = [j for j in c["elenco"] if id(j) not in tit]
            cheio = len(c["elenco"]) > E["elenco_min"]
            j = max(reservas if (reservas and cheio) else c["elenco"], key=lambda j: salario(j["f"]))
            c["saldo"] += valor(j) * E["venda_exterior"]
            c["elenco"].remove(j)
            if not cheio:                                               # elenco no mínimo: troca o caro por um barato
                nivel = sum(E["faixas"][c["div"]]) / 2 - 8
                c["elenco"].append(novo_jogador(j["pos"], rng.gauss(nivel, 3), rng.randint(22, 29)))
            stats["ajuste_folha"] += 1
    for c in ia:
        excesso = len(c["elenco"]) - 24
        if excesso > 0:
            for j in sorted(c["elenco"], key=valor)[:excesso]:
                oferta.append((j, c))
        if c["saldo"] < 0:                                              # no vermelho: vende do mais valioso para baixo até cobrir
            falta = -c["saldo"]
            for j in sorted(c["elenco"], key=valor, reverse=True):
                if falta <= 0 or len(c["elenco"]) <= E["elenco_min"]:
                    break
                oferta.append((j, c))
                falta -= valor(j) * E["venda_exterior"]
    for div, (fmin, fmax) in enumerate(E["faixas"]):                   # jogadores de fora
        for _ in range(12):
            oferta.append((novo_jogador(rng.choice("GDDDMMMAA"), rng.uniform(fmin - 2, fmax), rng.randint(21, 30)), None))
    for c in clubes:                                                    # humanos agem primeiro, como no jogo
        if c["politica"]:
            POLITICAS[c["politica"]](rng, c, oferta, stats)
    for c in sorted(ia, key=lambda c: -c["saldo"]):
        for _ in range(3):
            verba = (c["saldo"] - folha(c) * 4) * 0.6
            if verba <= 0 or len(c["elenco"]) >= 28:
                break
            xi = titulares(c)
            pos = min(XI, key=lambda p: sum(j["f"] for j in xi[p]) / max(1, len(xi[p])))
            pior = min((j["f"] for j in xi[pos]), default=0)
            folga = E["teto_folha"] * receita_semanal_estimada(c) - folha(c)
            cands = [(j, d) for j, d in oferta if d is not c and j["pos"] == pos and j["f"] > pior + 1
                     and valor(j) * 1.1 <= verba and salario(j["f"]) <= folga and (d is None or j in d["elenco"])]
            if not cands:
                break
            j, dono = max(cands, key=lambda x: x[0]["f"])
            preco = valor(j) * rng.uniform(0.9, 1.3)
            if preco > verba:
                break
            c["saldo"] -= preco
            c["elenco"].append(j)
            if dono is not None:
                dono["saldo"] += preco
                dono["elenco"].remove(j)
                if dono["politica"]:
                    stats["vendas_humano"] += preco
            oferta = [(x, d) for x, d in oferta if x is not j]
            stats["compras"] += 1
    for j, dono in oferta:                                             # quem não vendeu
        if dono is None or dono["politica"] or j not in dono["elenco"]:
            continue
        if dono["saldo"] < 0 and len(dono["elenco"]) > E["elenco_min"]:
            dono["saldo"] += valor(j) * E["venda_exterior"]
            dono["elenco"].remove(j)
            stats["vendas_forcadas"] += 1
        elif len(dono["elenco"]) > E["elenco_max"]:
            dono["saldo"] -= salario(j["f"]) * 4                        # dispensa com multa
            dono["elenco"].remove(j)


# ---------------------------------------------------------------- partidas

def jogar(rng, a, b, stats, mando=True):
    sa, xa = setores(a, real=True)
    sb, xb = setores(b, real=True)
    for c, xi in ((a, xa), (b, xb)):
        ideal = {id(j) for l in titulares(c).values() for j in l}
        usados = [j for l in xi.values() for j in l]
        stats["desfalques"].append(len(ideal - {id(j) for j in usados}))
        stats["cond"].append(sum(j["cond"] for j in usados) / max(1, len(usados)))
        for j in c["elenco"]:                                           # quem estava suspenso cumpriu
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
            stats["lesoes"] += 1
    gols, _, _ = motor.partida(rng, sa, sb, mando=mando)
    return gols


def temporada(rng, clubes, stats):
    mercado(rng, clubes, stats)
    por_div = {d: [c for c in clubes if c["div"] == d] for d in range(4)}
    tabela = rodizio(16)
    pts = {c["id"]: 0 for c in clubes}
    sg = {c["id"]: 0 for c in clubes}
    for c in clubes:
        c.update(rec=0.0, neg=0, bilheteria=0.0, tv=0.0, patro=0.0, premio=0.0, copa=0.0, folha_ano=0.0, saldo_ini=c["saldo"], publico=[])
        for j in c["elenco"]:
            j.update(cond=100, les=0, susp=0, am=0)
    vivos = clubes[:]
    rng.shuffle(vivos)
    copa = dict(campeao=None, semis=[], zebras=0, jogos_ad=0)
    for semana in range(E["semanas"]):
        if semana == 17:
            mercado(rng, clubes, stats)
        for c in clubes:                                                # custos e patrocínio semanais
            f = folha(c)
            pat = E["patrocinio"] * folha_ref(c["prest"])
            juros = -c["saldo"] * E["juros"] if c["saldo"] < 0 else 0
            custo = c["cap"] * E["manutencao"] + E["operacional"] * receita_semanal_estimada(c)
            c["saldo"] += pat - f - custo - juros
            c["rec"] += pat; c["patro"] += pat; c["folha_ano"] += f
            for j in c["elenco"]:
                j["cond"] = min(100, j["cond"] + E["recupera"])
                j["les"] = max(0, j["les"] - 1)
        if semana in E["copa_semanas"] and len(vivos) > 1:              # Copa Nacional, jogo único no meio da semana
            fase = E["copa_semanas"].index(semana)
            prox = []
            if len(vivos) == 4:
                copa["semis"] = [c["div"] for c in vivos]
            for k in range(0, len(vivos), 2):
                a, b = vivos[k], vivos[k + 1]
                final = len(vivos) == 2
                if fase < 2 and a["div"] != b["div"]:
                    casa, fora = (a, b) if a["div"] > b["div"] else (b, a)   # mando do time de divisão inferior
                else:
                    casa, fora = (a, b) if rng.random() < 0.5 else (b, a)
                gols = jogar(rng, casa, fora, stats, mando=not final)
                if gols[0] == gols[1]:                                  # pênaltis
                    p = 0.5 + (forca_xi(casa) - forca_xi(fora)) * 0.004
                    venc = casa if rng.random() < p else fora
                else:
                    venc = casa if gols[0] > gols[1] else fora
                perd = fora if venc is casa else casa
                if {casa["div"], fora["div"]} == {0, 3}:
                    copa["jogos_ad"] += 1; copa["zebras"] += venc["div"] == 3
                bil = casa["cap"] * rng.uniform(0.45, 0.85) * E["ingresso"][casa["div"]] * 1.2
                for c, parte in ((casa, 0.5 if final else 1.0), (fora, 0.5 if final else 0.0)):
                    c["saldo"] += bil * parte; c["rec"] += bil * parte; c["copa"] += bil * parte
                pago = E["copa_premios"][fase + 1] if not final else E["copa_premios"][5]
                for c in ((venc,) if not final else (venc, perd)):
                    extra = pago + (E["copa_premios"][6] if final and c is venc else 0)
                    c["saldo"] += extra; c["rec"] += extra; c["copa"] += extra
                prox.append(venc)
            vivos = prox
            if len(vivos) == 1:
                copa["campeao"] = vivos[0]["div"]
        r = semana - 2
        if 0 <= r < E["rodadas"]:
            for div, cs in por_div.items():
                ordem = sorted(cs, key=lambda c: (-pts[c["id"]], -sg[c["id"]]))
                rank = {c["id"]: i for i, c in enumerate(ordem)}
                for ia, ib in tabela[r]:
                    a, b = cs[ia], cs[ib]
                    gols = jogar(rng, a, b, stats)
                    sg[a["id"]] += gols[0] - gols[1]; sg[b["id"]] += gols[1] - gols[0]
                    if gols[0] > gols[1]: pts[a["id"]] += 3
                    elif gols[0] == gols[1]: pts[a["id"]] += 1; pts[b["id"]] += 1
                    else: pts[b["id"]] += 3
                    interesse = 0.30 + 0.40 * (1 - rank[a["id"]] / 15) + 0.15 * (1 - rank[b["id"]] / 15) + rng.uniform(-0.05, 0.10)
                    interesse = max(0.15, min(1.0, interesse))
                    bil = a["cap"] * interesse * E["ingresso"][div]
                    a["saldo"] += bil + E["tv_jogo"][div]
                    a["rec"] += bil + E["tv_jogo"][div]; a["bilheteria"] += bil; a["tv"] += E["tv_jogo"][div]
                    a["publico"].append(interesse)
        for c in clubes:
            c["neg"] += c["saldo"] < 0
    resumo = {}
    for div, cs in por_div.items():
        ordem = sorted(cs, key=lambda c: (-pts[c["id"]], -sg[c["id"]]))
        for i, c in enumerate(ordem):
            premio = E["premio_campeao"][div] * (1 - 0.85 * i / 15)
            if div > 0 and i < 3:
                premio += E["premio_campeao"][div - 1] * E["bonus_acesso"]   # bônus de acesso: fração do prêmio do campeão da divisão de cima
            c["saldo"] += premio; c["rec"] += premio; c["premio"] = premio; c["pos"] = i
        resumo[div] = (ordem, pts)
    return resumo, copa


def virada(rng, clubes, resumo, stats):
    for div in range(4):                                                # prestígio segue o desempenho
        fmin, fmax = E["faixas"][div]
        for i, c in enumerate(resumo[div][0]):
            c["prest"] = (1 - E["prestigio_vel"]) * c["prest"] + E["prestigio_vel"] * motor.forca_media(i, 16, fmin, fmax)
    for div in range(3):                                                # acesso e rebaixamento
        for c in resumo[div][0][-3:]:
            c["div"] = div + 1
        for c in resumo[div + 1][0][:3]:
            c["div"] = div
            c["prest"] = max(c["prest"], E["faixas"][div][0] + E["prestigio_acesso"])   # patrocinadores acompanham o acesso
    apos = 0
    for c in clubes:
        # destino do caixa excedente: amplia o estádio e investe em estrutura (centro de treinamento e base)
        excedente = c["saldo"] - E["reserva_caixa"] * c["rec"]
        if excedente > 0 and not c["politica"]:
            alvo_cap = min(E["cap_max"], capacidade(c["prest"]) * 1.25)
            while c["cap"] < alvo_cap:
                lugares = min(alvo_cap - c["cap"], max(1000, c["cap"] * 0.10))
                custo = lugares * E["obra_custo_lugar"] * (1 + c["cap"] / 40_000)
                if custo > excedente:
                    break
                c["cap"] += lugares; c["saldo"] -= custo; excedente -= custo; stats["obras"] += custo
            aporte = excedente * E["estrutura_fracao"]
            c["saldo"] -= aporte; stats["estrutura"] += aporte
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
        antes = len(c["elenco"])
        c["elenco"] = [j for j in c["elenco"] if not (j["i"] >= 40 or (j["i"] >= 35 and rng.random() < 0.25))]
        apos += antes - len(c["elenco"])
        alvo = sum(E["faixas"][c["div"]]) / 2 * 0.5 + c["prest"] * 0.5
        for _ in range(E["juvenis"]):
            falta = max(PLANO, key=lambda p: PLANO[p] - sum(j["pos"] == p for j in c["elenco"]))
            c["elenco"].append(novo_jogador(falta, rng.gauss(alvo - E["juvenil_gap"] + c["estrutura"], E["juvenil_dp"]), rng.randint(17, 19)))
        for p, n in XI.items():                                         # nunca ficar sem a posição
            while sum(j["pos"] == p for j in c["elenco"]) < n + 1:
                c["elenco"].append(novo_jogador(p, rng.gauss(alvo - 8, 3), rng.randint(22, 29)))
        while len(c["elenco"]) < E["elenco_min"]:
            c["elenco"].append(novo_jogador(rng.choice("DDMMA"), rng.gauss(alvo - 8, 3), rng.randint(22, 29)))
    return apos


def novas_stats():
    return dict(compras=0, vendas_forcadas=0, ajuste_folha=0, vendas_humano=0.0, lesoes=0, desfalques=[], cond=[], obras=0.0, estrutura=0.0)


def relatorio(semente, T):
    rng = random.Random(semente)
    clubes = criar(rng)
    print("Força média dos titulares por divisão (A / B / C / D):")
    print("  início: " + " / ".join(f"{st.mean(forca_xi(c) for c in clubes if c['div'] == d):.1f}" for d in range(4)))
    hist = {d: [] for d in range(4)}
    falidos, copas, semis, zeb, jad, les, desf, cond, sink = [], [], [], 0, 0, [], [], [], []
    for t in range(1, T + 1):
        stats = novas_stats()
        resumo, copa = temporada(rng, clubes, stats)
        copas.append(copa["campeao"]); semis += copa["semis"]; zeb += copa["zebras"]; jad += copa["jogos_ad"]
        les.append(stats["lesoes"] / 64); desf.append(st.mean(stats["desfalques"])); cond.append(st.mean(stats["cond"]))
        for d in range(4):
            cs = [c for c in clubes if c["div"] == d]
            res = [(c["saldo"] - c["saldo_ini"]) / c["rec"] for c in cs]
            hist[d].append(dict(rec=st.mean(c["rec"] for c in cs), folha=st.mean(c["folha_ano"] for c in cs), res=st.median(res),
                                bil=st.mean(c["bilheteria"] / c["rec"] for c in cs), tv=st.mean(c["tv"] / c["rec"] for c in cs),
                                pat=st.mean(c["patro"] / c["rec"] for c in cs), pre=st.mean(c["premio"] / c["rec"] for c in cs),
                                copa=st.mean(c["copa"] / c["rec"] for c in cs),
                                pts=(max(resumo[d][1][c["id"]] for c in cs), min(resumo[d][1][c["id"]] for c in cs)),
                                forca=st.mean(forca_xi(c) for c in cs)))
        falidos.append(sum(c["neg"] >= 12 for c in clubes))
        apos = virada(rng, clubes, resumo, stats)
        sink.append((stats["obras"] + stats["estrutura"]) / sum(c["rec"] for c in clubes))
        if t in (1, 5, 10, T):
            print(f"  T{t:>2}: " + " / ".join(f"{hist[d][-1]['forca']:.1f}" for d in range(4))
                  + f" | idade {st.mean(j['i'] for c in clubes for j in c['elenco']):.1f} | elenco {st.mean(len(c['elenco']) for c in clubes):.1f}"
                  + f" | compras {stats['compras']} | aposentados {apos} | 12+ semanas no vermelho: {falidos[-1]}")
    print("\nFinanças por divisão (média das temporadas):")
    for d in range(4):
        h = hist[d]
        m = lambda k: st.mean(x[k] for x in h)
        print(f"  Série {NOMES[d]}: receita {m('rec') / 1e6:5.1f}M | folha {m('folha') / m('rec'):.0%} | resultado mediano {m('res'):+.1%} | "
              f"bilheteria {m('bil'):.0%} TV {m('tv'):.0%} patrocínio {m('pat'):.0%} prêmios {m('pre'):.0%} copa {m('copa'):.1%} | "
              f"campeão {st.mean(x['pts'][0] for x in h):.0f} pts, lanterna {st.mean(x['pts'][1] for x in h):.0f}")
    print(f"\nClubes com 12+ semanas no vermelho por temporada: média {st.mean(falidos):.1f} de 64 (máximo {max(falidos)})")
    rec = {c["id"]: c["rec"] for c in clubes}
    mult = sorted(c["saldo"] / rec[c["id"]] for c in clubes)
    print(f"Caixa no fim, em múltiplos da receita anual: máximo {mult[-1]:.1f}×, mediana {st.median(mult):.2f}×, mínimo {mult[0]:.2f}×")
    print(f"Obras e estrutura absorvem {st.mean(sink):.1%} da receita total por temporada | maior estádio {max(c['cap'] for c in clubes):,.0f} lugares")
    print(f"\nCondição média dos titulares no apito inicial: {st.mean(cond):.0f}% | desfalques por time por jogo: {st.mean(desf):.2f} | lesões por clube por temporada: {st.mean(les):.1f}")
    print(f"Copa Nacional em {T} temporadas: campeões por divisão " + " ".join(f"{NOMES[d]}={copas.count(d)}" for d in range(4))
          + " | semifinalistas " + " ".join(f"{NOMES[d]}={semis.count(d) / max(1, len(semis)):.0%}" for d in range(4))
          + f" | time da Série D elimina um da Série A em {zeb / max(1, jad):.0%} dos confrontos ({jad} jogos)")


def teste_humano(T, sementes):
    print(f"Técnico humano assumindo o 8º clube da Série D, {T} temporadas, {len(sementes)} sementes por estratégia")
    for pol in (None, "veteranos", "formador"):
        chegou, divs, saldos, titulos, vendas = [], {3: [], 6: [], T: []}, [], 0, []
        for s in sementes:
            rng = random.Random(s)
            clubes = criar(rng)
            eu = [c for c in clubes if c["div"] == 3][7]
            eu["politica"] = pol
            primeira = None
            v = 0.0
            for t in range(1, T + 1):
                stats = novas_stats()
                resumo, _ = temporada(rng, clubes, stats)
                v += stats["vendas_humano"]
                if eu["div"] == 0 and eu["pos"] == 0:
                    titulos += 1
                virada(rng, clubes, resumo, stats)
                if eu["div"] == 0 and primeira is None:
                    primeira = t + 1
                if t in divs:
                    divs[t].append(eu["div"])
            chegou.append(primeira); saldos.append(eu["saldo"] / eu["rec"]); vendas.append(v / T / eu["rec"])
        ok = [x for x in chegou if x]
        nome = pol or "IA (referência)"
        print(f"  {nome:>16}: divisão média após 3 / 6 / {T} temporadas: " + " / ".join(f"{st.mean(divs[k]):.1f}" for k in divs)
              + f" (0 = Série A, 3 = Série D) | chegou à Série A em {len(ok)}/{len(sementes)} carreiras"
              + (f", na temporada {st.median(ok):.0f} (mediana)" if ok else "")
              + f" | títulos da Série A: {titulos} | caixa final {st.mean(saldos):.1f}× a receita | vendas à IA {st.mean(vendas):.0%} da receita/ano")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "humano":
        T = int(sys.argv[2]) if len(sys.argv) > 2 else 12
        n = int(sys.argv[3]) if len(sys.argv) > 3 else 5
        teste_humano(T, list(range(101, 101 + n)))
    else:
        relatorio(int(sys.argv[1]) if len(sys.argv) > 1 else 1998, int(sys.argv[2]) if len(sys.argv) > 2 else 20)
