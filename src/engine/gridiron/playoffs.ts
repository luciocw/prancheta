import type { FormatoDivisao } from './ligas';

export type FasePlayoff =
  | 'wildCard'
  | 'divisional'
  | 'semifinal'
  | 'quartas'
  | 'finalConferencia'
  | 'final'
  | 'decisaoAcesso';

export type Confronto = {
  casa: string;
  fora: string;
  neutro: boolean;
  fase: FasePlayoff;
  /** Conferência ou chave de origem (índice em `sementes`). */
  chave: number;
};

export type FaseJogada = { confrontos: readonly Confronto[]; vencedores: readonly string[] };

/**
 * Classificados de cada conferência ou grupo, na ordem de cabeça de chave.
 * Liga Nacional: [Americana 1–7, Nacional 1–7]. Tabela única: [1–4]. Conferências: [Norte, Sul].
 * Regionais: [Sul, Sudeste, Nordeste, Centro-Norte], um campeão cada.
 */
export type Sementes = readonly (readonly string[])[];

const pega = (lista: readonly string[], i: number): string => {
  const x = lista[i];
  if (x === undefined) throw new Error('playoff sem classificado suficiente');
  return x;
};

const posicao = (sementes: Sementes, id: string): number => {
  for (const g of sementes) {
    const i = g.indexOf(id);
    if (i >= 0) return i;
  }
  return 99;
};

/** Mando para o melhor cabeça de chave (no empate, o da primeira chave). */
const peloMelhor = (
  sementes: Sementes,
  a: string,
  b: string,
  fase: FasePlayoff,
  chave: number,
  neutro = false,
): Confronto =>
  posicao(sementes, b) < posicao(sementes, a)
    ? { casa: b, fora: a, neutro, fase, chave }
    : { casa: a, fora: b, neutro, fase, chave };

const vencedoresDa = (fase: FaseJogada | undefined, chave?: number): string[] => {
  if (fase === undefined) return [];
  return fase.confrontos.flatMap((c, i) => {
    const v = fase.vencedores[i];
    return v !== undefined && (chave === undefined || c.chave === chave) ? [v] : [];
  });
};

const ordenar = (sementes: Sementes, ids: readonly string[]): string[] =>
  [...ids].sort((a, b) => posicao(sementes, a) - posicao(sementes, b));

/** Semifinal 1×4 e 2×3 numa chave. */
const semifinais = (sementes: Sementes, chave: number): Confronto[] => {
  const s = sementes[chave] ?? [];
  return [
    peloMelhor(sementes, pega(s, 0), pega(s, 3), 'semifinal', chave),
    peloMelhor(sementes, pega(s, 1), pega(s, 2), 'semifinal', chave),
  ];
};

const finalEntre = (
  sementes: Sementes,
  ids: readonly string[],
  fase: FasePlayoff,
  chave: number,
  neutro: boolean,
): Confronto[] => [peloMelhor(sementes, pega(ids, 0), pega(ids, 1), fase, chave, neutro)];

