import type { LigaGridiron } from '../../../data/tipos';
import type { EstadoRng } from '../../core/rng';
import type { Rodada } from '../../core/tipos';
import type { ResultadoGridiron } from '../classificacao';
import type { RelatorioEntressafra, TecnicoGridiron } from '../entressafra';
import type { FaseJogada } from '../playoffs';
import type { PlanoDeJogo, TimeGridiron } from '../tipos';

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

export type SaveGridiron = {
  formato: 'prancheta-gridiron';
  versao: 1;
  semente: string;
  rng: EstadoRng;
  ano: number;
  /** Semana da temporada (0 = primeira); conta também as semanas de mata-mata. */
  semana: number;
  /** 'fim': todas as divisões acabaram e falta virar a temporada. */
  fase: 'temporada' | 'fim';
  times: TimeGridiron[];
  tetos: Partial<Record<LigaGridiron, number>>;
  tecnico: TecnicoGridiron;
  plano: PlanoDeJogo;
  divisoes: EstadoDivisao[];
  /** Posição de cada time da Liga Nacional na divisão no ano anterior (monta a tabela). */
  posicoesNacional: Record<string, number>;
  /** O que aconteceu na última entressafra (mostrado no Escritório). */
  relatorio: RelatorioEntressafra | null;
};
