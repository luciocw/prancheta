"""Modo Clássico do futebol (docs/03): uma pirâmide única com times de todos os países misturados,
acesso e rebaixamento entre as divisões e uma grande copa com todos os clubes.

Uso: python3 classico_futebol.py [divisões] [temporadas] [semente]      → relatório (4 ou 8 divisões de 20 times)
     python3 classico_futebol.py carreira [divisões] [temporadas] [carreiras]
Reaproveita o motor de mundo_futebol.py: mesma economia, mesmo mercado, mesma carreira dos técnicos.
"""
import os
import random
import statistics as st
import sys

import mundo_futebol as m

FAIXAS = [(70, 86), (62, 76), (54, 68), (46, 60), (40, 52), (34, 46), (28, 40), (22, 34)]     # adotadas: divisões vizinhas se sobrepõem
FAIXAS_SEPARADAS = [(72, 86), (62, 72), (52, 62), (42, 52), (36, 44), (30, 38), (24, 32), (18, 26)]   # primeira versão, descartada: a subida ficava lenta demais
BASE = [(0, 1.0), (1, 1.0), (2, 1.0), (3, 1.0), (3, 0.6), (3, 0.4), (3, 0.25), (3, 0.15)]      # valores de TV e prêmio: base da Série A–D × riqueza


def configurar(divisoes):
    faixas = FAIXAS_SEPARADAS if os.environ.get("FAIXAS") == "separadas" else FAIXAS
    m.W["ligas"] = [("CL", i + 1, 20, faixas[i], BASE[i][0], BASE[i][1]) for i in range(divisoes)]
    m.W["continental"] = False
    m.W["sobem"] = int(os.environ.get("SOBEM", "3"))      # times que sobem e caem por divisão
    m.E["bonus_acesso"] *= float(os.environ.get("BONUS_X", "1"))        # prêmio de acesso multiplicado (opção de teste)
    m.E["prestigio_acesso"] += float(os.environ.get("PREST_MAIS", "0"))  # prestígio extra de quem sobe (opção de teste)
    m.E["semanas"] = 42                                   # 38 rodadas de liga
    m.E["rodadas"] = 38
    m.W["conf_ganho"] = 3.0 * 30 / 38                    # mesma paciência da diretoria com 38 rodadas em vez de 30
    slots = {4: [3, 8, 13, 18, 24, 30, 36], 8: [2, 6, 10, 15, 20, 25, 31, 37]}[divisoes]   # 80 → 64 → … ; 160 → 128 → …
    m.E["copa_semanas"] = slots
    m.E["copa_premios"] = [0, 120_000, 240_000, 480_000, 900_000, 1_800_000, 6_000_000]


def relatorio(divisoes, T, semente):
    configurar(divisoes)
    rng = random.Random(semente)
    ligas, clubes, tecnicos = m.criar(rng)
    classificados = {}
    ini = [st.mean(m.forca_xi(c) for c in l["clubes"]) for l in ligas]
    camp, copa, falidos, pts, dem = [], [], [], [], []
    div0 = {c["id"]: c["liga"]["nivel"] for c in clubes}
    subiu_caiu, promovidos = 0, 0
    recem = set()
    for t in range(T):
        stats = m.novas_stats()
        conts, cc = m.temporada(rng, ligas, clubes, tecnicos, classificados, stats)
        camp.append(ligas[0]["ordem"][0]["id"])
        copa.append(cc["CL"]["liga"]["nivel"] if cc.get("CL") else 0)
        falidos.append(sum(c["neg"] >= 12 for c in clubes))
        pts.append((ligas[0]["ordem"][0]["pts"], ligas[0]["ordem"][-1]["pts"]))
        subiu_caiu += sum(c["id"] in recem for l in ligas[:-1] for c in l["ordem"][-m.W["sobem"]:]); promovidos += len(recem)
        recem = {c["id"] for l in ligas[1:] for c in l["ordem"][:m.W["sobem"]]}
        classificados = m.virada(rng, ligas, clubes, tecnicos, conts, cc, stats)
        dem.append(stats["demissoes"])
    print(f"Modo Clássico: {divisoes} divisões de 20 times ({len(clubes)} clubes), {T} temporadas, 38 rodadas por temporada\n")
    print("Força média dos titulares por divisão, início → fim: " + " | ".join(f"{i + 1}ª {ini[i]:.0f}→{st.mean(m.forca_xi(c) for c in l['clubes']):.0f}" for i, l in enumerate(ligas)))
    print(f"1ª divisão: campeão com {st.mean(p[0] for p in pts):.0f} pontos de 114 em média, lanterna com {st.mean(p[1] for p in pts):.0f} | "
          f"{len(set(camp))} campeões diferentes, maior vencedor com {max(camp.count(c) for c in set(camp))} títulos")
    print("Grande copa: campeões por divisão " + " ".join(f"{i + 1}ª={copa.count(i + 1)}" for i in range(divisoes) if copa.count(i + 1)))
    mudou = sum(c["liga"]["nivel"] != div0[c["id"]] for c in clubes)
    print(f"Mobilidade: {mudou} de {len(clubes)} clubes terminam em divisão diferente da inicial | recém-promovido cai de volta no ano seguinte em {subiu_caiu / max(1, promovidos):.0%}")
    print(f"Finanças: {st.mean(falidos):.1f} clubes por temporada com 12+ semanas no vermelho | técnicos: {st.mean(dem) / len(clubes):.0%} dos clubes trocam por temporada")


