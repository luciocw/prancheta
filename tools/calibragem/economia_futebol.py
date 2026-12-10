"""Simulação de várias temporadas do futebol com elenco individual:
finanças, mercado, evolução, aposentadoria e juvenis (docs/02, seções 2, 5 e 6).

Uso: python3 tools/calibragem/economia_futebol.py [semente] [temporadas]
Modelo: as 4 divisões do Brasil (64 clubes), todos dirigidos pela IA.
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
    tv_jogo=[1_200_000, 230_000, 80_000, 42_000],             # cota por jogo em casa
    patrocinio=0.55,                                        # fração da folha de referência do clube, por semana
    cap_base=3000, cap_ref=40, cap_cresc=1.08, cap_max=75_000,
    operacional=0.30,                                       # comissão, base, viagens e impostos, como fração da receita semanal estimada
    venda_exterior=0.6,                                     # fração do valor obtida numa venda de emergência
    manutencao=1.2,                                         # $ por lugar por semana
    premio_campeao=[12_000_000, 3_000_000, 900_000, 300_000],
    juros=0.004,
    semanas=34, rodadas=30,
    teto_folha=0.65,                                        # folha máxima como fração da receita semanal estimada
    juvenis=2, juvenil_gap=15, juvenil_dp=4,
    elenco_min=20, elenco_max=26,
)
PLANO = {"G": 3, "D": 7, "M": 7, "A": 5}
XI = {"G": 1, "D": 4, "M": 4, "A": 2}


def salario(f):
    return E["sal_base"] * E["sal_cresc"] ** (f - E["sal_ref"])


def fator_idade(i):
    for lim, v in ((21, 1.25), (23, 1.15), (27, 1.0), (29, 0.8), (31, 0.55), (33, 0.30)):
        if i <= lim:
            return v
    return 0.12


def valor(j):
    return salario(j["f"]) * E["valor_semanas"] * fator_idade(j["i"])


def novo_jogador(rng, pos, f, idade):
    return dict(pos=pos, f=max(1, min(99, round(f))), i=idade)


def titulares(clube):
    xi = {}
    for pos, n in XI.items():
        xi[pos] = sorted((j for j in clube["elenco"] if j["pos"] == pos), key=lambda j: -j["f"])[:n]
    return xi


def setores(clube):
    xi = titulares(clube)
    med = lambda l: sum(j["f"] for j in l) / len(l) if l else 20
    return dict(GOL=med(xi["G"]), DEF=med(xi["D"]), MEI=med(xi["M"]), ATA=med(xi["A"]))


def forca_xi(clube):
    xi = titulares(clube)
    js = [j for l in xi.values() for j in l]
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
                    tit = k < XI[p]
                    idade = rng.randint(18, 34)
                    f = rng.gauss(alvo - (0 if tit else 7), 3.5) - max(0, 22 - idade) * 1.5
                    elenco.append(novo_jogador(rng, p, f, idade))
            c = dict(id=len(clubes), div=div, prest=alvo, elenco=elenco, cap=capacidade(alvo))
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


def mercado(rng, clubes, stats):
    oferta = []
    for c in clubes:                                                    # controle de folha: vende reservas caras para fora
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
                c["elenco"].append(novo_jogador(rng, j["pos"], rng.gauss(nivel, 3), rng.randint(22, 29)))
            stats["ajuste_folha"] += 1
    for c in clubes:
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
            j = novo_jogador(rng, rng.choice("GDDDMMMAA"), rng.uniform(fmin - 2, fmax), rng.randint(21, 30))
            oferta.append((j, None))
    for c in sorted(clubes, key=lambda c: -c["saldo"]):
        for _ in range(3):
            reserva = folha(c) * 4
            verba = (c["saldo"] - reserva) * 0.6
            if verba <= 0 or len(c["elenco"]) >= 28:
                break
            xi = titulares(c)
            pos = min(XI, key=lambda p: sum(j["f"] for j in xi[p]) / max(1, len(xi[p])))
            pior = min((j["f"] for j in xi[pos]), default=0)
            folga = E["teto_folha"] * receita_semanal_estimada(c) - folha(c)
            cands = [(j, d) for j, d in oferta if d is not c and j["pos"] == pos and j["f"] > pior + 1
                     and valor(j) * 1.1 <= verba and salario(j["f"]) <= folga]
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
            oferta = [(x, d) for x, d in oferta if x is not j]
            stats["compras"] += 1
            stats["gasto"] += preco
    for j, dono in oferta:                                             # quem não vendeu
        if dono is None or j not in dono["elenco"]:
            continue
        if dono["saldo"] < 0 and len(dono["elenco"]) > E["elenco_min"]:
            dono["saldo"] += valor(j) * E["venda_exterior"]                             # venda para o exterior com desconto
            dono["elenco"].remove(j)
            stats["vendas_forcadas"] += 1
        elif len(dono["elenco"]) > E["elenco_max"]:
            dono["saldo"] -= salario(j["f"]) * 4                        # dispensa com multa
            dono["elenco"].remove(j)


def temporada(rng, clubes, stats):
    mercado(rng, clubes, stats)
    resumo = {}
    for div in range(4):
        cs = [c for c in clubes if c["div"] == div]
        pts = {c["id"]: 0 for c in cs}
        sg = {c["id"]: 0 for c in cs}
        for c in cs:
            c.update(rec=0.0, desp=0.0, neg=0, bilheteria=0.0, tv=0.0, patro=0.0, saldo_ini=c["saldo"], publico=[])
        tabela = rodizio(16)
        if True:
            base = {c["id"]: setores(c) for c in cs}
        for semana in range(E["semanas"]):
            if semana == 17:
                mercado(rng, cs, stats)
                base = {c["id"]: setores(c) for c in cs}
            for c in cs:                                                # custos e patrocínio semanais
                f = folha(c)
                pat = E["patrocinio"] * folha_ref(c["prest"])
                juros = -c["saldo"] * E["juros"] if c["saldo"] < 0 else 0
                man = c["cap"] * E["manutencao"] + E["operacional"] * receita_semanal_estimada(c)
                c["saldo"] += pat - f - man - juros
                c["rec"] += pat; c["patro"] += pat; c["desp"] += f + man + juros
                c["folha_ano"] = c.get("folha_ano", 0) + f
            r = semana - 2
            if 0 <= r < E["rodadas"]:
                ordem = sorted(cs, key=lambda c: (-pts[c["id"]], -sg[c["id"]]))
                rank = {c["id"]: i for i, c in enumerate(ordem)}
                for ia, ib in tabela[r]:
                    a, b = cs[ia], cs[ib]
                    gols, _, _ = motor.partida(rng, base[a["id"]], base[b["id"]])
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
            for c in cs:
                c["neg"] += c["saldo"] < 0
        ordem = sorted(cs, key=lambda c: (-pts[c["id"]], -sg[c["id"]]))
        for i, c in enumerate(ordem):
            premio = E["premio_campeao"][div] * (1 - 0.85 * i / 15)
            if div > 0 and i < 3:
                premio += E["premio_campeao"][div] * 0.5
            c["saldo"] += premio; c["rec"] += premio; c["premio"] = premio
            c["pos"] = i
        resumo[div] = (ordem, pts)
    return resumo


def virada(rng, clubes, resumo):
    for div in range(4):                                                # prestígio segue o desempenho
        ordem, _ = resumo[div]
        fmin, fmax = E["faixas"][div]
        for i, c in enumerate(ordem):
            c["prest"] = 0.7 * c["prest"] + 0.3 * motor.forca_media(i, 16, fmin, fmax)
    for div in range(3):                                                # acesso e rebaixamento
        for c in resumo[div][0][-3:]:
            c["div"] = div + 1
        for c in resumo[div + 1][0][:3]:
            c["div"] = div
    apos = 0
    for c in clubes:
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
            c["elenco"].append(novo_jogador(rng, falta, rng.gauss(alvo - E["juvenil_gap"], E["juvenil_dp"]), rng.randint(17, 19)))
        for p, n in XI.items():                                         # nunca ficar sem a posição
            while sum(j["pos"] == p for j in c["elenco"]) < n + 1:
                c["elenco"].append(novo_jogador(rng, p, rng.gauss(alvo - 8, 3), rng.randint(22, 29)))
        while len(c["elenco"]) < E["elenco_min"]:
            c["elenco"].append(novo_jogador(rng, rng.choice("DDMMA"), rng.gauss(alvo - 8, 3), rng.randint(22, 29)))
        c["cap"] = max(c["cap"], capacidade(c["prest"])) if c["saldo"] > 0 else c["cap"]
    return apos


def main():
    rng = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1998)
    T = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    clubes = criar(rng)
    nomes = ["A", "B", "C", "D"]
    print("Força média dos titulares por divisão (A / B / C / D), idade média do elenco e tamanho do elenco:")
    print("  início: " + " / ".join(f"{st.mean(forca_xi(c) for c in clubes if c['div'] == d):.1f}" for d in range(4)))
    hist = {d: [] for d in range(4)}
    falidos = []
    for t in range(1, T + 1):
        stats = dict(compras=0, gasto=0.0, vendas_forcadas=0, ajuste_folha=0)
        resumo = temporada(rng, clubes, stats)
        for d in range(4):
            cs = [c for c in clubes if c["div"] == d]
            hist[d].append(dict(
                rec=st.mean(c["rec"] for c in cs), folha=st.mean(c["folha_ano"] for c in cs),
                res=st.median((c["saldo"] - c["saldo_ini"]) / c["rec"] for c in cs),
                res_min=min((c["saldo"] - c["saldo_ini"]) / c["rec"] for c in cs),
                res_max=max((c["saldo"] - c["saldo_ini"]) / c["rec"] for c in cs),
                bil=st.mean(c["bilheteria"] / c["rec"] for c in cs), tv=st.mean(c["tv"] / c["rec"] for c in cs),
                pat=st.mean(c["patro"] / c["rec"] for c in cs), pre=st.mean(c["premio"] / c["rec"] for c in cs),
                ocup=st.mean(st.mean(c["publico"]) for c in cs), pts=(max(resumo[d][1].values()), min(resumo[d][1].values())),
                neg12=sum(c["neg"] >= 12 for c in cs), forca=st.mean(forca_xi(c) for c in cs)))
        falidos.append(sum(c["neg"] >= 12 for c in clubes))
        for c in clubes:
            c["folha_ano"] = 0
        apos = virada(rng, clubes, resumo)
        print(f"  T{t:>2}: " + " / ".join(f"{hist[d][-1]['forca']:.1f}" for d in range(4))
              + f" | idade {st.mean(j['i'] for c in clubes for j in c['elenco']):.1f} | elenco {st.mean(len(c['elenco']) for c in clubes):.1f}"
              + f" | compras {stats['compras']} | vendas forçadas {stats['vendas_forcadas']} | vendas p/ ajustar folha {stats['ajuste_folha']} | aposentados {apos} | 12+ semanas no vermelho: {falidos[-1]}")
    print("\nFinanças por divisão (média das temporadas):")
    for d in range(4):
        h = hist[d]
        m = lambda k: st.mean(x[k] for x in h)
        print(f"  Série {nomes[d]}: receita {m('rec') / 1e6:6.1f}M | folha {m('folha') / m('rec'):.0%} da receita | resultado mediano {m('res'):+.1%} "
              f"(pior clube {min(x['res_min'] for x in h):+.0%}, melhor {max(x['res_max'] for x in h):+.0%}) | "
              f"bilheteria {m('bil'):.0%} TV {m('tv'):.0%} patrocínio {m('pat'):.0%} prêmios {m('pre'):.0%} | ocupação {m('ocup'):.0%} | "
              f"campeão {st.mean(x['pts'][0] for x in h):.0f} pts, lanterna {st.mean(x['pts'][1] for x in h):.0f}")
    print(f"\nClubes com 12+ semanas no vermelho por temporada: média {st.mean(falidos):.1f} de 64 (máximo {max(falidos)})")
    ricos = sorted(clubes, key=lambda c: -c["saldo"])
    pior = ricos[-1]
    print(f"Mais endividado: Série {nomes[pior['div']]}, prestígio {pior['prest']:.0f}, Força {forca_xi(pior):.0f}, elenco {len(pior['elenco'])}, folha/receita {folha(pior) / receita_semanal_estimada(pior):.0%}")
    print(f"Saldo final: mais rico {ricos[0]['saldo'] / 1e6:.0f}M (Série {nomes[ricos[0]['div']]}), mediana {st.median(c['saldo'] for c in clubes) / 1e6:.1f}M, "
          f"mais pobre {ricos[-1]['saldo'] / 1e6:.1f}M")


if __name__ == "__main__":
    main()
