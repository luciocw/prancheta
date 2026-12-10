import { hashTexto } from '../../data/escudo';

export type ResultadoGridiron = {
  mandante: string;
  visitante: string;
  pontosMandante: number;
  pontosVisitante: number;
};

export type LinhaGridiron = {
  timeId: string;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  pontosPro: number;
  pontosContra: number;
};

/** Aproveitamento: empate vale meia vitória (doc 04, seção 2). */
export const aproveitamento = (l: Pick<LinhaGridiron, 'jogos' | 'vitorias' | 'empates'>): number =>
  l.jogos === 0 ? 0 : (l.vitorias + l.empates / 2) / l.jogos;

const vazia = (timeId: string): LinhaGridiron => ({
  timeId,
  jogos: 0,
  vitorias: 0,
  empates: 0,
  derrotas: 0,
  pontosPro: 0,
  pontosContra: 0,
});

const somar = (l: LinhaGridiron, pro: number, contra: number): void => {
  l.jogos++;
  l.pontosPro += pro;
  l.pontosContra += contra;
  if (pro > contra) l.vitorias++;
  else if (pro < contra) l.derrotas++;
  else l.empates++;
};

export const acumularGridiron = (
  ids: readonly string[],
  resultados: readonly ResultadoGridiron[],
  filtro: (r: ResultadoGridiron) => boolean = () => true,
): Map<string, LinhaGridiron> => {
  const tabela = new Map(ids.map((id) => [id, vazia(id)]));
  for (const r of resultados) {
    if (!filtro(r)) continue;
    const m = tabela.get(r.mandante);
    const v = tabela.get(r.visitante);
    if (m !== undefined) somar(m, r.pontosMandante, r.pontosVisitante);
    if (v !== undefined) somar(v, r.pontosVisitante, r.pontosMandante);
  }
  return tabela;
};

/** Grupo de cada time para os desempates da Liga Nacional: divisão ("Americana Leste") e conferência. */
export type InfoDesempate = { divisao: string; conferencia: string };

const pctEntre = (
  id: string,
  resultados: readonly ResultadoGridiron[],
  adversarios: (outro: string) => boolean,
): number => {
  let j = 0;
  let pts = 0;
  for (const r of resultados) {
    const casa = r.mandante === id;
    if (!casa && r.visitante !== id) continue;
    const outro = casa ? r.visitante : r.mandante;
    if (!adversarios(outro)) continue;
    const pro = casa ? r.pontosMandante : r.pontosVisitante;
    const contra = casa ? r.pontosVisitante : r.pontosMandante;
    j++;
    pts += pro > contra ? 1 : pro === contra ? 0.5 : 0;
  }
  return j === 0 ? 0 : pts / j;
};

const adversariosDe = (id: string, resultados: readonly ResultadoGridiron[]): Set<string> => {
  const s = new Set<string>();
  for (const r of resultados) {
    if (r.mandante === id) s.add(r.visitante);
    else if (r.visitante === id) s.add(r.mandante);
  }
  return s;
};

const sorteio = (id: string, semente: number): number => hashTexto(`${String(semente)}:${id}`);

/**
 * Classificação por aproveitamento. Desempate simples: confronto direto entre os empatados,
 * saldo de pontos, pontos marcados e sorteio. Com `info`, usa a ordem oficial resumida da NFL
 * (doc 04, seção 2): confronto direto, campanha na divisão, adversários em comum, campanha na
 * conferência, força das vitórias, força da tabela, saldo de pontos e sorteio.
 */
export const classificarGridiron = (
  ids: readonly string[],
  resultados: readonly ResultadoGridiron[],
  opcoes: { info?: ReadonlyMap<string, InfoDesempate>; semente?: number } = {},
): LinhaGridiron[] => {
  const tabela = acumularGridiron(ids, resultados);
  const semente = opcoes.semente ?? 0;
  const info = opcoes.info;
  const geral = info === undefined ? tabela : acumularGridiron([...info.keys()], resultados);
  const pctGeral = (id: string): number => {
    const l = geral.get(id);
    return l === undefined ? 0 : aproveitamento(l);
  };
  const linhas = [...tabela.values()].sort((a, b) => aproveitamento(b) - aproveitamento(a));
  const final: LinhaGridiron[] = [];
  let i = 0;
  while (i < linhas.length) {
    const primeiro = linhas[i];
    if (primeiro === undefined) break;
    let k = i + 1;
    while (k < linhas.length) {
      const l = linhas[k];
      if (l === undefined || aproveitamento(l) !== aproveitamento(primeiro)) break;
      k++;
    }
    const bloco = linhas.slice(i, k);
    if (bloco.length > 1) {
      const empatados = new Set(bloco.map((l) => l.timeId));
      const chaves = new Map<string, number[]>();
      for (const l of bloco) {
        const id = l.timeId;
        const direto = pctEntre(id, resultados, (o) => empatados.has(o));
        const saldo = l.pontosPro - l.pontosContra;
        if (info === undefined) {
          chaves.set(id, [direto, saldo, l.pontosPro, sorteio(id, semente)]);
          continue;
        }
        const meu = info.get(id);
        const mesmaDivisao = bloco.every((x) => info.get(x.timeId)?.divisao === meu?.divisao);
        const divisao = mesmaDivisao
          ? pctEntre(id, resultados, (o) => info.get(o)?.divisao === meu?.divisao)
          : 0;
        const comuns = bloco
          .map((x) => adversariosDe(x.timeId, resultados))
          .reduce((a, b) => new Set([...a].filter((x) => b.has(x))));
        const emComum = pctEntre(id, resultados, (o) => comuns.has(o));
        const conferencia = pctEntre(
          id,
          resultados,
          (o) => info.get(o)?.conferencia === meu?.conferencia,
        );
        let forcaVitorias = 0;
        let forcaTabela = 0;
        let nv = 0;
        let nt = 0;
        for (const r of resultados) {
          const casa = r.mandante === id;
          if (!casa && r.visitante !== id) continue;
          const outro = casa ? r.visitante : r.mandante;
          forcaTabela += pctGeral(outro);
          nt++;
          if (
            (casa ? r.pontosMandante - r.pontosVisitante : r.pontosVisitante - r.pontosMandante) > 0
          ) {
            forcaVitorias += pctGeral(outro);
            nv++;
          }
        }
        chaves.set(id, [
          direto,
          divisao,
          emComum,
          conferencia,
          nv === 0 ? 0 : forcaVitorias / nv,
          nt === 0 ? 0 : forcaTabela / nt,
          saldo,
          sorteio(id, semente),
        ]);
      }
      bloco.sort((a, b) => {
        const ka = chaves.get(a.timeId) ?? [];
        const kb = chaves.get(b.timeId) ?? [];
        for (let x = 0; x < ka.length; x++) {
          const d = (kb[x] ?? 0) - (ka[x] ?? 0);
          if (d !== 0) return d;
        }
        return 0;
      });
    }
    final.push(...bloco);
    i = k;
  }
  return final;
};
