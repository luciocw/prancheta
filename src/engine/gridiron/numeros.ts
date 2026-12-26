import type { Rng } from '../core/rng';
import type { EventoGridiron } from './partida';
import type { JogadorGridiron, PosicaoGridiron, TimeGridiron } from './tipos';
import { melhoresDaPosicao, titulares } from './unidades';

/** Números de um jogador (doc 04, seção 5.4). Só o que é diferente de zero fica guardado. */
export const ESTATISTICAS = [
  'passe',
  'tdPasse',
  'interceptado',
  'corrida',
  'recebido',
  'td',
  'sacks',
  'interceptacoes',
  'fg',
] as const;
export type Estatistica = (typeof ESTATISTICAS)[number];
export type Numeros = Partial<Record<Estatistica, number>>;

type Pesos = Partial<Record<PosicaoGridiron, number>>;

/** Quem costuma aparecer em cada lance; dentro da posição, os mais fortes aparecem mais. */
const PESOS = {
  recebe: { WR: 1, TE: 0.6, RB: 0.5 },
  sack: { DL: 1, LB: 0.7, DB: 0.06 },
  intercepta: { DB: 1, LB: 0.4, DL: 0.08 },
} as const satisfies Record<string, Pesos>;

/** Chance de um sack por campanha: cerca de 2,4 por time e jogo, como na Liga Nacional real. */
const SACK_POR_CAMPANHA = 0.21;
/**
 * A série do motor (10 jardas ou mais) mistura corrida e passe, embora seja decidida por um dos
 * dois. Na ficha, parte do que veio pelo chão vira passe, para as médias baterem com as reais.
 */
const JARDAS = { passe: 0.85, corridaQueViraPasse: 0.2, corrida: 0.66 } as const;
/** Divisão das corridas entre o corredor titular, o segundo corredor e o quarterback. */
const CORRIDAS = [0.62, 0.25, 0.13] as const;
/** Parte das jardas aéreas da campanha que fica com o recebedor principal. */
const PRINCIPAL = [0.5, 0.9] as const;

export type Credito = { jogadorId: string; estatistica: Estatistica; valor: number };

/** Os créditos de uma campanha e quem fez o lance final (para o relato). */
export type Autoria = {
  creditos: Credito[];
  autor: JogadorGridiron | null;
  passador: JogadorGridiron | null;
};

const sortear = (
  rng: Rng,
  time: readonly JogadorGridiron[],
  pesos: Pesos,
): JogadorGridiron | null =>
  time[rng.indicePonderado(time.map((j) => (pesos[j.posicao] ?? 0) * (j.forca / 50) ** 4))] ?? null;

/** Distribui uma campanha entre os titulares dos dois times. O mesmo `rng` dá sempre o mesmo autor. */
export const autoriaDaCampanha = (
  rng: Rng,
  ataque: readonly JogadorGridiron[],
  defesa: readonly JogadorGridiron[],
  e: EventoGridiron,
): Autoria => {
  const creditos: Credito[] = [];
  const dar = (j: JogadorGridiron | null, estatistica: Estatistica, valor: number): void => {
    if (j !== null && valor !== 0) creditos.push({ jogadorId: j.id, estatistica, valor });
  };
  const qb = ataque.find((j) => j.posicao === 'QB') ?? null;
  const alvo = sortear(rng, ataque, PESOS.recebe);
  const corredores = ataque.filter((j) => j.posicao === 'RB');
  const corredor =
    [corredores[0], corredores[1], qb][rng.indicePonderado(CORRIDAS)] ?? corredores[0] ?? qb;
  const passe = Math.round(e.passe * JARDAS.passe + e.corrida * JARDAS.corridaQueViraPasse);
  const parte = PRINCIPAL[0] + (PRINCIPAL[1] - PRINCIPAL[0]) * rng.proximo();
  const doAlvo = Math.round(passe * parte);
  dar(qb, 'passe', passe);
  dar(alvo, 'recebido', doAlvo);
  dar(sortear(rng, ataque, PESOS.recebe), 'recebido', passe - doAlvo);
  dar(corredor, 'corrida', Math.round(e.corrida * JARDAS.corrida));
  if (rng.chance(SACK_POR_CAMPANHA)) dar(sortear(rng, defesa, PESOS.sack), 'sacks', 1);

  if (e.tipo === 'td') {
    const autor = e.aereo ? alvo : corredor;
    dar(autor, 'td', 1);
    if (e.aereo) dar(qb, 'tdPasse', 1);
    return { creditos, autor, passador: e.aereo ? qb : null };
  }
  if (e.tipo === 'fg') {
    const chutador = ataque.find((j) => j.posicao === 'K') ?? null;
    dar(chutador, 'fg', 1);
    return { creditos, autor: chutador, passador: null };
  }
  if (e.tipo === 'turnover' && e.aereo) {
    const ladrao = sortear(rng, defesa, PESOS.intercepta);
    dar(ladrao, 'interceptacoes', 1);
    dar(qb, 'interceptado', 1);
    return { creditos, autor: ladrao, passador: null };
  }
  return { creditos, autor: null, passador: null };
};

/** Os titulares e o segundo corredor, que divide as corridas. */
const emCampo = (t: TimeGridiron): JogadorGridiron[] => {
  const time = titulares(t.elenco);
  const segundo = melhoresDaPosicao(t.elenco, 'RB', 2)[1];
  return segundo === undefined ? time : [...time, segundo];
};

/** A autoria de cada campanha do jogo, na ordem. `rng` é derivado por campanha e não é consumido. */
export const autoriasDoJogo = (
  rng: Rng,
  casa: TimeGridiron,
  fora: TimeGridiron,
  eventos: readonly EventoGridiron[],
): Autoria[] => {
  const times = [emCampo(casa), emCampo(fora)] as const;
  return eventos.map((e, i) =>
    autoriaDaCampanha(
      rng.derivar(`campanha-${String(i)}`),
      times[e.lado],
      times[e.lado === 0 ? 1 : 0],
      e,
    ),
  );
};

/** Soma os créditos aos números de cada jogador. */
export const somarCreditos = (
  numeros: Record<string, Numeros>,
  autorias: readonly Autoria[],
): void => {
  for (const { creditos } of autorias)
    for (const c of creditos) {
      const n = (numeros[c.jogadorId] ??= {});
      n[c.estatistica] = (n[c.estatistica] ?? 0) + c.valor;
    }
};

/**
 * Quanto o ataque de um jogador valeu: 1 ponto a cada 25 jardas de passe ou 10 de corrida e
 * recepção, 5 por passe para touchdown e 6 por touchdown.
 */
export const pontosDeAtaque = (n: Numeros): number =>
  (n.passe ?? 0) / 25 +
  (n.tdPasse ?? 0) * 5 -
  (n.interceptado ?? 0) +
  ((n.corrida ?? 0) + (n.recebido ?? 0)) / 10 +
  (n.td ?? 0) * 6;

export const pontosDeDefesa = (n: Numeros): number =>
  (n.sacks ?? 0) * 3 + (n.interceptacoes ?? 0) * 5;
