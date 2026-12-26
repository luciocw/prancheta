import { turnoEReturno } from '../../core/calendario';
import type { Rng } from '../../core/rng';
import { classificar, type LinhaTabela } from '../../core/tabela';
import { hashTexto } from '../../../data/escudo';
import type {
  CompeticaoCopa,
  Confronto,
  EtapaDaCopa,
  FaseDeCopa,
  GrupoDeCopa,
  PremiosDaCopa,
  TipoDeCopa,
} from '../jogo/tipos';
import type { PaisFutebol } from '../../../data/tipos';

/** Semanas das copas na temporada completa (doc 03, seções 4 e 7). */
export const SEMANAS_DAS_COPAS = {
  nacional: [4, 9, 15, 21, 27, 32],
  grande4: [4, 9, 14, 19, 25, 31, 37],
  grande8: [3, 7, 11, 16, 21, 26, 32, 38],
  /** Copas continentais do Modo Clássico, nas semanas que a Grande Copa deixa livres. */
  classicoContinental: [5, 8, 10, 13, 15, 18, 20, 23, 28, 30, 41],
  classicoIntercontinental: 42,
  gruposPrincipal: [6, 8, 11, 13, 16, 18],
  quartasPrincipal: [20, 23],
  semisPrincipal: [25, 28],
  finalPrincipal: 33,
  oitavasSegundo: [7, 10],
  quartasSegundo: [12, 14],
  semisSegundo: [17, 19],
  finalSegundo: 30,
  supercopa: 1,
  intercontinental: 34,
} as const;

/** Na temporada curta, as datas das copas nacionais caem na metade (arredondada). */
export const semanaCurta = (semana: number): number => Math.max(2, Math.round(semana / 2));

/** Prêmios da Copa Nacional e da Grande Copa por fase vencida (doc 03, seção 5). */
const PREMIOS_COPA = [0, 120_000, 240_000, 480_000, 900_000, 1_800_000, 6_000_000] as const;

const premioDaTabela = (i: number): number => PREMIOS_COPA[i] ?? 0;

const escalar = (p: PremiosDaCopa, fator: number): PremiosDaCopa => ({
  entrada: Math.round(p.entrada * fator),
  grupos: Math.round(p.grupos * fator),
  vencerFase: p.vencerFase.map((v) => Math.round(v * fator)),
  final: Math.round(p.final * fator),
  campeao: Math.round(p.campeao * fator),
});

const potenciaDe2 = (n: number): number => {
  let p = 1;
  while (p * 2 <= n) p *= 2;
  return p;
};

const confrontoNovo = (mandante: string, visitante: string): Confronto => ({
  mandante,
  visitante,
  placares: [],
  penaltis: null,
  vencedor: null,
});

/**
 * Fases do mata-mata para n clubes, na ordem de força (o primeiro é o mais forte).
 * Se n não é potência de 2, os mais fracos jogam uma fase preliminar e os outros
 * entram na fase seguinte (doc 03, seções 2 e 7).
 */
const fasesDoMataMata = (
  clubes: readonly string[],
  idaEVolta: (clubesNaFase: number) => boolean,
): FaseDeCopa[] => {
  const n = clubes.length;
  const pot = potenciaDe2(n);
  const fases: FaseDeCopa[] = [];
  const fase = (k: number, entram: string[], preliminar: boolean): FaseDeCopa => ({
    clubes: k,
    preliminar,
    idaEVolta: k > 2 && idaEVolta(k),
    neutro: k === 2,
    entram,
    confrontos: [],
  });
  if (pot !== n) {
    const jogam = 2 * (n - pot);
    fases.push(fase(jogam, clubes.slice(n - jogam), true));
    fases.push(fase(pot, clubes.slice(0, n - jogam), false));
  } else {
    fases.push(fase(n, [...clubes], false));
  }
  for (let k = pot / 2; k >= 2; k /= 2) fases.push(fase(k, [], false));
  return fases;
};

const etapasDasFases = (
  fases: readonly FaseDeCopa[],
  semanas: readonly number[],
  meio: boolean,
): EtapaDaCopa[] => {
  const etapas: EtapaDaCopa[] = [];
  let k = 0;
  fases.forEach((f, fase) => {
    const jogos: (0 | 1)[] = f.idaEVolta ? [0, 1] : [0];
    for (const jogo of jogos) {
      const semana = semanas[k] ?? (semanas[semanas.length - 1] ?? 1) + k;
      etapas.push({ tipo: 'fase', fase, jogo, semana, meio });
      k += 1;
    }
  });
  return etapas;
};

