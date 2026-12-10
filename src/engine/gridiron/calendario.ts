import { turno, turnoEReturno } from '../core/calendario';
import type { Rng } from '../core/rng';
import type { Jogo, Rodada } from '../core/tipos';

const inverter = (r: Rodada): Rodada =>
  r.map((j) => ({ mandante: j.visitante, visitante: j.mandante }));

/** Junta rodadas paralelas (grupos que jogam na mesma semana). */
const juntar = (listas: readonly (readonly Rodada[])[]): Rodada[] => {
  const n = Math.max(0, ...listas.map((l) => l.length));
  const semanas: Rodada[] = [];
  for (let i = 0; i < n; i++) semanas.push(listas.flatMap((l) => l[i] ?? []));
  return semanas;
};

/** Turno + 3 rodadas de returno com mando invertido (Primavera e Liga Austríaca: 10 jogos com 8 times). */
export const turnoMaisTres = (ids: readonly string[]): Rodada[] => {
  const t = turno(ids);
  return [...t, ...t.slice(0, 3).map(inverter)];
};

/** Duas conferências em turno e returno, jogando na mesma semana (Liga Alemã e Alemã 2). */
export const conferencias = (grupos: readonly (readonly string[])[]): Rodada[] =>
  juntar(grupos.map((g) => turnoEReturno(g)));

/** Quatro regionais de 6 em turno e returno (Brasil D3). */
export const regionais = conferencias;

/**
 * Duas conferências de 8 em turno (7 jogos) e mais 3 jogos contra a outra conferência,
 * em rodízio (Brasil D1 e D2).
 */
export const conferenciasCruzadas = (
  norte: readonly string[],
  sul: readonly string[],
): Rodada[] => {
  const dentro = juntar([turno(norte), turno(sul)]);
  const cruzadas: Rodada[] = [];
  for (let k = 0; k < 3; k++) {
    const jogos: Jogo[] = [];
    norte.forEach((n, i) => {
      const s = sul[(i + k) % sul.length];
      if (s === undefined) return;
      jogos.push((i + k) % 2 === 0 ? { mandante: n, visitante: s } : { mandante: s, visitante: n });
    });
    cruzadas.push(jogos);
  }
  return [...dentro, ...cruzadas];
};

/** Time da Liga Nacional para montar a tabela: conferência 0/1, divisão 0–3 e posição no ano anterior 0–3. */
export type VagaNacional = { id: string; conferencia: number; divisao: number; posicao: number };

/**
 * Os 272 confrontos da temporada pela fórmula oficial da NFL (doc 04, seção 2): 6 de divisão,
 * 4 contra outra divisão da conferência (rodízio de 3 anos), 4 contra uma divisão da outra
 * conferência (rodízio de 4 anos), 2 pela posição na conferência e o 17º jogo.
 */
export const confrontosNacional = (vagas: readonly VagaNacional[], ano: number): Jogo[] => {
  const d = (c: number, dv: number): VagaNacional[] =>
    vagas
      .filter((v) => v.conferencia === c && v.divisao === dv)
      .sort((a, b) => a.posicao - b.posicao);
  const at = <T>(lista: readonly T[], i: number): T => {
    const x = lista[i];
    if (x === undefined) throw new Error('tabela da Liga Nacional incompleta');
    return x;
  };
  const jogo = (a: VagaNacional, b: VagaNacional, aEmCasa: boolean): Jogo =>
    aEmCasa ? { mandante: a.id, visitante: b.id } : { mandante: b.id, visitante: a.id };
  const jogos: Jogo[] = [];
  const pareamentos: readonly (readonly [readonly [number, number], readonly [number, number]])[] =
    [
      [
        [0, 1],
        [2, 3],
      ],
      [
        [0, 2],
        [1, 3],
      ],
      [
        [0, 3],
        [1, 2],
      ],
    ];
  const par = at(pareamentos, ((ano % 3) + 3) % 3);
  const [[p0a, p0b], [p1a, p1b]] = par;
  for (const c of [0, 1]) {
    for (let dv = 0; dv < 4; dv++) {
      const ts = d(c, dv);
      for (const a of ts) for (const b of ts) if (a !== b) jogos.push(jogo(a, b, true));
    }
    for (const [a, b] of par) {
      d(c, a).forEach((ta, i) => {
        d(c, b).forEach((tb, j) => jogos.push(jogo(ta, tb, (i + j) % 2 === 0)));
      });
    }
    // Jogos pela posição: as divisões que não se enfrentam inteiras formam um ciclo; cada uma recebe uma vez.
    const ciclo = [p0a, p1a, p0b, p1b];
    for (let k = 0; k < 4; k++) {
      const casa = at(ciclo, k);
      const fora = at(ciclo, (k + 1) % 4);
      for (let r = 0; r < 4; r++) {
        jogos.push(jogo(at(d(c, casa), r), at(d(c, fora), r), (ano + r) % 2 === 0));
      }
    }
  }
  for (let dv = 0; dv < 4; dv++) {
    const outro = (dv + ano) % 4;
    d(0, dv).forEach((ta, i) => {
      d(1, outro).forEach((tb, j) => jogos.push(jogo(ta, tb, (i + j) % 2 === 0)));
    });
    const outro17 = (dv + ano + 2) % 4;
    for (let r = 0; r < 4; r++)
      jogos.push(jogo(at(d(0, dv), r), at(d(1, outro17), r), ano % 2 === 0));
  }
  return jogos;
};

