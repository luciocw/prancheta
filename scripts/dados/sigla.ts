const PALAVRAS_IGNORADAS = new Set([
  'FC',
  'EC',
  'SC',
  'AC',
  'CF',
  'CD',
  'CA',
  'AD',
  'SE',
  'AA',
  'SD',
  'FK',
  'SV',
  'VFB',
  'VFL',
  'TSV',
  'DE',
  'DO',
  'DA',
  'DOS',
  'DAS',
  'DEL',
  'LA',
  'EL',
  'LOS',
  'LAS',
  'DI',
  'THE',
  'OF',
  'E',
  'Y',
]);
const VOGAIS = new Set(['A', 'E', 'I', 'O', 'U']);

export const normalizar = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z ]/g, ' ');

const palavrasUteis = (nome: string): string[] => {
  const todas = normalizar(nome)
    .split(/\s+/)
    .filter((p) => p !== '');
  const uteis = todas.filter((p) => !PALAVRAS_IGNORADAS.has(p));
  return uteis.length > 0 ? uteis : todas;
};

/** Candidatas a sigla, da preferida para a menos preferida (doc 09: primeiras consoantes do nome). */
export const candidatasSigla = (nome: string): string[] => {
  const palavras = palavrasUteis(nome);
  const letras = palavras.join('');
  const candidatas: string[] = [];
  const primeira = letras[0] ?? 'X';
  const consoantes = Array.from(letras.slice(1)).filter((l) => !VOGAIS.has(l));
  if (palavras.length >= 3) {
    candidatas.push(
      palavras
        .slice(0, 3)
        .map((p) => p[0] ?? '')
        .join(''),
    );
  }
  if (palavras.length === 2) {
    const [a = '', b = ''] = palavras;
    const consB = Array.from(b.slice(1)).filter((l) => !VOGAIS.has(l));
    const consA = Array.from(a.slice(1)).filter((l) => !VOGAIS.has(l));
    candidatas.push(`${a[0] ?? ''}${b[0] ?? ''}${consB[0] ?? b[1] ?? ''}`);
    candidatas.push(`${a[0] ?? ''}${consA[0] ?? ''}${b[0] ?? ''}`);
  }
  for (let i = 0; i < consoantes.length; i++) {
    for (let j = i + 1; j < consoantes.length; j++) {
      candidatas.push(`${primeira}${consoantes[i] ?? ''}${consoantes[j] ?? ''}`);
    }
  }
  for (let i = 1; i < letras.length; i++) {
    for (let j = i + 1; j < letras.length; j++) {
      candidatas.push(`${primeira}${letras[i] ?? ''}${letras[j] ?? ''}`);
    }
  }
  return [...new Set(candidatas.filter((c) => /^[A-Z]{3}$/.test(c)))];
};

/** Gera siglas únicas dentro de um conjunto de nomes, na ordem dada. */
export const gerarSiglas = (nomes: readonly string[]): Map<string, string> => {
  const usadas = new Set<string>();
  const resultado = new Map<string, string>();
  for (const nome of nomes) {
    const escolhida = candidatasSigla(nome).find((c) => !usadas.has(c));
    if (escolhida === undefined) {
      throw new Error(`não achei sigla livre para "${nome}"`);
    }
    usadas.add(escolhida);
    resultado.set(nome, escolhida);
  }
  return resultado;
};

export const idDoNome = (prefixo: string, nome: string): string =>
  `${prefixo}-${normalizar(nome).trim().toLowerCase().replace(/\s+/g, '-')}`;
