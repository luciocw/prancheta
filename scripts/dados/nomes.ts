import { NACIONALIDADES, type ListaNomes, type Nacionalidade } from '../../src/data/tipos';
import { ErroDados, lerLista } from './csv';

const MINIMO = { prenomes: 150, sobrenomes: 250 };
const MINIMO_PEQUENA = { prenomes: 60, sobrenomes: 60 };

const semRepeticao = (arquivo: string, lista: readonly string[]): void => {
  const vistos = new Set<string>();
  for (const nome of lista) {
    const chave = nome.toLowerCase();
    if (vistos.has(chave)) throw new ErroDados(arquivo, `nome repetido "${nome}"`);
    vistos.add(chave);
  }
};

export const montarNomes = (
  ler: (arquivo: string) => string,
): { listas: Record<Nacionalidade, ListaNomes>; apelidos: string[]; bloqueados: string[] } => {
  const listas: Partial<Record<Nacionalidade, ListaNomes>> = {};
  for (const nac of NACIONALIDADES) {
    const minimo = nac === 'centro-europeu' ? MINIMO_PEQUENA : MINIMO;
    const prenomes = lerLista(ler(`${nac}-prenomes.txt`));
    const sobrenomes = lerLista(ler(`${nac}-sobrenomes.txt`));
    semRepeticao(`${nac}-prenomes.txt`, prenomes);
    semRepeticao(`${nac}-sobrenomes.txt`, sobrenomes);
    if (prenomes.length < minimo.prenomes) {
      throw new ErroDados(
        `${nac}-prenomes.txt`,
        `só ${prenomes.length} nomes (mínimo ${minimo.prenomes})`,
      );
    }
    if (sobrenomes.length < minimo.sobrenomes) {
      throw new ErroDados(
        `${nac}-sobrenomes.txt`,
        `só ${sobrenomes.length} nomes (mínimo ${minimo.sobrenomes})`,
      );
    }
    listas[nac] = { prenomes, sobrenomes };
  }
  const apelidos = lerLista(ler('brasileiro-apelidos.txt'));
  semRepeticao('brasileiro-apelidos.txt', apelidos);
  const bloqueados = lerLista(ler('bloqueados.txt')).map((b) => b.toLowerCase());
  for (const b of bloqueados) {
    if (b.split(/\s+/).length < 2)
      throw new ErroDados('bloqueados.txt', `"${b}" não é prenome + sobrenome`);
  }
  const completas: Record<Nacionalidade, ListaNomes> = {
    brasileiro: listas.brasileiro ?? { prenomes: [], sobrenomes: [] },
    portugues: listas.portugues ?? { prenomes: [], sobrenomes: [] },
    espanhol: listas.espanhol ?? { prenomes: [], sobrenomes: [] },
    ingles: listas.ingles ?? { prenomes: [], sobrenomes: [] },
    italiano: listas.italiano ?? { prenomes: [], sobrenomes: [] },
    alemao: listas.alemao ?? { prenomes: [], sobrenomes: [] },
    'centro-europeu': listas['centro-europeu'] ?? { prenomes: [], sobrenomes: [] },
  };
  return { listas: completas, apelidos, bloqueados };
};
