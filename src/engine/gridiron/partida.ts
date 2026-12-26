import type { Rng } from '../core/rng';
import { ARRISCA_QUARTA, EFEITO_DEFESA, FRACAO_PASSE, GRIDIRON as G, RELOGIO } from './parametros';
import type { PlanoDeJogo, Prorrogacao, Unidades } from './tipos';
import { PLANO_PADRAO } from './tipos';

export type Lado = 0 | 1;

export type ResultadoCampanha = 'td' | 'fg' | 'fgErrado' | 'turnover' | 'downs' | 'punt' | 'tempo';

/** Uma campanha encerrada: alimenta o relato da rodada ao vivo ("TD de 34 jardas", "Field goal de 41"). */
export type EventoGridiron = {
  /** Segundos de jogo corridos no fim da campanha (prorrogação conta depois de 3600). */
  segundo: number;
  lado: Lado;
  tipo: ResultadoCampanha;
  /** TD: jardas da jogada final; field goal: distância do chute; demais: 0. */
  jardas: number;
  /** Só para TD: o ponto extra entrou. */
  pontoExtra: boolean;
  /** Jarda do ataque (0 = a própria end zone, 100 = a do adversário) no começo e no fim da campanha. */
  de: number;
  ate: number;
  /** Jardas ganhas pelo ar e pelo chão na campanha. */
  passe: number;
  corrida: number;
  /** A última jogada foi um passe. */
  aereo: boolean;
  placar: readonly [number, number];
};

export type EstatisticasGridiron = {
  td: number;
  fg: number;
  turnovers: number;
  punts: number;
  campanhas: number;
};

export type PartidaGridiron = {
  placar: readonly [number, number];
  estatisticas: readonly [EstatisticasGridiron, EstatisticasGridiron];
  prorrogacao: boolean;
  eventos: readonly EventoGridiron[];
};

export type OpcoesPartidaGridiron = {
  planos?: readonly [PlanoDeJogo, PlanoDeJogo];
  /** O lado 0 joga em casa (×1,02). Falso em campo neutro. */
  mando?: boolean;
  prorrogacao?: Prorrogacao;
};

/** Modo de jogo da campanha: normal; um field goal basta; só touchdown serve; prorrogação. */
type Modo = 0 | 1 | 2 | 3;

/** `ate`: jarda (do ataque) em que a campanha terminou. */
type Campanha = {
  res: ResultadoCampanha;
  segundos: number;
  proxima: number;
  jardas: number;
  ate: number;
  passe: number;
  corrida: number;
  aereo: boolean;
};

/** O desfecho da campanha, antes de somar as jardas. */
type Desfecho = Omit<Campanha, 'passe' | 'corrida' | 'aereo'>;

type Lances = {
  passe: number;
  arrisca: number;
  relogio: number;
};

type Efetivas = Unidades & { longasSofridas: number };

const lancesDoPlano = (p: PlanoDeJogo): Lances => ({
  passe: FRACAO_PASSE[p.ataque],
  arrisca: ARRISCA_QUARTA[p.quarta],
  relogio: RELOGIO[p.ritmo],
});

const efetivas = (u: Unidades, plano: PlanoDeJogo, casa: boolean): Efetivas => {
  const m = casa ? G.mando : 1;
  const d = EFEITO_DEFESA[plano.defesa];
  return {
    passe: u.passe * m,
    corrida: u.corrida * m,
    defPasse: u.defPasse * m * d.passe,
    defCorrida: u.defCorrida * m * d.corrida,
    k: u.k,
    p: u.p,
    longasSofridas: d.longas,
  };
};

/** Chance de acerto do field goal: 97% até 30 jardas, −1,68 ponto por jarda, piso de 35%, ajustada pelo chutador. */
export const chanceFieldGoal = (distancia: number, forcaK: number): number => {
  const base = distancia <= 30 ? 0.97 : Math.max(0.35, 0.97 - (distancia - 30) * 0.0168);
  return Math.min(0.99, base * (0.92 + (0.16 * forcaK) / 100));
};