export type DivisaoDe = (clubeId: string) => number;

/**
 * Sorteio de uma fase: confrontos aleatórios. Nas duas primeiras fases das copas de todas as
 * divisões, o time de divisão mais baixa joga em casa.
 */
const sortearFase = (
  copa: CompeticaoCopa,
  f: number,
  vivos: readonly string[],
  rng: Rng,
  divisaoDe: DivisaoDe,
): CompeticaoCopa => {
  const fase = copa.fases[f];
  if (fase === undefined) return copa;
  const ordem = rng.embaralhar(vivos);
  const mandoPelaDivisao = (copa.copa === 'nacional' || copa.copa === 'grande') && f < 2;
  const confrontos: Confronto[] = [];
  for (let i = 0; i + 1 < ordem.length; i += 2) {
    const a = ordem[i] ?? '';
    const b = ordem[i + 1] ?? '';
    const da = divisaoDe(a);
    const db = divisaoDe(b);
    const [m, v] = mandoPelaDivisao && da !== db ? (da > db ? [a, b] : [b, a]) : [a, b];
    confrontos.push(confrontoNovo(m, v));
  }
  const fases = copa.fases.map((x, i) => (i === f ? { ...x, confrontos } : x));
  return { ...copa, fases };
};

type BaseDaCopa = {
  id: string;
  copa: TipoDeCopa;
  pais: PaisFutebol | null;
  /** Na ordem de força, o primeiro é o mais forte. */
  clubes: readonly string[];
  rng: Rng;
  divisaoDe: DivisaoDe;
  /** Multiplica os prêmios (riqueza do país, metade na temporada curta). */
  fator: number;
};

/** Copa Nacional ou Grande Copa: todos os clubes, jogo único, prêmios crescentes por fase. */
export const criarCopaDeTodos = (
  b: BaseDaCopa & { semanas: readonly number[] },
): CompeticaoCopa => {
  const fases = fasesDoMataMata(b.clubes, () => false);
  const n = fases.length;
  const desloca = Math.max(0, 6 - n);
  const premios: PremiosDaCopa = {
    entrada: 0,
    grupos: 0,
    vencerFase: fases.map((_, f) => premioDaTabela(Math.min(f + desloca + 1, 4))),
    final: premioDaTabela(5),
    campeao: premioDaTabela(6),
  };
  const semanas = b.semanas.slice(Math.max(0, b.semanas.length - n));
  const copa: CompeticaoCopa = {
    id: b.id,
    tipo: 'copa',
    copa: b.copa,
    pais: b.pais,
    grupos: [],
    fases,
    etapas: etapasDasFases(fases, semanas, true),
    premios: escalar(premios, b.fator),
    artilharia: {},
    campeao: null,
  };
  return sortearFase(copa, 0, fases[0]?.entram ?? [], b.rng, b.divisaoDe);
};

/** Jogo único entre dois clubes (Supercopa e Taça dos Dois Mundos). */
export const criarFinalUnica = (
  b: BaseDaCopa & { semana: number; premio: number },
): CompeticaoCopa => {
  const fase: FaseDeCopa = {
    clubes: 2,
    preliminar: false,
    idaEVolta: false,
    neutro: true,
    entram: [...b.clubes],
    confrontos: [],
  };
  const copa: CompeticaoCopa = {
    id: b.id,
    tipo: 'copa',
    copa: b.copa,
    pais: b.pais,
    grupos: [],
    fases: [fase],
    etapas: [{ tipo: 'fase', fase: 0, jogo: 0, semana: b.semana, meio: false }],
    premios: escalar(
      { entrada: 0, grupos: 0, vencerFase: [0], final: 0, campeao: b.premio },
      b.fator,
    ),
    artilharia: {},
    campeao: null,
  };
  return b.clubes.length === 2 ? sortearFase(copa, 0, b.clubes, b.rng, b.divisaoDe) : copa;
};

