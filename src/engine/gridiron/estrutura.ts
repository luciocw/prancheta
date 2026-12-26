/** O que o clube constrói com o caixa (doc 04, seção 6, Fase 14). Só clubes de técnico humano investem. */
export const SETORES = ['ct', 'olheiros', 'estadio'] as const;
export type Setor = (typeof SETORES)[number];
export type Estrutura = Record<Setor, number>;

export const SEM_ESTRUTURA: Estrutura = { ct: 0, olheiros: 0, estadio: 0 };
export const NIVEL_MAXIMO = 3;

export const ESTRUTURA = {
  /** Preço de cada nível, em fração da receita base do clube. */
  custo: [0.08, 0.16, 0.28],
  /** Centro de treino: chance, por nível, de cada jogador de até 28 anos ganhar 1 ponto na virada. */
  ct: 0.1,
  idadeDoCt: 28,
  /** Estádio: receita a mais por nível, em fração da receita base. */
  estadio: 0.04,
  /** Olheiros: parte do erro da opinião geral que some por nível, e a faixa mostrada em cada nível. */
  olheiros: 1 / 6,
  margens: [4, 3, 3, 2],
  /** Relatórios por entressafra: os de base e os que cada nível soma. */
  relatorios: 5,
  relatoriosPorNivel: 2,
} as const;