/** Próxima fase do mata-mata, a partir das fases já jogadas; null quando acabou. */
export const proximaFase = (
  formato: FormatoDivisao,
  sementes: Sementes,
  fases: readonly FaseJogada[],
): Confronto[] | null => {
  const f = fases.length;
  const ultima = fases[f - 1];
  switch (formato.tipo) {
    case 'nacional': {
      if (f === 0) {
        return [0, 1].flatMap((c) => {
          const s = sementes[c] ?? [];
          return [
            peloMelhor(sementes, pega(s, 1), pega(s, 6), 'wildCard', c),
            peloMelhor(sementes, pega(s, 2), pega(s, 5), 'wildCard', c),
            peloMelhor(sementes, pega(s, 3), pega(s, 4), 'wildCard', c),
          ];
        });
      }
      if (f === 1) {
        return [0, 1].flatMap((c) => {
          const vivos = ordenar(sementes, [pega(sementes[c] ?? [], 0), ...vencedoresDa(ultima, c)]);
          return [
            peloMelhor(sementes, pega(vivos, 0), pega(vivos, 3), 'divisional', c),
            peloMelhor(sementes, pega(vivos, 1), pega(vivos, 2), 'divisional', c),
          ];
        });
      }
      if (f === 2)
        return [0, 1].flatMap((c) =>
          finalEntre(sementes, vencedoresDa(ultima, c), 'finalConferencia', c, false),
        );
      if (f === 3) return finalEntre(sementes, vencedoresDa(ultima), 'final', 0, true);
      return null;
    }
    case 'unicaMaisTres':
    case 'turno': {
      const finalistas = formato.tipo === 'turno' ? formato.finalistas : 4;
      if (finalistas === 2)
        return f === 0 ? finalEntre(sementes, sementes[0] ?? [], 'final', 0, false) : null;
      if (f === 0) return semifinais(sementes, 0);
      if (f === 1) return finalEntre(sementes, vencedoresDa(ultima), 'final', 0, true);
      return null;
    }
    case 'conferencias': {
      if (formato.decisao === 'campeaoSobe') return null;
      const n = sementes[0] ?? [];
      const s = sementes[1] ?? [];
      if (f === 0) {
        return [
          peloMelhor(sementes, pega(n, 0), pega(s, 3), 'quartas', 0),
          peloMelhor(sementes, pega(n, 1), pega(s, 2), 'quartas', 1),
          peloMelhor(sementes, pega(s, 0), pega(n, 3), 'quartas', 2),
          peloMelhor(sementes, pega(s, 1), pega(n, 2), 'quartas', 3),
        ];
      }
      if (f === 1) {
        const v = vencedoresDa(ultima);
        return [
          peloMelhor(sementes, pega(v, 0), pega(v, 3), 'semifinal', 0),
          peloMelhor(sementes, pega(v, 2), pega(v, 1), 'semifinal', 1),
        ];
      }
      if (f === 2) return finalEntre(sementes, vencedoresDa(ultima), 'final', 0, true);
      return null;
    }
    case 'conferenciasCruzadas': {
      if (formato.decisao === 'semifinais') {
        if (f === 0) return [...semifinais(sementes, 0), ...semifinais(sementes, 1)];
        if (f === 1)
          return [0, 1].flatMap((c) =>
            finalEntre(sementes, vencedoresDa(ultima, c), 'finalConferencia', c, false),
          );
        if (f === 2) return finalEntre(sementes, vencedoresDa(ultima), 'final', 0, true);
        return null;
      }
      if (f === 0)
        return [0, 1].flatMap((c) =>
          finalEntre(sementes, sementes[c] ?? [], 'finalConferencia', c, false),
        );
      if (f === 1) return finalEntre(sementes, vencedoresDa(ultima), 'final', 0, true);
      return null;
    }
    case 'regionais': {
      if (f > 0) return null;
      const campeao = (i: number): string => pega(sementes[i] ?? [], 0);
      return [
        { casa: campeao(0), fora: campeao(1), neutro: true, fase: 'decisaoAcesso', chave: 0 },
        { casa: campeao(2), fora: campeao(3), neutro: true, fase: 'decisaoAcesso', chave: 1 },
      ];
    }
  }
};

/** Quantos classificados cada chave precisa. */
export const classificadosPorChave = (formato: FormatoDivisao): number => {
  switch (formato.tipo) {
    case 'nacional':
      return 7;
    case 'unicaMaisTres':
      return 4;
    case 'turno':
      return formato.finalistas;
    case 'conferencias':
      return formato.decisao === 'quartas' ? 4 : 1;
    case 'conferenciasCruzadas':
      return formato.decisao === 'semifinais' ? 4 : 2;
    case 'regionais':
      return 1;
  }
};

/** Campeão e vice: vencedor e perdedor da fase "final" (null quando a divisão não decide título). */
export const desfecho = (
  fases: readonly FaseJogada[],
): { campeao: string | null; vice: string | null } => {
  for (const fase of fases) {
    const i = fase.confrontos.findIndex((c) => c.fase === 'final');
    const c = fase.confrontos[i];
    const v = fase.vencedores[i];
    if (c !== undefined && v !== undefined)
      return { campeao: v, vice: v === c.casa ? c.fora : c.casa };
  }
  return { campeao: null, vice: null };
};

/** Vencedores de uma fase pelo nome (ex.: os que ganharam a final de conferência). */
export const vencedoresDaFase = (fases: readonly FaseJogada[], nome: FasePlayoff): string[] =>
  fases
    .flatMap((fase) =>
      fase.confrontos.flatMap((c, i) => (c.fase === nome ? [fase.vencedores[i] ?? ''] : [])),
    )
    .filter((x) => x !== '');
