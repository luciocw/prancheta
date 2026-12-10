import {
  ehCorUniforme,
  FORMATOS_ESCUDO,
  PADROES_ESCUDO,
  type CorUniforme,
  type FormatoEscudo,
  type PadraoEscudo,
} from './paleta';
import type { TimeBase } from './tipos';

/** O que o editor de times muda num time (doc 06, Editor de times). */
export type EdicaoDeTime = {
  nome: string;
  sigla: string;
  cidade: string;
  cores: readonly [CorUniforme, CorUniforme];
  formato: FormatoEscudo;
  padrao: PadraoEscudo;
};

export const ESPORTES_DAS_EDICOES = ['futebol', 'gridiron'] as const;
export type EsporteDasEdicoes = (typeof ESPORTES_DAS_EDICOES)[number];

/** Pacote exportável: as edições valem para novos jogos. Cada esporte tem o seu. */
export type PacoteDeEdicoes = {
  formato: 'prancheta-edicoes';
  versao: 1;
  esporte: EsporteDasEdicoes;
  times: Readonly<Record<string, EdicaoDeTime>>;
};

export const pacoteVazio = (esporte: EsporteDasEdicoes): PacoteDeEdicoes => ({
  formato: 'prancheta-edicoes',
  versao: 1,
  esporte,
  times: {},
});

export const PACOTE_VAZIO: PacoteDeEdicoes = pacoteVazio('futebol');

export const LIMITE_NOME = 28;
export const LIMITE_CIDADE = 32;

export type ErroDeEdicao = 'nomeVazio' | 'nomeLongo' | 'nomeRepetido' | 'sigla' | 'cidade';

const SIGLA_VALIDA = /^[A-Z0-9ÁÂÃÉÊÍÓÔÕÚÇ]{2,4}$/u;

/** O time com as edições aplicadas (o escudo e as cores do editor por cima dos dados). */
export const comEdicao = <T extends TimeBase>(dados: T, pacote: PacoteDeEdicoes | undefined): T => {
  const e = pacote?.times[dados.id];
  if (e === undefined) return dados;
  return {
    ...dados,
    nome: e.nome,
    sigla: e.sigla,
    cidade: e.cidade,
    cores: e.cores,
    escudo: { formato: e.formato, padrao: e.padrao },
  };
};

export const edicaoDe = (dados: TimeBase): EdicaoDeTime => ({
  nome: dados.nome,
  sigla: dados.sigla,
  cidade: dados.cidade,
  cores: dados.cores,
  formato: dados.escudo.formato,
  padrao: dados.escudo.padrao,
});

/** Confere uma edição contra os outros times (o nome é único no jogo). */
export const errosDaEdicao = (
  id: string,
  e: EdicaoDeTime,
  times: readonly TimeBase[],
  pacote: PacoteDeEdicoes,
): ErroDeEdicao[] => {
  const erros: ErroDeEdicao[] = [];
  const nome = e.nome.trim();
  if (nome.length === 0) erros.push('nomeVazio');
  if (nome.length > LIMITE_NOME) erros.push('nomeLongo');
  const igual = times.some(
    (t) =>
      t.id !== id && comEdicao(t, pacote).nome.trim().toLowerCase() === nome.toLowerCase(),
  );
  if (igual) erros.push('nomeRepetido');
  if (!SIGLA_VALIDA.test(e.sigla)) erros.push('sigla');
  const cidade = e.cidade.trim();
  if (cidade.length === 0 || cidade.length > LIMITE_CIDADE) erros.push('cidade');
  return erros;
};

export type LeituraDoPacote = { ok: true; pacote: PacoteDeEdicoes } | { ok: false };

const texto = (o: object, k: string): string | null => {
  const v: unknown = Reflect.get(o, k);
  return typeof v === 'string' ? v : null;
};

const lerEdicao = (v: unknown): EdicaoDeTime | null => {
  if (typeof v !== 'object' || v === null) return null;
  const nome = texto(v, 'nome');
  const sigla = texto(v, 'sigla');
  const cidade = texto(v, 'cidade');
  const formato = FORMATOS_ESCUDO.find((f) => f === Reflect.get(v, 'formato'));
  const padrao = PADROES_ESCUDO.find((p) => p === Reflect.get(v, 'padrao'));
  const cores: unknown = Reflect.get(v, 'cores');
  if (nome === null || sigla === null || cidade === null) return null;
  if (formato === undefined || padrao === undefined || !Array.isArray(cores)) return null;
  const lista: readonly unknown[] = cores;
  const c1 = lista[0];
  const c2 = lista[1];
  if (lista.length !== 2 || typeof c1 !== 'string' || typeof c2 !== 'string') return null;
  if (!ehCorUniforme(c1) || !ehCorUniforme(c2)) return null;
  if (nome.trim().length === 0 || nome.length > LIMITE_NOME) return null;
  if (!SIGLA_VALIDA.test(sigla) || cidade.length > LIMITE_CIDADE) return null;
  return { nome, sigla, cidade, cores: [c1, c2], formato, padrao };
};

/**
 * Validação na borda de um pacote importado. Times que não existem são ignorados; qualquer
 * campo inválido recusa o pacote inteiro.
 */
export const lerPacote = (
  dados: unknown,
  idsValidos: Readonly<Record<EsporteDasEdicoes, ReadonlySet<string>>>,
): LeituraDoPacote => {
  if (typeof dados !== 'object' || dados === null) return { ok: false };
  if (Reflect.get(dados, 'formato') !== 'prancheta-edicoes') return { ok: false };
  if (Reflect.get(dados, 'versao') !== 1) return { ok: false };
  const esporte = ESPORTES_DAS_EDICOES.find((e) => e === Reflect.get(dados, 'esporte'));
  if (esporte === undefined) return { ok: false };
  const brutos: unknown = Reflect.get(dados, 'times');
  if (typeof brutos !== 'object' || brutos === null) return { ok: false };
  const times: Record<string, EdicaoDeTime> = {};
  for (const [id, v] of Object.entries(brutos)) {
    if (!idsValidos[esporte].has(id)) continue;
    const e = lerEdicao(v);
    if (e === null) return { ok: false };
    times[id] = e;
  }
  return { ok: true, pacote: { ...pacoteVazio(esporte), times } };
};
