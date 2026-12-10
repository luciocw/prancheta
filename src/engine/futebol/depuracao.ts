import type { CorUniforme } from '../../data/paleta';
import type { Escudo } from '../../data/tipos';
import { Rng } from '../core/rng';
import { saldo, type LinhaTabela } from '../core/tabela';
import { forcaDoTime } from './geracao';
import { criarLiga, simularTemporadaDaLiga } from './liga';

export type LinhaDepuracao = LinhaTabela & {
  saldo: number;
  nome: string;
  sigla: string;
  cores: readonly [CorUniforme, CorUniforme];
  escudo: Escudo;
  forca: number;
  /** Posição do clube na ordem de força do início da temporada (1 = favorito). */
  ordemInicial: number;
};

export type DivisaoDepuracao = {
  linhas: LinhaDepuracao[];
  golsPorJogo: number;
  sobem: number;
  caem: number;
};

export type ResumoDepuracao = { semente: number; divisoes: DivisaoDepuracao[] };

/** Temporada das quatro divisões do Brasil, só com a IA, para a tela de depuração (Fase 1). */
export const temporadaDeDepuracao = (semente: number): ResumoDepuracao => {
  const rng = Rng.daSemente(semente);
  const liga = criarLiga(rng, 'BR', 1);
  const { tabelas } = simularTemporadaDaLiga(rng, liga);
  const divisoes = tabelas.map((tabela, i): DivisaoDepuracao => {
    const ordem = liga.divisoes[i] ?? [];
    const linhas = tabela.map((l): LinhaDepuracao => {
      const c = liga.clubes.get(l.clubeId);
      return {
        ...l,
        saldo: saldo(l),
        nome: c?.dados.nome ?? l.clubeId,
        sigla: c?.dados.sigla ?? '',
        cores: c?.dados.cores ?? ['branco', 'preto'],
        escudo: c?.dados.escudo ?? { formato: 'classico', padrao: 'liso' },
        forca: c === undefined ? 0 : Math.round(forcaDoTime(c.elenco)),
        ordemInicial: ordem.indexOf(l.clubeId) + 1,
      };
    });
    const gols = tabela.reduce((s, l) => s + l.golsPro, 0);
    const jogos = tabela.reduce((s, l) => s + l.jogos, 0) / 2;
    return {
      linhas,
      golsPorJogo: jogos === 0 ? 0 : gols / jogos,
      sobem: i === 0 ? 0 : 3,
      caem: i === tabelas.length - 1 ? 0 : 3,
    };
  });
  return { semente, divisoes };
};
