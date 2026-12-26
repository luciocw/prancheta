import type { SaveGridiron } from './tipos';

/** Troca de escolhas do draft (doc 04, seção 6, Fase 15). As escolhas contam de 0 a 223. */
const VALOR = {
  /** Força esperada da primeira escolha e quanto ela cai a cada posição (medido em 24 drafts). */
  primeira: 79,
  queda: 0.0815,
  /** Quem chega de graça no Mercado: escolha que rende isso não vale nada. */
  deGraca: 60.5,
  /** O outro clube quer receber 5% a mais do que dá. */
  agio: 1.05,
} as const;
/** Distâncias, em escolhas, das ofertas para descer e para subir. */
const DISTANCIAS = [5, 12, 22] as const;

/** Valor de uma escolha: a mesma curva do valor de troca dos jogadores. */
export const valorDaEscolha = (i: number): number =>
  Math.max(0, 1.11 ** (VALOR.primeira - VALOR.queda * i - 75) - 1.11 ** (VALOR.deGraca - 75));

export type OfertaDeEscolha = {
  tipo: 'descer' | 'subir';
  timeId: string;
  /** Escolhas que eu entrego e que recebo. */
  dou: number[];
  recebo: number[];
};

const total = (escolhas: readonly number[]): number =>
  escolhas.reduce((s, i) => s + valorDaEscolha(i), 0);

/** Minhas escolhas que ainda não passaram, da mais alta para a mais baixa. */
export const minhasEscolhas = (save: SaveGridiron): number[] => {
  const escolha = save.entressafra?.escolha;
  return escolha?.tipo !== 'draft'
    ? []
    : escolha.donos.flatMap((id, i) => (i >= escolha.vez && id === save.tecnico.timeId ? [i] : []));
};

/** Ofertas do momento: até três para descer e três para subir, uma por clube em todo o draft. */
export const ofertasDeEscolha = (save: SaveGridiron): OfertaDeEscolha[] => {
  const escolha = save.entressafra?.escolha;
  const eu = save.tecnico.timeId;
  if (escolha?.tipo !== 'draft' || eu === null) return [];
  const { donos, vez, parceiros } = escolha;
  const minhas = minhasEscolhas(save);
  const naVez = donos[vez] === eu;
  const usados = new Set<string>([eu, ...parceiros]);
  /** O clube livre com a escolha mais perto de `alvo`, sem passar de `min` e `max`. */
  const dono = (alvo: number, min: number, max: number): number | undefined => {
    for (let d = 0; d < 12; d++)
      for (const i of [alvo + d, alvo - d]) {
        const id = donos[i];
        if (i >= min && i <= max && id !== undefined && !usados.has(id)) return i;
      }
    return undefined;
  };
  const ofertas: OfertaDeEscolha[] = [];

  const daVez = minhas[0];
  if (daVez !== undefined)
    for (const distancia of DISTANCIAS) {
      const q = dono(daVez + distancia, daVez + 1, donos.length - 1);
      const timeId = q === undefined ? undefined : donos[q];
      if (q === undefined || timeId === undefined) continue;
      const paga = valorDaEscolha(daVez) / VALOR.agio;
      // Leva junto a melhor escolha extra que o clube aceita dar.
      const extra = donos.findIndex(
        (id, i) => i > q && id === timeId && total([q, i]) <= paga && valorDaEscolha(i) > 0,
      );
      if (extra < 0) continue;
      usados.add(timeId);
      ofertas.push({ tipo: 'descer', timeId, dou: [daVez], recebo: [q, extra] });
    }

  const proxima = minhas[naVez ? 1 : 0];
  if (proxima !== undefined)
    for (const distancia of DISTANCIAS) {
      const q = dono(proxima - distancia, naVez ? vez + 1 : vez, proxima - 1);
      const timeId = q === undefined ? undefined : donos[q];
      if (q === undefined || timeId === undefined) continue;
      const pede = valorDaEscolha(q) * VALOR.agio;
      // Entrega junto a escolha mais baixa que já fecha a conta.
      const extra = minhas.filter((i) => i > proxima && total([proxima, i]) >= pede).at(-1);
      if (extra === undefined) continue;
      usados.add(timeId);
      ofertas.push({ tipo: 'subir', timeId, dou: [proxima, extra], recebo: [q] });
    }
  return ofertas;
};

export const mesmaOferta = (a: OfertaDeEscolha, b: OfertaDeEscolha): boolean =>
  a.timeId === b.timeId && a.tipo === b.tipo && a.recebo.join() === b.recebo.join();
