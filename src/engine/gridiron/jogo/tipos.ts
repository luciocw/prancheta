import type { LigaGridiron } from '../../../data/tipos';
import type { Historia, Retrospecto } from '../../core/historia';
import type { EstadoRng } from '../../core/rng';
import type { Rodada } from '../../core/tipos';
import type { ResultadoGridiron } from '../classificacao';
import type { RelatorioEntressafra, TecnicoGridiron } from '../entressafra';
import type { Estrutura } from '../estrutura';
import type { Numeros } from '../numeros';
import type { FaseJogada } from '../playoffs';
import type { JogadorGridiron, PlanoDeJogo, PosicaoGridiron, TimeGridiron } from '../tipos';

/** Uma divisão durante a temporada: tabela, resultados e mata-mata. */
export type EstadoDivisao = {
  liga: LigaGridiron;
  divisao: number;
  semanas: Rodada[];
  resultados: ResultadoGridiron[];
  /** Cabeças de chave, definidos quando acaba a temporada regular. */
  sementes: string[][] | null;
  fases: FaseJogada[];
  fim: boolean;
};

/** Calouro à vista: a Força real fica escondida, e o técnico vê a faixa em volta de `centro`. */
export type Candidato = {
  jogador: JogadorGridiron;
  /** Opinião geral, que os outros clubes usam. */
  geral: number;
  /** Opinião do olheiro do técnico, e quantos pontos a faixa tem para cada lado. */
  centro: number;
  margem: number;
};

/** Entradas e saídas de uma semana da temporada regular, em milhões. */
export type SemanaDeCaixa = {
  semana: number;
  cotas: number;
  bilheteria: number;
  folha: number;
  operacional: number;
};

export const TIPOS_DE_ESCOLHA = ['draft', 'peneira', 'dispensados'] as const;

export type EscolhaDeCalouros = {
  tipo: (typeof TIPOS_DE_ESCOLHA)[number];
  candidatos: Candidato[];
  /** Quantos o técnico pode levar. */
  vagas: number;
  /** Draft: escolhas já feitas por todos os clubes. */
  vez: number;
  /** Draft: o que os outros clubes levaram desde a última escolha do técnico. */
  ultimas: { timeId: string; nome: string; posicao: PosicaoGridiron }[];
  /** Relatórios de olheiro já pedidos. */
  relatorios: number;
  /** Draft: dono de cada escolha, na ordem (as trocas mudam os donos). */
  donos: string[];
  /** Draft: clubes que já trocaram escolhas com o técnico. */
  parceiros: string[];
};

export type EntressafraAberta = {
  /** Clube que o técnico dirigia quando a temporada acabou, e quem estava no elenco. */
  clube: string | null;
  antes: JogadorGridiron[];
  ordem: string[];
  livres: JogadorGridiron[];
  /** null: o técnico ainda não disse se escolhe ou deixa com o auxiliar. */
  escolha: EscolhaDeCalouros | null;
};

export const PREMIOS = ['melhor', 'defensor', 'revelacao', 'selecao'] as const;
export type Premio = (typeof PREMIOS)[number];

export type Homenageado = {
  jogadorId: string;
  nome: string;
  posicao: PosicaoGridiron;
  timeId: string;
};

export type PremiosDaDivisao = {
  ano: number;
  liga: LigaGridiron;
  divisao: number;
  melhor: Homenageado;
  defensor: Homenageado;
  /** Melhor jogador de até 23 anos. */
  revelacao: Homenageado | null;
  /** Os 24 melhores, um time inteiro. */
  selecao: Homenageado[];
};

export type TemporadaDoJogador = {
  ano: number;
  timeId: string;
  jogos: number;
  forca: number;
  numeros: Numeros;
  titulo: boolean;
  premios: Premio[];
};

export type SaveGridiron = {
  formato: 'prancheta-gridiron';
  versao: 6;
  semente: string;
  rng: EstadoRng;
  ano: number;
  /** Semana da temporada (0 = primeira); conta também as semanas de mata-mata. */
  semana: number;
  /**
   * 'fim': todas as divisões acabaram e falta virar a temporada. 'escolhas': a temporada virou e
   * faltam os convites e os calouros.
   */
  fase: 'temporada' | 'fim' | 'escolhas';
  times: TimeGridiron[];
  tetos: Partial<Record<LigaGridiron, number>>;
  tecnico: TecnicoGridiron;
  plano: PlanoDeJogo;
  divisoes: EstadoDivisao[];
  /** Posição de cada time da Liga Nacional na divisão no ano anterior (monta a tabela). */
  posicoesNacional: Record<string, number>;
  /** O que aconteceu na última entressafra (mostrado no Escritório). */
  relatorio: RelatorioEntressafra | null;
  /** Agentes livres e importados disponíveis para o clube do técnico. */
  livres: JogadorGridiron[];
  /** Salários deste ano de quem o técnico dispensou: continuam na folha, em milhões. */
  multas: number;
  /** Clubes com quem o técnico já trocou nesta temporada. */
  trocas: string[];
  /** O que falta da entressafra enquanto a fase é 'escolhas'. */
  entressafra: EntressafraAberta | null;
  /** Números da temporada regular em curso, por jogador, nas seis ligas. */
  numeros: Record<string, Numeros>;
  /** Temporadas passadas de quem está ou já esteve no clube do técnico. */
  carreiras: Record<string, TemporadaDoJogador[]>;
  /** Semanas de caixa do clube do técnico na temporada em curso. */
  extrato: SemanaDeCaixa[];
  /** O que cada clube construiu (só os que o técnico dirigiu). */
  estruturas: Record<string, Estrutura>;
  /** Prêmios da divisão do técnico, uma entrada por temporada. */
  premios: PremiosDaDivisao[];
  /** Livro de recordes: campeões, marcas e goleadas (Fase 17). */
  historia: Historia;
  /** Tudo o que o técnico já jogou. */
  retrospecto: Retrospecto;
  /** Semana do desafio ("2026-S52"); null numa carreira comum. */
  desafio: string | null;
};