/** Copa continental principal: 4 grupos de 4, quartas e semifinais em ida e volta, final única. */
export const criarCopaComGrupos = (
  b: BaseDaCopa & {
    /** Seis datas de grupos, quartas (2), semifinais (2) e final. */
    semanas?: readonly number[];
  },
): CompeticaoCopa => {
  const ordem = b.rng.embaralhar(b.clubes.slice(0, 16));
  const grupos: GrupoDeCopa[] = [0, 1, 2, 3].map((g) => {
    const clubes = ordem.slice(g * 4, g * 4 + 4);
    return { clubes, rodadas: turnoEReturno(clubes), jogos: [] };
  });
  const fases: FaseDeCopa[] = [8, 4, 2].map((k) => ({
    clubes: k,
    preliminar: false,
    idaEVolta: k > 2,
    neutro: k === 2,
    entram: [],
    confrontos: [],
  }));
  const s = SEMANAS_DAS_COPAS;
  const semanas = b.semanas ?? [
    ...s.gruposPrincipal,
    ...s.quartasPrincipal,
    ...s.semisPrincipal,
    s.finalPrincipal,
  ];
  const etapas: EtapaDaCopa[] = [
    ...semanas.slice(0, 6).map((semana, rodada): EtapaDaCopa => ({
      tipo: 'grupo',
      rodada,
      semana,
      meio: true,
    })),
    ...etapasDasFases(fases, semanas.slice(6), true),
  ];
  return {
    id: b.id,
    tipo: 'copa',
    copa: b.copa,
    pais: null,
    grupos,
    fases,
    etapas,
    premios: escalar(
      {
        entrada: 1_500_000,
        grupos: 1_500_000,
        vencerFase: [2_500_000, 0, 0],
        final: 4_000_000,
        campeao: 10_500_000,
      },
      b.fator,
    ),
    artilharia: {},
    campeao: null,
  };
};

/** Segundo escalão continental: 16 clubes em mata-mata de ida e volta, final única. */
export const criarCopaSegundoEscalao = (b: BaseDaCopa): CompeticaoCopa => {
  const fases = fasesDoMataMata(b.clubes.slice(0, 16), () => true);
  const s = SEMANAS_DAS_COPAS;
  const copa: CompeticaoCopa = {
    id: b.id,
    tipo: 'copa',
    copa: b.copa,
    pais: null,
    grupos: [],
    fases,
    etapas: etapasDasFases(
      fases,
      [...s.oitavasSegundo, ...s.quartasSegundo, ...s.semisSegundo, s.finalSegundo],
      true,
    ),
    premios: escalar(
      {
        entrada: 500_000,
        grupos: 0,
        vencerFase: [500_000, 1_000_000, 0, 0],
        final: 1_500_000,
        campeao: 2_500_000,
      },
      b.fator,
    ),
    artilharia: {},
    campeao: null,
  };
  return sortearFase(copa, 0, fases[0]?.entram ?? [], b.rng, b.divisaoDe);
};

/** Um jogo de uma data da copa, com o que é preciso para jogá-lo e registrá-lo. */
export type JogoDaCopa = {
  mandante: string;
  visitante: string;
  neutro: boolean;
  mataMata: boolean;
  /** Gols da ida, do ponto de vista deste jogo (só no jogo de volta). */
  agregado: readonly [number, number] | null;
  ref: { tipo: 'grupo'; grupo: number } | { tipo: 'confronto'; i: number };
};

export const jogosDaEtapa = (copa: CompeticaoCopa, etapa: number): JogoDaCopa[] => {
  const e = copa.etapas[etapa];
  if (e === undefined) return [];
  if (e.tipo === 'grupo') {
    return copa.grupos.flatMap((g, grupo) =>
      (g.rodadas[e.rodada] ?? []).map((j): JogoDaCopa => ({
        mandante: j.mandante,
        visitante: j.visitante,
        neutro: false,
        mataMata: false,
        agregado: null,
        ref: { tipo: 'grupo', grupo },
      })),
    );
  }
  const fase = copa.fases[e.fase];
  if (fase === undefined) return [];
  return fase.confrontos.flatMap((c, i): JogoDaCopa[] => {
    if (c.vencedor !== null) return [];
    if (!fase.idaEVolta)
      return [
        {
          mandante: c.mandante,
          visitante: c.visitante,
          neutro: fase.neutro,
          mataMata: true,
          agregado: null,
          ref: { tipo: 'confronto', i },
        },
      ];
    if (e.jogo === 0)
      return [
        {
          mandante: c.mandante,
          visitante: c.visitante,
          neutro: false,
          mataMata: false,
          agregado: null,
          ref: { tipo: 'confronto', i },
        },
      ];
    const ida = c.placares[0] ?? [0, 0];
    return [
      {
        mandante: c.visitante,
        visitante: c.mandante,
        neutro: false,
        mataMata: true,
        agregado: [ida[1], ida[0]],
        ref: { tipo: 'confronto', i },
      },
    ];
  });
};