const limitar = (x: number, min: number, max: number): number => Math.max(min, Math.min(max, x));

const chute = (rng: Rng, of: Efetivas, jarda: number, segundos: number): Desfecho => {
  const distancia = 100 - jarda + 17;
  if (rng.chance(chanceFieldGoal(distancia, of.k))) {
    return { res: 'fg', segundos, proxima: G.jardaInicial, jardas: distancia, ate: jarda };
  }
  return {
    res: 'fgErrado',
    segundos,
    proxima: Math.max(20, 100 - jarda + 7),
    jardas: distancia,
    ate: jarda,
  };
};

/** Uma campanha, série a série (doc 04, seção 5.2). */
const campanha = (
  rng: Rng,
  of: Efetivas,
  df: Efetivas,
  lances: Lances,
  inicio: number,
  modo: Modo,
): Campanha => {
  let jarda = inicio;
  let segundos = 0;
  let aereo = false;
  const jardas = { passe: 0, corrida: 0 };
  const avancar = (n: number): void => {
    // A última jogada só ganha até a end zone.
    jardas[aereo ? 'passe' : 'corrida'] += Math.min(n, 100 - jarda);
    jarda += n;
  };
  const fim = (d: Desfecho): Campanha => ({ ...d, ...jardas, aereo });
  for (;;) {
    if ((modo === 1 || modo === 3) && jarda >= G.limiteFieldGoalFim)
      return fim(chute(rng, of, jarda, segundos));
    segundos += Math.trunc(
      rng.inteiro(G.segundosPorSerie[0], G.segundosPorSerie[1]) * lances.relogio,
    );
    const passe = rng.chance(lances.passe);
    aereo = passe;
    const o = (passe ? of.passe : of.corrida) ** G.expoente;
    const d = (passe ? df.defPasse : df.defCorrida) ** G.expoente;
    const v = o / (o + d);
    if (rng.chance((passe ? G.turnover.passe : G.turnover.corrida) * (1.5 - v))) {
      return fim({
        res: 'turnover',
        segundos,
        proxima: Math.max(1, 100 - jarda - rng.inteiro(-5, 15)),
        jardas: 0,
        ate: jarda,
      });
    }
    let ganho: number;
    const longa = passe ? G.jogadaLonga.passe * df.longasSofridas : G.jogadaLonga.corrida;
    if (rng.chance(longa * (0.5 + v))) {
      ganho = rng.inteiro(G.jogadaLonga.jardas[0], G.jogadaLonga.jardas[1]);
      avancar(ganho);
    } else {
      const pd = limitar(
        (G.primeiraDescida.base * v) / 0.5,
        G.primeiraDescida.minimo,
        G.primeiraDescida.maximo,
      );
      if (rng.chance(pd)) {
        ganho = rng.inteiro(10, 18);
        avancar(ganho);
      } else {
        ganho = rng.inteiro(0, 9);
        avancar(ganho);
        if (jarda >= 100)
          return fim({ res: 'td', segundos, proxima: G.jardaInicial, jardas: ganho, ate: 100 });
        if (jarda >= G.limiteFieldGoal && modo !== 2) return fim(chute(rng, of, jarda, segundos));
        if (
          modo === 2 ||
          (modo === 3 && jarda >= 40) ||
          (jarda >= 50 && rng.chance(lances.arrisca))
        ) {
          if (rng.chance((G.conversaoQuarta * v) / 0.5)) {
            const extra = rng.inteiro(1, 8);
            avancar(extra);
            if (jarda >= 100)
              return fim({ res: 'td', segundos, proxima: G.jardaInicial, jardas: extra, ate: 100 });
            continue;
          }
          return fim({ res: 'downs', segundos, proxima: 100 - jarda, jardas: 0, ate: jarda });
        }
        const punt = rng.inteiro(G.punt[0], G.punt[1]) + Math.trunc((of.p - 60) / 10);
        const proxima = jarda + punt >= 100 ? 20 : Math.max(20, 100 - (jarda + punt));
        return fim({ res: 'punt', segundos, proxima, jardas: 0, ate: jarda });
      }
    }
    if (jarda >= 100)
      return fim({ res: 'td', segundos, proxima: G.jardaInicial, jardas: ganho, ate: 100 });
  }
};

