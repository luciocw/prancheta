import type { Rng } from '../../core/rng';
import type { Situacao } from '../../core/tipos';
import type { ResultadoPartida } from '../partida';
import type { JogadorFutebol } from '../tipos';

/** Condição, lesões e suspensões (doc 02, seção 6: "Condição, lesões e suspensões em números"). */
export const DESGASTE = {
  minimo: 10,
  maximo: 14,
  recuperacaoSemanal: 11,
  amarelosParaSuspensao: 3,
} as const;

type Jogadores = Record<string, JogadorFutebol>;

const mudar = (
  jogadores: Jogadores,
  id: string,
  f: (j: JogadorFutebol) => JogadorFutebol,
): void => {
  const j = jogadores[id];
  if (j !== undefined) jogadores[id] = f(j);
};

/** O que uma partida deixa nos jogadores: desgaste, cartões, suspensão cumprida e lesões. */
export const efeitosDaPartida = (
  jogadores: Jogadores,
  elencos: readonly [readonly string[], readonly string[]],
  resultado: ResultadoPartida,
  rng: Rng,
): void => {
  for (const lado of [0, 1] as const) {
    const jogaram = new Set(resultado.participantes[lado]);
    for (const id of elencos[lado]) {
      if (jogaram.has(id)) continue;
      mudar(jogadores, id, (j) =>
        j.situacao.tipo === 'suspenso' ? { ...j, situacao: cumprirSuspensao(j.situacao.jogos) } : j,
      );
    }
    for (const id of resultado.participantes[lado]) {
      const perda = rng.inteiro(DESGASTE.minimo, DESGASTE.maximo);
      mudar(jogadores, id, (j) => ({
        ...j,
        condicao: Math.max(0, j.condicao - perda),
        jogos: j.jogos + 1,
      }));
    }
  }
  for (const e of resultado.eventos) {
    if (e.tipo === 'gol') mudar(jogadores, e.jogadorId, (j) => ({ ...j, gols: j.gols + 1 }));
    if (e.tipo === 'amarelo') {
      mudar(jogadores, e.jogadorId, (j) => {
        const amarelos = j.amarelos + 1;
        const suspenso = amarelos % DESGASTE.amarelosParaSuspensao === 0;
        return { ...j, amarelos, situacao: suspenso ? suspender(j.situacao, 1) : j.situacao };
      });
    }
    if (e.tipo === 'vermelho')
      mudar(jogadores, e.jogadorId, (j) => ({ ...j, situacao: suspender(j.situacao, 1) }));
    if (e.tipo === 'lesao') {
      mudar(jogadores, e.jogadorId, (j) => ({
        ...j,
        situacao: { tipo: 'lesionado', semanas: e.semanas },
      }));
    }
  }
};

const cumprirSuspensao = (jogos: number): Situacao =>
  jogos <= 1 ? { tipo: 'disponivel' } : { tipo: 'suspenso', jogos: jogos - 1 };

/** A lesão vale mais que a suspensão: quem se machucou cumpre a suspensão depois. */
const suspender = (s: Situacao, jogos: number): Situacao => {
  if (s.tipo === 'lesionado') return s;
  if (s.tipo === 'suspenso') return { tipo: 'suspenso', jogos: s.jogos + jogos };
  return { tipo: 'suspenso', jogos };
};

/** Fim da semana: todo mundo recupera condição e as lesões andam uma semana. */
export const passarSemana = (j: JogadorFutebol): JogadorFutebol => {
  const condicao = Math.min(100, j.condicao + DESGASTE.recuperacaoSemanal);
  if (j.situacao.tipo !== 'lesionado') return { ...j, condicao };
  const semanas = j.situacao.semanas - 1;
  return {
    ...j,
    condicao,
    situacao: semanas <= 0 ? { tipo: 'disponivel' } : { tipo: 'lesionado', semanas },
  };
};

/** Começo de temporada: pernas descansadas e cartões zerados. Suspensão e lesão continuam. */
export const zerarParaTemporada = (j: JogadorFutebol): JogadorFutebol => ({
  ...j,
  condicao: 100,
  amarelos: 0,
  jogos: 0,
  gols: 0,
});