export type PlacarDaCopa = {
  gols: readonly [number, number];
  penaltis: readonly [number, number] | null;
};

/** Registra o resultado de um jogo da etapa (placar do ponto de vista do mandante do jogo). */
export const registrarNaCopa = (
  copa: CompeticaoCopa,
  etapa: number,
  jogo: JogoDaCopa,
  r: PlacarDaCopa,
): CompeticaoCopa => {
  const e = copa.etapas[etapa];
  if (e === undefined) return copa;
  if (jogo.ref.tipo === 'grupo') {
    const g = jogo.ref.grupo;
    const rodada = e.tipo === 'grupo' ? e.rodada : 0;
    const grupos = copa.grupos.map((x, i) =>
      i === g
        ? {
            ...x,
            jogos: [
              ...x.jogos,
              {
                rodada,
                mandante: jogo.mandante,
                visitante: jogo.visitante,
                golsMandante: r.gols[0],
                golsVisitante: r.gols[1],
              },
            ],
          }
        : x,
    );
    return { ...copa, grupos };
  }
  if (e.tipo !== 'fase') return copa;
  const i = jogo.ref.i;
  const fase = copa.fases[e.fase];
  if (fase === undefined) return copa;
  const invertido = jogo.mandante !== fase.confrontos[i]?.mandante;
  const placar: readonly [number, number] = invertido ? [r.gols[1], r.gols[0]] : r.gols;
  const penaltis: readonly [number, number] | null =
    r.penaltis === null ? null : invertido ? [r.penaltis[1], r.penaltis[0]] : r.penaltis;
  const ultimo = !fase.idaEVolta || e.jogo === 1;
  const confrontos = fase.confrontos.map((c, k): Confronto => {
    if (k !== i) return c;
    const placares = [...c.placares, placar];
    if (!ultimo) return { ...c, placares };
    const soma = placares.reduce<[number, number]>((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]);
    const venceMandante =
      soma[0] !== soma[1] ? soma[0] > soma[1] : penaltis !== null && penaltis[0] > penaltis[1];
    return {
      ...c,
      placares,
      penaltis,
      vencedor: venceMandante ? c.mandante : c.visitante,
    };
  });
  return {
    ...copa,
    fases: copa.fases.map((x, k) => (k === e.fase ? { ...x, confrontos } : x)),
  };
};

export const tabelaDoGrupo = (copa: CompeticaoCopa, g: GrupoDeCopa): LinhaTabela[] =>
  classificar(g.clubes, g.jogos, hashTexto(`${copa.id}:${g.clubes.join()}`));

export type Premiacao = Map<string, number>;

const pagar = (p: Premiacao, id: string, valor: number): void => {
  if (valor > 0) p.set(id, (p.get(id) ?? 0) + valor);
};

/** Clubes que jogam a etapa (para o prêmio de participação, pago no primeiro jogo). */
const clubesDaEtapa = (copa: CompeticaoCopa, etapa: number): string[] =>
  jogosDaEtapa(copa, etapa).flatMap((j) => [j.mandante, j.visitante]);

/** Prêmio de participação, pago na primeira data da copa. */
export const premiosDeEntrada = (copa: CompeticaoCopa, etapa: number): Premiacao => {
  const p: Premiacao = new Map();
  if (etapa !== 0 || copa.premios.entrada <= 0) return p;
  for (const id of clubesDaEtapa(copa, 0)) pagar(p, id, copa.premios.entrada);
  return p;
};

/**
 * Depois de jogada a etapa: classifica os grupos, sorteia a fase seguinte ou define o campeão.
 * Devolve a copa e os prêmios ganhos.
 */
