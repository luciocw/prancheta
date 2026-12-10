import { Rng } from '../../src/engine/core/rng';
import { melhorEscalacao } from '../../src/engine/futebol/escalacao';
import { gerarElenco } from '../../src/engine/futebol/geracao';
import {
  simularPartida,
  type ResultadoPartida,
  type TimeNaPartida,
} from '../../src/engine/futebol/partida';
import { simularRapida } from '../../src/engine/futebol/rapida';
import type {
  Formacao,
  JogadorFutebol,
  PosicaoFutebol,
  Postura,
} from '../../src/engine/futebol/tipos';
import { LINHAS } from '../../src/engine/futebol/parametros';

let contador = 0;
const novoId = (): string => `j${++contador}`;

/** Time "homogêneo", como no protótipo: todo mundo com a mesma Força, condição cheia. */
export const timeHomogeneo = (
  rng: Rng,
  forca: number,
  formacao: Formacao | readonly [number, number, number] = '4-4-2',
  postura: Postura = 'equilibrada',
): TimeNaPartida => {
  const linhas =
    typeof formacao === 'string'
      ? LINHAS[formacao]
      : { D: formacao[0], M: formacao[1], A: formacao[2] };
  const pos: PosicaoFutebol[] = [
    'G',
    ...Array<PosicaoFutebol>(linhas.D).fill('D'),
    ...Array<PosicaoFutebol>(linhas.M).fill('M'),
    ...Array<PosicaoFutebol>(linhas.A).fill('A'),
  ];
  const reservas: PosicaoFutebol[] = ['G', 'D', 'D', 'M', 'M', 'M', 'A', 'A', 'D'];
  const elenco = gerarElenco({ rng, pais: 'BR', forcaAlvo: forca, temporada: 1, novoId });
  const base = elenco[0];
  if (base === undefined) throw new Error('elenco vazio');
  const criar = (posicao: PosicaoFutebol, k: number): JogadorFutebol => ({
    ...(elenco[k % elenco.length] ?? base),
    id: novoId(),
    posicao,
    forca,
    condicao: 100,
  });
  const titulares = pos.map((p, k) => criar(p, k));
  const banco = reservas.map((p, k) => criar(p, k + 11));
  return {
    clubeId: `c${forca}`,
    jogadores: new Map([...titulares, ...banco].map((j) => [j.id, j])),
    escalacao: {
      formacao: typeof formacao === 'string' ? formacao : '4-4-2',
      postura,
      titulares: titulares.map((j) => ({ jogadorId: j.id, lugar: j.posicao })),
      banco: banco.map((j) => j.id),
    },
    moral: 'normal',
    bonus: 1,
    ia: true,
  };
};

/** Time gerado de verdade (elenco individual), na melhor escalação. */
export const timeGerado = (
  rng: Rng,
  forca: number,
  formacao: Formacao = '4-4-2',
  postura: Postura = 'equilibrada',
): TimeNaPartida => {
  const elenco = gerarElenco({ rng, pais: 'BR', forcaAlvo: forca, temporada: 1, novoId });
  return {
    clubeId: `g${novoId()}`,
    jogadores: new Map(elenco.map((j) => [j.id, j])),
    escalacao: melhorEscalacao(elenco, formacao, postura),
    moral: 'normal',
    bonus: 1,
    ia: true,
  };
};

export type Lote = {
  v: number;
  e: number;
  d: number;
  gols: number;
  amarelos: number;
  vermelhos: number;
  aproveitamento: number;
};

export const lote = (
  rng: Rng,
  n: number,
  criar: () => readonly [TimeNaPartida, TimeNaPartida],
  mando: boolean,
  rapida = false,
): Lote => {
  let v = 0,
    e = 0,
    d = 0,
    gols = 0,
    am = 0,
    vm = 0;
  for (let i = 0; i < n; i++) {
    const times = criar();
    const r: ResultadoPartida = rapida
      ? simularRapida(times, { mando, mataMata: false }, rng)
      : simularPartida(times, { mando, mataMata: false }, rng);
    gols += r.gols[0] + r.gols[1];
    for (const ev of r.eventos) {
      if (ev.tipo === 'amarelo') am++;
      if (ev.tipo === 'vermelho') vm++;
    }
    if (r.gols[0] > r.gols[1]) v++;
    else if (r.gols[0] === r.gols[1]) e++;
    else d++;
  }
  return {
    v: v / n,
    e: e / n,
    d: d / n,
    gols: gols / n,
    amarelos: am / n,
    vermelhos: vm / n,
    aproveitamento: (3 * v + e) / (3 * n),
  };
};
