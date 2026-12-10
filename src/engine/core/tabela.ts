import { hashTexto } from '../../data/escudo';

export type LinhaTabela = {
  clubeId: string;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  pontos: number;
};

export type ResultadoJogo = {
  mandante: string;
  visitante: string;
  golsMandante: number;
  golsVisitante: number;
};

export const linhaVazia = (clubeId: string): LinhaTabela => ({
  clubeId,
  jogos: 0,
  vitorias: 0,
  empates: 0,
  derrotas: 0,
  golsPro: 0,
  golsContra: 0,
  pontos: 0,
});

export const saldo = (l: LinhaTabela): number => l.golsPro - l.golsContra;

const somar = (l: LinhaTabela, pro: number, contra: number): LinhaTabela => {
  const vitoria = pro > contra;
  const empate = pro === contra;
  return {
    ...l,
    jogos: l.jogos + 1,
    vitorias: l.vitorias + (vitoria ? 1 : 0),
    empates: l.empates + (empate ? 1 : 0),
    derrotas: l.derrotas + (!vitoria && !empate ? 1 : 0),
    golsPro: l.golsPro + pro,
    golsContra: l.golsContra + contra,
    pontos: l.pontos + (vitoria ? 3 : empate ? 1 : 0),
  };
};

/** Acumula resultados na tabela (vitória 3, empate 1). */
export const acumular = (
  ids: readonly string[],
  resultados: readonly ResultadoJogo[],
): Map<string, LinhaTabela> => {
  const tabela = new Map(ids.map((id) => [id, linhaVazia(id)]));
  for (const r of resultados) {
    const m = tabela.get(r.mandante);
    const v = tabela.get(r.visitante);
    if (m === undefined || v === undefined) continue;
    tabela.set(r.mandante, somar(m, r.golsMandante, r.golsVisitante));
    tabela.set(r.visitante, somar(v, r.golsVisitante, r.golsMandante));
  }
  return tabela;
};

const compararBasico = (a: LinhaTabela, b: LinhaTabela): number =>
  b.pontos - a.pontos || b.vitorias - a.vitorias || saldo(b) - saldo(a) || b.golsPro - a.golsPro;

/**
 * Classificação com os desempates do doc 03: pontos, vitórias, saldo, gols marcados,
 * confronto direto e sorteio. O sorteio é fixo para a mesma semente.
 */
export const classificar = (
  ids: readonly string[],
  resultados: readonly ResultadoJogo[],
  sementeSorteio = 0,
): LinhaTabela[] => {
  const tabela = acumular(ids, resultados);
  const linhas = [...tabela.values()].sort(compararBasico);
  const final: LinhaTabela[] = [];
  let i = 0;
  while (i < linhas.length) {
    const base = linhas[i];
    if (base === undefined) break;
    let j = i + 1;
    while (j < linhas.length) {
      const outra = linhas[j];
      if (outra === undefined || compararBasico(base, outra) !== 0) break;
      j++;
    }
    const empatados = linhas.slice(i, j);
    if (empatados.length > 1) {
      const grupo = new Set(empatados.map((l) => l.clubeId));
      const diretos = resultados.filter((r) => grupo.has(r.mandante) && grupo.has(r.visitante));
      const mini = acumular([...grupo], diretos);
      const sorteio = (id: string): number => hashTexto(`${sementeSorteio}:${id}`);
      empatados.sort((a, b) => {
        const ma = mini.get(a.clubeId) ?? linhaVazia(a.clubeId);
        const mb = mini.get(b.clubeId) ?? linhaVazia(b.clubeId);
        return compararBasico(ma, mb) || sorteio(a.clubeId) - sorteio(b.clubeId);
      });
    }
    final.push(...empatados);
    i = j;
  }
  return final;
};
