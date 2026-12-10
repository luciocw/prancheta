import { APELIDOS_BR, BLOQUEADOS, NOMES } from '../../data/gerado/nomes';
import type { Rng } from './rng';
import { LISTA_DE_NOMES, type PaisOrigem } from './tipos';

const bloqueados: ReadonlySet<string> = new Set(BLOQUEADOS);

/** Parcela de brasileiros que usam apelido (doc 09, seção 4). */
const PARCELA_APELIDO = 0.35;

/**
 * Nome fictício por sorteio de prenome + sobrenome da lista da nacionalidade, recusando
 * combinações bloqueadas. Brasileiros usam apelido em 35% dos casos, sem repetir no clube.
 */
export const gerarNome = (rng: Rng, pais: PaisOrigem, apelidosNoClube: Set<string>): string => {
  if (pais === 'BR' && rng.chance(PARCELA_APELIDO)) {
    const livres = APELIDOS_BR.filter((a) => !apelidosNoClube.has(a));
    if (livres.length > 0) {
      const apelido = rng.escolher(livres);
      apelidosNoClube.add(apelido);
      return apelido;
    }
  }
  const lista = NOMES[LISTA_DE_NOMES[pais]];
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const nome = `${rng.escolher(lista.prenomes)} ${rng.escolher(lista.sobrenomes)}`;
    if (!bloqueados.has(nome.toLowerCase())) return nome;
  }
  return rng.escolher(lista.sobrenomes);
};

/** De onde vêm os 15% de estrangeiros de cada país (vizinhos ou países que exportam jogadores). */
const ESTRANGEIROS: Partial<Record<PaisOrigem, readonly PaisOrigem[]>> = {
  BR: ['AR', 'UY', 'CO', 'CL', 'PT'],
  PT: ['BR', 'ES', 'AR'],
  ES: ['AR', 'UY', 'PT', 'BR'],
  IT: ['AR', 'BR', 'DE'],
  DE: ['AT', 'CZ', 'HU', 'SK', 'BR'],
  EN: ['BR', 'ES', 'PT', 'DE'],
  AR: ['UY', 'CL', 'CO', 'BR'],
  UY: ['AR', 'BR', 'CL'],
  CL: ['AR', 'CO', 'UY'],
  CO: ['AR', 'CL', 'UY'],
};

export const sortearNacionalidade = (rng: Rng, pais: PaisOrigem): PaisOrigem => {
  const fora = ESTRANGEIROS[pais];
  if (fora === undefined || !rng.chance(0.15)) return pais;
  return rng.escolher(fora);
};
