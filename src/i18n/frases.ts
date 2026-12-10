import { hashTexto } from '../data/escudo';
import textos from './pt-BR/textos.json';

type Variaveis = Readonly<Record<string, string | number>>;

const ehListaDeTextos = (v: unknown): v is readonly string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

const ehRegistro = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const preencher = (modelo: string, vars: Variaveis): string =>
  modelo.replace(/\{(\w+)\}/g, (inteiro, nome: string) => {
    const v = vars[nome];
    return v === undefined ? inteiro : String(v);
  });

/**
 * Uma frase do banco de textos (`textos.json`), escolhida pela semente: a mesma situação
 * mostra sempre a mesma frase, e situações diferentes variam.
 */
export const frase = (caminho: string, semente: string, vars: Variaveis = {}): string => {
  let atual: unknown = textos;
  for (const parte of caminho.split('.')) {
    if (!ehRegistro(atual)) return caminho;
    atual = atual[parte];
  }
  if (typeof atual === 'string') return preencher(atual, vars);
  if (!ehListaDeTextos(atual) || atual.length === 0) return caminho;
  return preencher(atual[hashTexto(`${caminho}:${semente}`) % atual.length] ?? '', vars);
};