const zerada = (): EstatisticasGridiron => ({ td: 0, fg: 0, turnovers: 0, punts: 0, campanhas: 0 });

/** Partida em andamento, tempo a tempo (para o intervalo da rodada ao vivo). */
export type EstadoPartidaGridiron = {
  casa: Unidades;
  fora: Unidades;
  mando: boolean;
  primeiro: Lado;
  pts: [number, number];
  est: [EstatisticasGridiron, EstatisticasGridiron];
  eventos: EventoGridiron[];
  /** Tempos já jogados (0, 1 ou 2). */
  tempos: number;
};

export const iniciarPartidaGridiron = (
  rng: Rng,
  casa: Unidades,
  fora: Unidades,
  mando = true,
): EstadoPartidaGridiron => ({
  casa,
  fora,
  mando,
  primeiro: rng.chance(0.5) ? 1 : 0,
  pts: [0, 0],
  est: [zerada(), zerada()],
  eventos: [],
  tempos: 0,
});

type Lado2 = readonly [Efetivas, Efetivas];

const preparar = (
  e: EstadoPartidaGridiron,
  planos: readonly [PlanoDeJogo, PlanoDeJogo],
): { u: Lado2; lances: readonly [Lances, Lances] } => ({
  u: [efetivas(e.casa, planos[0], e.mando), efetivas(e.fora, planos[1], false)],
  lances: [lancesDoPlano(planos[0]), lancesDoPlano(planos[1])],
});

const registrar = (
  rng: Rng,
  e: EstadoPartidaGridiron,
  lado: Lado,
  c: Campanha,
  de: number,
  segundo: number,
): void => {
  const s = e.est[lado];
  s.campanhas++;
  let pontoExtra = false;
  if (c.res === 'td') {
    s.td++;
    pontoExtra = rng.chance(G.pontoExtra);
    e.pts[lado] += 6 + (pontoExtra ? 1 : 0);
  } else if (c.res === 'fg') {
    s.fg++;
    e.pts[lado] += 3;
  } else if (c.res === 'turnover') s.turnovers++;
  else if (c.res === 'punt') s.punts++;
  e.eventos.push({
    segundo,
    lado,
    tipo: c.res,
    jardas: c.jardas,
    pontoExtra,
    de,
    ate: Math.min(100, c.ate),
    passe: c.passe,
    corrida: c.corrida,
    aereo: c.aereo,
    placar: [e.pts[0], e.pts[1]],
  });
};

/** Planos novos a partir de um segundo do jogo (pedido de tempo): a campanha em curso termina com os antigos. */
export type MudancaDePlano = {
  segundo: number;
  planos: readonly [PlanoDeJogo, PlanoDeJogo];
};