def carreiras(divisoes, T, n):
    configurar(divisoes)
    print(f"Carreira no Modo Clássico ({divisoes} divisões), começando no 10º clube da última divisão, {T} temporadas, {n} carreiras por linha\n")
    for modo in ("fiel", "carreirista"):
        print(f"  Modo {modo}:")
        for hab in m.HABS:
            topo, titulo, copa_t, niveis10, niveisT, dems = [], [], [], [], [], []
            for s in range(701, 701 + n):
                rng = random.Random(s)
                ligas, clubes, tecnicos = m.criar(rng)
                classificados = {}
                c0 = ligas[-1]["clubes"][9]
                eu = c0["tec"]; eu.update(humano=True, modo=modo, rep=m.rep_alvo(c0), hab=hab)
                p_topo = p_tit = p_copa = None
                for t in range(1, T + 1):
                    stats = m.novas_stats()
                    conts, cc = m.temporada(rng, ligas, clubes, tecnicos, classificados, stats)
                    meu = eu["clube"]
                    if meu["liga"]["nivel"] == 1 and meu["pos"] == 0 and p_tit is None:
                        p_tit = t
                    if cc.get("CL") is meu and p_copa is None:
                        p_copa = t
                    classificados = m.virada(rng, ligas, clubes, tecnicos, conts, cc, stats)
                    m.recolocar_humano(rng, clubes, tecnicos, stats)
                    meu = eu["clube"]
                    if meu["liga"]["nivel"] == 1 and p_topo is None:
                        p_topo = t + 1
                    if t == 10:
                        niveis10.append(meu["liga"]["nivel"])
                niveisT.append(eu["clube"]["liga"]["nivel"])
                topo.append(p_topo); titulo.append(p_tit); copa_t.append(p_copa); dems.append(eu["demissoes"])
            med = lambda xs: (f"temporada {st.median([x for x in xs if x]):.0f}" if any(xs) else "—")
            ok = lambda xs: f"{sum(1 for x in xs if x)}/{n}"
            print(f"    habilidade +{hab:.0%}: chega à 1ª divisão {ok(topo)} ({med(topo)}) | campeão da 1ª divisão {ok(titulo)} ({med(titulo)}) | campeão da copa {ok(copa_t)} ({med(copa_t)}) | "
                  f"divisão média após 10 e {T} temporadas: {st.mean(niveis10):.1f} e {st.mean(niveisT):.1f} | demissões {st.mean(dems):.1f}")
        print()


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "carreira":
        carreiras(int(a[1]) if len(a) > 1 else 4, int(a[2]) if len(a) > 2 else 20, int(a[3]) if len(a) > 3 else 20)
    else:
        relatorio(int(a[0]) if a else 4, int(a[1]) if len(a) > 1 else 20, int(a[2]) if len(a) > 2 else 1998)
