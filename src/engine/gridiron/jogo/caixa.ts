import { ECONOMIA, folhaDoTime, receitaBase, temTeto } from '../economia';
import { ESTRUTURA, NIVEL_MAXIMO, SEM_ESTRUTURA, type Estrutura, type Setor } from '../estrutura';
import type { TimeGridiron } from '../tipos';
import { meuTime, minhaDivisao } from './clube';
import type { SaveGridiron, SemanaDeCaixa } from './tipos';

/** O caixa do clube do técnico, semana a semana (doc 04, seção 6, Fase 14). */
const PARTES = {
  /** Metade da receita chega em parcelas iguais; a bilheteria, só nos jogos em casa. */
  cotas: 0.5,
  bilheteria: 0.4,
} as const;

/** Preço de um relatório de olheiro, em fração da receita base. */
const CUSTO_DO_RELATORIO = 0.005;

const arredondar = (x: number): number => Math.round(x * 1000) / 1000;

export const estruturaDe = (save: SaveGridiron, timeId: string): Estrutura =>
  save.estruturas[timeId] ?? SEM_ESTRUTURA;

/** Receita de referência: nas ligas com teto, ela é dividida por igual entre os times. */
const receitaDeReferencia = (save: SaveGridiron, t: TimeGridiron): number => {
  if (!temTeto(t.liga)) return receitaBase(t);
  const lista = save.times.filter((x) => x.liga === t.liga && x.divisao === t.divisao);
  return lista.reduce((s, x) => s + receitaBase(x), 0) / Math.max(1, lista.length);
};

/** Entradas e saídas de uma semana da temporada regular; o resto do ano se acerta no fechamento. */
export const semanaDeCaixa = (save: SaveGridiron): SemanaDeCaixa | null => {
  const t = meuTime(save);
  const d = minhaDivisao(save);
  const semana = d?.semanas[save.semana];
  if (t === undefined || d === undefined || semana === undefined) return null;
  const receita = receitaDeReferencia(save, t);
  const emCasa = d.semanas.flat().filter((j) => j.mandante === t.id).length;
  const jogaEmCasa = semana.some((j) => j.mandante === t.id);
  const estadio = estruturaDe(save, t.id).estadio * ESTRUTURA.estadio * receitaBase(t);
  return {
    semana: save.semana + 1,
    cotas: arredondar((receita * PARTES.cotas) / d.semanas.length),
    bilheteria: jogaEmCasa ? arredondar((receita * PARTES.bilheteria + estadio) / emCasa) : 0,
    folha: arredondar(folhaDoTime(t) / d.semanas.length),
    operacional: arredondar((receitaBase(t) * ECONOMIA.operacional) / d.semanas.length),
  };
};

export const saldoDaSemana = (s: SemanaDeCaixa): number =>
  s.cotas + s.bilheteria - s.folha - s.operacional;

/** O dinheiro de hoje: o caixa do começo do ano, o que entrou e saiu e as dispensas a pagar. */
export const caixaDeHoje = (save: SaveGridiron): number => {
  const t = meuTime(save);
  return t === undefined
    ? 0
    : t.caixa - save.multas + save.extrato.reduce((s, x) => s + saldoDaSemana(x), 0);
};

/** Preço do próximo nível de um setor; null quando ele já está no máximo. */
export const custoDaObra = (save: SaveGridiron, setor: Setor): number | null => {
  const t = meuTime(save);
  if (t === undefined) return null;
  const nivel = estruturaDe(save, t.id)[setor];
  const fracao = nivel >= NIVEL_MAXIMO ? undefined : ESTRUTURA.custo[nivel];
  return fracao === undefined ? null : arredondar(fracao * receitaBase(t));
};

export const podeInvestir = (save: SaveGridiron, setor: Setor): boolean => {
  const custo = custoDaObra(save, setor);
  return save.fase === 'temporada' && custo !== null && custo <= caixaDeHoje(save);
};

/** Sobe um setor de nível e paga na hora. */
export const investir = (atual: SaveGridiron, setor: Setor): SaveGridiron => {
  const custo = custoDaObra(atual, setor);
  if (custo === null || !podeInvestir(atual, setor)) return atual;
  const save = structuredClone(atual);
  const t = meuTime(save);
  if (t === undefined) return atual;
  t.caixa = arredondar(t.caixa - custo);
  const antes = estruturaDe(save, t.id);
  save.estruturas[t.id] = { ...antes, [setor]: antes[setor] + 1 };
  return save;
};

/** Quantos relatórios ainda dá para pedir nesta entressafra e quanto custa cada um. */
export const relatorios = (save: SaveGridiron): { restam: number; custo: number } => {
  const t = meuTime(save);
  const escolha = save.entressafra?.escolha;
  if (t === undefined || escolha === null || escolha === undefined) return { restam: 0, custo: 0 };
  const total =
    ESTRUTURA.relatorios + ESTRUTURA.relatoriosPorNivel * estruturaDe(save, t.id).olheiros;
  return {
    restam: Math.max(0, total - escolha.relatorios),
    custo: arredondar(CUSTO_DO_RELATORIO * receitaBase(t)),
  };
};

export const podePedirRelatorio = (save: SaveGridiron, jogadorId: string): boolean => {
  const { restam, custo } = relatorios(save);
  const c = save.entressafra?.escolha?.candidatos.find((x) => x.jogador.id === jogadorId);
  return restam > 0 && custo <= caixaDeHoje(save) && c !== undefined && c.margem > 1;
};

/** O olheiro vê o calouro de perto: a faixa cai para um ponto de cada lado. */
export const pedirRelatorio = (atual: SaveGridiron, jogadorId: string): SaveGridiron => {
  if (!podePedirRelatorio(atual, jogadorId)) return atual;
  const save = structuredClone(atual);
  const t = meuTime(save);
  const escolha = save.entressafra?.escolha;
  const c = escolha?.candidatos.find((x) => x.jogador.id === jogadorId);
  if (t === undefined || escolha === null || escolha === undefined || c === undefined) return atual;
  t.caixa = arredondar(t.caixa - relatorios(save).custo);
  escolha.relatorios++;
  // O erro que sobra vem da opinião geral, sem gastar sorteio: pedir ou não pedir não muda o futuro.
  c.centro = c.jogador.forca + Math.sign(c.geral - c.jogador.forca);
  c.margem = 1;
  escolha.candidatos.sort((a, b) => b.centro - a.centro);
  return save;
};
