import { comEdicao, type PacoteDeEdicoes } from '../../../data/edicoes';
import { TIMES_GRIDIRON } from '../../../data/gerado/gridiron-times';
import { historiaVazia, retrospectoVazio } from '../../core/historia';
import { Rng } from '../../core/rng';
import { folhaDoTime, tetosIniciais } from '../economia';
import { criarTimesGridiron } from '../geracao';
import { DIVISOES_GRIDIRON } from '../ligas';
import { gruposDaDivisao, semanasDaDivisao } from '../temporada';
import { PLANO_PADRAO, type TimeGridiron } from '../tipos';
import { folhaETeto } from './consultas';
import { abrirMercado } from './mercado';
import type { EstadoDivisao, SaveGridiron } from './tipos';

/** Reputação com que o técnico humano estreia (doc 04, seção 8: quem chega a uma liga começa perto de 45). */
export const REPUTACAO_INICIAL = 45;

/** Monta a tabela de todas as divisões para a temporada do save. */
export const divisoesDaTemporada = (
  save: Pick<SaveGridiron, 'times' | 'ano' | 'posicoesNacional' | 'semente'>,
): EstadoDivisao[] => {
  const posicoes = new Map(Object.entries(save.posicoesNacional));
  return DIVISOES_GRIDIRON.map((def) => {
    const rng = Rng.daSemente(
      `${save.semente}:tabela:${def.liga}-${String(def.divisao)}:${String(save.ano)}`,
    );
    const grupos = gruposDaDivisao(save.times, def);
    return {
      liga: def.liga,
      divisao: def.divisao,
      semanas: semanasDaDivisao(rng, def, grupos, save.ano, posicoes),
      resultados: [],
      sementes: null,
      fases: [],
      fim: false,
    };
  });
};

/** Parte do limite que a folha do clube do técnico pode ocupar na estreia. */
const FOLHA_NA_ESTREIA = 0.95;

/**
 * Um em cada cinco elencos sorteados passa do limite de folha, e o técnico começaria sem poder
 * contratar ninguém. No clube dele, os salários encolhem na mesma proporção até sobrar espaço.
 */
const caberNaFolha = (time: TimeGridiron, limite: number): void => {
  const fator = (limite * FOLHA_NA_ESTREIA) / folhaDoTime(time);
  if (fator >= 1) return;
  for (const j of time.elenco) j.salario = Math.floor(j.salario * fator * 10_000) / 10_000;
};

export type OpcoesNovoGridiron = {
  nomeTecnico: string;
  timeId: string;
  semente: string;
  /** Edições do editor de times (nome, sigla, cidade e cores), aplicadas antes de gerar os elencos. */
  edicoes?: PacoteDeEdicoes;
  /** Semana do desafio, quando a partida é um desafio. */
  desafio?: string;
};

/** Carreira nova: o técnico humano assume o time escolhido (a carreira clássica começa na D3 do Brasil). */
export const novoJogoGridiron = (o: OpcoesNovoGridiron): SaveGridiron => {
  const rng = Rng.daSemente(o.semente);
  const ano = 1;
  const dados = TIMES_GRIDIRON.map((d) => comEdicao(d, o.edicoes));
  const times = criarTimesGridiron(rng.derivar('times'), dados, ano);
  const meu = times.find((t) => t.id === o.timeId);
  if (meu === undefined) throw new Error(`time desconhecido: ${o.timeId}`);
  meu.reputacao = REPUTACAO_INICIAL;
  const base = { times, ano, posicoesNacional: {}, semente: o.semente };
  const save: SaveGridiron = {
    formato: 'prancheta-gridiron',
    versao: 6,
    semente: o.semente,
    rng: rng.derivar('jogo').estado(),
    ano,
    semana: 0,
    fase: 'temporada',
    times,
    tetos: tetosIniciais(times),
    tecnico: {
      nome: o.nomeTecnico,
      timeId: meu.id,
      reputacao: REPUTACAO_INICIAL,
      ruins: 0,
      historico: [],
      titulos: [],
      convites: [],
    },
    plano: PLANO_PADRAO,
    divisoes: divisoesDaTemporada(base),
    posicoesNacional: {},
    relatorio: null,
    livres: [],
    multas: 0,
    trocas: [],
    entressafra: null,
    numeros: {},
    carreiras: {},
    premios: [],
    historia: historiaVazia(),
    retrospecto: retrospectoVazio(),
    desafio: o.desafio ?? null,
    extrato: [],
    estruturas: {},
  };
  caberNaFolha(meu, folhaETeto(save, meu).limite);
  abrirMercado(save);
  return save;
};

/** Times da carreira clássica: os 24 da Grande Liga Brasileira D3. */
export const timesDaCarreiraClassica = (): typeof TIMES_GRIDIRON =>
  TIMES_GRIDIRON.filter((t) => t.liga === 'BR' && t.divisao === 3);