export const depoisDaEtapa = (
  copa0: CompeticaoCopa,
  etapa: number,
  rng: Rng,
  divisaoDe: DivisaoDe,
): { copa: CompeticaoCopa; premios: Premiacao } => {
  const premios: Premiacao = new Map();
  const e = copa0.etapas[etapa];
  if (e === undefined) return { copa: copa0, premios };
  if (e.tipo === 'grupo') {
    const ultimaDosGrupos = !copa0.etapas.some((x, i) => i > etapa && x.tipo === 'grupo');
    if (!ultimaDosGrupos) return { copa: copa0, premios };
    const tabelas = copa0.grupos.map((g) => tabelaDoGrupo(copa0, g).map((l) => l.clubeId));
    const primeiro = (g: number): string => tabelas[g]?.[0] ?? '';
    const segundo = (g: number): string => tabelas[g]?.[1] ?? '';
    // O primeiro de cada grupo decide em casa, contra o segundo de outro grupo.
    const confrontos = [
      confrontoNovo(segundo(1), primeiro(0)),
      confrontoNovo(segundo(0), primeiro(1)),
      confrontoNovo(segundo(3), primeiro(2)),
      confrontoNovo(segundo(2), primeiro(3)),
    ];
    for (const c of confrontos) {
      pagar(premios, c.mandante, copa0.premios.grupos);
      pagar(premios, c.visitante, copa0.premios.grupos);
    }
    const fases = copa0.fases.map((f, i) => (i === 0 ? { ...f, confrontos } : f));
    return { copa: { ...copa0, fases }, premios };
  }
  const fase = copa0.fases[e.fase];
  if (fase === undefined) return { copa: copa0, premios };
  const decidida = fase.confrontos.length > 0 && fase.confrontos.every((c) => c.vencedor !== null);
  if (!decidida) return { copa: copa0, premios };
  const vencedores = fase.confrontos.map((c) => c.vencedor ?? '');
  if (fase.clubes === 2) {
    const campeao = vencedores[0] ?? null;
    if (campeao !== null) pagar(premios, campeao, copa0.premios.campeao);
    return { copa: { ...copa0, campeao }, premios };
  }
  const proxima = copa0.fases[e.fase + 1];
  for (const id of vencedores) {
    pagar(premios, id, copa0.premios.vencerFase[e.fase] ?? 0);
    if (proxima?.clubes === 2) pagar(premios, id, copa0.premios.final);
  }
  if (proxima === undefined) return { copa: copa0, premios };
  return {
    copa: sortearFase(copa0, e.fase + 1, [...proxima.entram, ...vencedores], rng, divisaoDe),
    premios,
  };
};

/** Inscreve um clube numa final ainda sem adversários (Taça dos Dois Mundos). */
export const inscreverNaFinal = (
  copa: CompeticaoCopa,
  clubeId: string,
  rng: Rng,
  divisaoDe: DivisaoDe,
): CompeticaoCopa => {
  const fase = copa.fases[0];
  if (fase === undefined || fase.entram.includes(clubeId) || fase.entram.length >= 2) return copa;
  const entram = [...fase.entram, clubeId];
  const comClube = { ...copa, fases: [{ ...fase, entram }, ...copa.fases.slice(1)] };
  return entram.length === 2 ? sortearFase(comClube, 0, entram, rng, divisaoDe) : comClube;
};

/** Até onde o clube chegou: índice da última fase que disputou (−1 se caiu nos grupos ou não jogou). */
export const faseAlcancada = (copa: CompeticaoCopa, clubeId: string): number => {
  let alcancada = -1;
  copa.fases.forEach((f, i) => {
    if (f.confrontos.some((c) => c.mandante === clubeId || c.visitante === clubeId)) alcancada = i;
  });
  return alcancada;
};

export const clubesDaCopa = (copa: CompeticaoCopa): string[] => {
  const ids = new Set<string>();
  for (const g of copa.grupos) for (const c of g.clubes) ids.add(c);
  for (const f of copa.fases) {
    for (const c of f.entram) ids.add(c);
    for (const c of f.confrontos) {
      ids.add(c.mandante);
      ids.add(c.visitante);
    }
  }
  return [...ids];
};
