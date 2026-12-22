/** O que o protótipo lembra entre visitas: leilões já feitos e quem veio deles. */
const CHAVE = 'prancheta:prototipo-leilao';

export type Memoria = { feitos: readonly string[]; deLeilao: readonly string[] };
const VAZIA: Memoria = { feitos: [], deLeilao: [] };

const textos = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

export const lerMemoria = (): Memoria => {
  try {
    const dados: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (typeof dados !== 'object' || dados === null) return VAZIA;
    return {
      feitos: textos(Reflect.get(dados, 'feitos')),
      deLeilao: textos(Reflect.get(dados, 'deLeilao')),
    };
  } catch {
    return VAZIA;
  }
};

export const gravarMemoria = (m: Memoria): void => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(m));
  } catch {
    // Sem armazenamento, o protótipo só esquece ao recarregar.
  }
};
