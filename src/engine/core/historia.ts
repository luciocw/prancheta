import { lista, numero, objeto, ouNulo, registro, texto, type Validador } from './validacao';

/** Recordes e história (doc 02, seção 7, Fase 17), iguais nos dois esportes. */
export type Placar = {
  ano: number;
  vencedor: string;
  perdedor: string;
  pro: number;
  contra: number;
};

/** Melhor marca de um jogador numa temporada: gols, jardas, sacks. */
export type Marca = { tipo: string; nome: string; clubeId: string; ano: number; valor: number };

export type Historia = {
  /** Títulos por competição e clube. */
  titulos: Record<string, Record<string, number>>;
  marcas: Marca[];
  goleadas: Placar[];
};

/** Tudo o que um técnico humano jogou na carreira. */
export type Retrospecto = {
  vitorias: number;
  empates: number;
  derrotas: number;
  /** Vitórias, empates e derrotas em clássicos (já contados acima). */
  classicos: [number, number, number];
  melhor: Placar | null;
  pior: Placar | null;
};

export const LIMITE_DE_RECORDES = 5;

export const historiaVazia = (): Historia => ({ titulos: {}, marcas: [], goleadas: [] });

export const retrospectoVazio = (): Retrospecto => ({
  vitorias: 0,
  empates: 0,
  derrotas: 0,
  classicos: [0, 0, 0],
  melhor: null,
  pior: null,
});

const diferenca = (p: Placar): number => p.pro - p.contra;

/** Diferença maior primeiro; no empate, mais pontos do vencedor e depois o mais antigo. */
const porTamanho = (a: Placar, b: Placar): number =>
  diferenca(b) - diferenca(a) || b.pro - a.pro || a.ano - b.ano;

/** Soma os títulos, as marcas e as goleadas de uma temporada. */
export const somarTemporada = (
  h: Historia,
  nova: {
    campeoes: readonly { competicao: string; clubeId: string }[];
    marcas: readonly Marca[];
    placares: readonly Placar[];
  },
): Historia => {
  const titulos = { ...h.titulos };
  for (const { competicao, clubeId } of nova.campeoes) {
    const antes = titulos[competicao] ?? {};
    titulos[competicao] = { ...antes, [clubeId]: (antes[clubeId] ?? 0) + 1 };
  }
  const marcas = [...h.marcas, ...nova.marcas];
  const tipos = [...new Set(marcas.map((m) => m.tipo))];
  return {
    titulos,
    marcas: tipos.flatMap((tipo) =>
      marcas
        .filter((m) => m.tipo === tipo && m.valor > 0)
        .sort((a, b) => b.valor - a.valor || a.ano - b.ano)
        .slice(0, LIMITE_DE_RECORDES),
    ),
    goleadas: [...h.goleadas, ...nova.placares.filter((p) => diferenca(p) > 0)]
      .sort(porTamanho)
      .slice(0, LIMITE_DE_RECORDES),
  };
};

/** Os maiores campeões de uma competição, do que tem mais títulos ao que tem menos. */
export const maioresCampeoes = (
  h: Historia,
  competicao: string,
  quantos = 3,
): { clubeId: string; titulos: number }[] =>
  Object.entries(h.titulos[competicao] ?? {})
    .map(([clubeId, titulos]) => ({ clubeId, titulos }))
    .sort((a, b) => b.titulos - a.titulos)
    .slice(0, quantos);

/** Acrescenta um jogo à carreira do técnico. */
export const somarJogo = (
  r: Retrospecto,
  jogo: {
    ano: number;
    clubeId: string;
    adversarioId: string;
    pro: number;
    contra: number;
    classico: boolean;
  },
): Retrospecto => {
  const saldo = jogo.pro - jogo.contra;
  const placar: Placar | null =
    saldo === 0
      ? null
      : {
          ano: jogo.ano,
          vencedor: saldo > 0 ? jogo.clubeId : jogo.adversarioId,
          perdedor: saldo > 0 ? jogo.adversarioId : jogo.clubeId,
          pro: Math.max(jogo.pro, jogo.contra),
          contra: Math.min(jogo.pro, jogo.contra),
        };
  const recorde = (antes: Placar | null, vale: boolean): Placar | null =>
    placar !== null && vale && (antes === null || porTamanho(placar, antes) < 0) ? placar : antes;
  const [v, e, d] = r.classicos;
  return {
    vitorias: r.vitorias + (saldo > 0 ? 1 : 0),
    empates: r.empates + (saldo === 0 ? 1 : 0),
    derrotas: r.derrotas + (saldo < 0 ? 1 : 0),
    classicos: jogo.classico
      ? [v + (saldo > 0 ? 1 : 0), e + (saldo === 0 ? 1 : 0), d + (saldo < 0 ? 1 : 0)]
      : r.classicos,
    melhor: recorde(r.melhor, saldo > 0),
    pior: recorde(r.pior, saldo < 0),
  };
};

const placarValido: Validador<Placar> = objeto((ler) => ({
  ano: ler('ano', numero),
  vencedor: ler('vencedor', texto),
  perdedor: ler('perdedor', texto),
  pro: ler('pro', numero),
  contra: ler('contra', numero),
}));

export const historiaValida: Validador<Historia> = objeto((ler) => ({
  titulos: ler('titulos', registro(registro(numero))),
  marcas: ler(
    'marcas',
    lista(
      objeto((l) => ({
        tipo: l('tipo', texto),
        nome: l('nome', texto),
        clubeId: l('clubeId', texto),
        ano: l('ano', numero),
        valor: l('valor', numero),
      })),
    ),
  ),
  goleadas: ler('goleadas', lista(placarValido)),
}));

export const retrospectoValido: Validador<Retrospecto> = objeto((ler) => {
  const [v, e, d] = ler('classicos', lista(numero));
  return {
    vitorias: ler('vitorias', numero),
    empates: ler('empates', numero),
    derrotas: ler('derrotas', numero),
    classicos: [v ?? 0, e ?? 0, d ?? 0],
    melhor: ler('melhor', ouNulo(placarValido)),
    pior: ler('pior', ouNulo(placarValido)),
  };
});