const chave = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

type Restantes = Map<string, Jogo[]>;

/** Emparelhamento perfeito dos times ativos com os jogos que faltam (busca com retrocesso limitada). */
const emparelhar = (
  rng: Rng,
  ativos: readonly string[],
  restantes: Restantes,
  limite: { passos: number },
): Jogo[] | null => {
  const livres = new Set(ativos);
  const escolhidos: Jogo[] = [];
  const opcoes = (t: string): string[] =>
    [...livres].filter((o) => o !== t && (restantes.get(chave(t, o))?.length ?? 0) > 0);
  const buscar = (): boolean => {
    if (livres.size === 0) return true;
    if (--limite.passos < 0) return false;
    let alvo: string | null = null;
    let menor = Number.POSITIVE_INFINITY;
    for (const t of livres) {
      const n = opcoes(t).length;
      if (n < menor) {
        menor = n;
        alvo = t;
      }
    }
    if (alvo === null || menor === 0) return false;
    const t = alvo;
    // Prefere quem ainda tem mais jogos pendentes contra o mesmo adversário.
    const candidatos = rng
      .embaralhar(opcoes(t))
      .sort(
        (a, b) =>
          (restantes.get(chave(t, b))?.length ?? 0) - (restantes.get(chave(t, a))?.length ?? 0),
      );
    for (const o of candidatos) {
      const lista = restantes.get(chave(t, o));
      const j = lista?.pop();
      if (lista === undefined || j === undefined) continue;
      livres.delete(t);
      livres.delete(o);
      escolhidos.push(j);
      if (buscar()) return true;
      escolhidos.pop();
      lista.push(j);
      livres.add(t);
      livres.add(o);
    }
    return false;
  };
  return buscar() ? escolhidos : null;
};

/** Folgas nas semanas 5 a 14 (sempre em número par por semana). */
const FOLGAS_POR_SEMANA = [2, 4, 4, 4, 4, 4, 4, 2, 2, 2] as const;

const tentarSemanas = (
  rng: Rng,
  vagas: readonly VagaNacional[],
  jogos: readonly Jogo[],
): Rodada[] | null => {
  const restantes: Restantes = new Map();
  for (const j of jogos) {
    const k = chave(j.mandante, j.visitante);
    restantes.set(k, [...(restantes.get(k) ?? []), j]);
  }
  for (const lista of restantes.values()) rng.embaralhar(lista).forEach((j, i) => (lista[i] = j));
  const semanas: Rodada[] = Array.from({ length: 18 }, () => []);
  // Semana 18: só jogos de divisão.
  const ultima: Jogo[] = [];
  for (const c of [0, 1]) {
    for (let dv = 0; dv < 4; dv++) {
      const ts = vagas.filter((v) => v.conferencia === c && v.divisao === dv).map((v) => v.id);
      const [a, b, x, y] = rng.embaralhar(ts);
      if (a === undefined || b === undefined || x === undefined || y === undefined) return null;
      for (const [p, q] of [
        [a, b],
        [x, y],
      ] as const) {
        const j = restantes.get(chave(p, q))?.pop();
        if (j === undefined) return null;
        ultima.push(j);
      }
    }
  }
  semanas[17] = ultima;
  const folga = new Map<string, number>();
  let i = 0;
  const ordem = rng.embaralhar(vagas.map((v) => v.id));
  FOLGAS_POR_SEMANA.forEach((n, k) => {
    for (let m = 0; m < n; m++) {
      const id = ordem[i++];
      if (id !== undefined) folga.set(id, 4 + k);
    }
  });
  for (let s = 0; s < 17; s++) {
    const ativos = vagas.map((v) => v.id).filter((id) => folga.get(id) !== s);
    const rodada = emparelhar(rng, ativos, restantes, { passos: 4000 });
    if (rodada === null) return null;
    semanas[s] = rodada;
  }
  return semanas;
};

/**
 * Tabela da Liga Nacional em 18 semanas: 17 jogos por time, uma folga entre as semanas 5 e 14
 * e a última semana só com jogos de divisão.
 */
export const tabelaNacional = (rng: Rng, vagas: readonly VagaNacional[], ano: number): Rodada[] => {
  const jogos = confrontosNacional(vagas, ano);
  for (let tentativa = 0; tentativa < 500; tentativa++) {
    const semanas = tentarSemanas(rng, vagas, jogos);
    if (semanas !== null) return semanas;
  }
  throw new Error('não foi possível montar a tabela da Liga Nacional');
};