/** Joga o próximo tempo de 30 minutos com os planos dados. */
export const jogarTempo = (
  rng: Rng,
  e: EstadoPartidaGridiron,
  planos: readonly [PlanoDeJogo, PlanoDeJogo] = [PLANO_PADRAO, PLANO_PADRAO],
  mudanca: MudancaDePlano | null = null,
): void => {
  if (e.tempos >= 2) return;
  const metade = e.tempos;
  const antes = preparar(e, planos);
  const depois = mudanca === null ? antes : preparar(e, mudanca.planos);
  let relogio = 1800;
  let posse: Lado = metade === 0 ? e.primeiro : e.primeiro === 0 ? 1 : 0;
  let jarda: number = G.jardaInicial;
  while (relogio > 0) {
    const outro: Lado = posse === 0 ? 1 : 0;
    const mudou = mudanca !== null && metade * 1800 + 1800 - relogio >= mudanca.segundo;
    const { u, lances } = mudou ? depois : antes;
    const dif = e.pts[posse] - e.pts[outro];
    const fim = metade === 1 && relogio <= G.fimDeJogo;
    const modo: Modo = fim ? (dif <= 0 && dif >= -3 ? 1 : dif < -3 ? 2 : 0) : 0;
    let c = campanha(rng, u[posse], u[outro], lances[posse], jarda, modo);
    relogio -= c.segundos;
    if (relogio < 0 && (c.res === 'td' || c.res === 'fg') && modo === 0 && rng.chance(0.5)) {
      c = { ...c, res: 'tempo', jardas: 0 };
    }
    registrar(rng, e, posse, c, jarda, metade * 1800 + Math.min(1800, 1800 - relogio));
    posse = outro;
    jarda = c.proxima;
  }
  e.tempos++;
};

/** Depois dos dois tempos: prorrogação, se a regra pedir, e o resultado final. */
export const encerrarPartidaGridiron = (
  rng: Rng,
  e: EstadoPartidaGridiron,
  regra: Prorrogacao = 'nenhuma',
  planos: readonly [PlanoDeJogo, PlanoDeJogo] = [PLANO_PADRAO, PLANO_PADRAO],
  mudanca: MudancaDePlano | null = null,
): PartidaGridiron => {
  while (e.tempos < 2) jogarTempo(rng, e, planos, mudanca);
  const pts = e.pts;
  if (pts[0] !== pts[1] || regra === 'nenhuma') {
    return {
      placar: [pts[0], pts[1]],
      estatisticas: e.est,
      prorrogacao: false,
      eventos: e.eventos,
    };
  }
  const { u, lances } = preparar(e, mudanca?.planos ?? planos);
  let relogio = regra === 'nflRegular' ? G.segundosProrrogacaoNfl : Number.POSITIVE_INFINITY;
  let posse: Lado = rng.chance(0.5) ? 1 : 0;
  let jarda: number = G.jardaInicial;
  let n = 0;
  let corrido = 3600;
  while (relogio > 0) {
    const outro: Lado = posse === 0 ? 1 : 0;
    let c = campanha(rng, u[posse], u[outro], lances[posse], jarda, 3);
    relogio -= c.segundos;
    corrido += c.segundos;
    if (relogio < 0 && (c.res === 'td' || c.res === 'fg') && rng.chance(0.5)) {
      c = { ...c, res: 'tempo', jardas: 0 };
    }
    registrar(rng, e, posse, c, jarda, corrido);
    n++;
    posse = outro;
    jarda = c.proxima;
    if (n >= 2 && pts[0] !== pts[1]) break;
  }
  return { placar: [pts[0], pts[1]], estatisticas: e.est, prorrogacao: true, eventos: e.eventos };
};

/**
 * Partida completa por campanhas (doc 04, seção 5.2): dois tempos de 30 minutos, regra de fim
 * de jogo nos últimos 200 segundos e a prorrogação pedida.
 */
export const simularPartidaGridiron = (
  rng: Rng,
  casa: Unidades,
  fora: Unidades,
  opcoes: OpcoesPartidaGridiron = {},
): PartidaGridiron => {
  const planos = opcoes.planos ?? [PLANO_PADRAO, PLANO_PADRAO];
  const e = iniciarPartidaGridiron(rng, casa, fora, opcoes.mando ?? true);
  jogarTempo(rng, e, planos);
  jogarTempo(rng, e, planos);
  return encerrarPartidaGridiron(rng, e, opcoes.prorrogacao ?? 'nenhuma', planos);
};

/** Vencedor da partida (lado), ou null no empate. */
export const vencedorGridiron = (p: PartidaGridiron): Lado | null =>
  p.placar[0] > p.placar[1] ? 0 : p.placar[1] > p.placar[0] ? 1 : null;
