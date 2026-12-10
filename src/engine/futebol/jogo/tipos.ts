import type { CorUniforme } from '../../../data/paleta';
import type { Escudo, PaisFutebol } from '../../../data/tipos';
import type { EstadoRng } from '../../core/rng';
import type { Moral, Rodada } from '../../core/tipos';
import type { Escalacao, EstiloFutebol, JogadorFutebol } from '../tipos';

export type ControleTecnico = { tipo: 'humano'; inicio: 'sorteio' | 'livre' } | { tipo: 'ia' };

export type TecnicoFutebol = {
  id: string;
  nome: string;
  controle: ControleTecnico;
  /** 0 a 100, numa escala única para o mundo (doc 02, seção 7). */
  reputacao: number;
  estilo: EstiloFutebol;
  clubeId: string | null;
  demissoes: number;
};

/** Confiança da diretoria no técnico atual (doc 02, seção 7). */
export type Diretoria = {
  /** 0 a 100; começa em 50 a cada temporada e a cada técnico novo. */
  confianca: number;
  /** Rodadas seguidas com a confiança abaixo de 15. */
  baixa: number;
  /** Jogos de liga do técnico atual nesta temporada. */
  jogos: number;
};

/** Convite de um clube a um técnico humano, que decide se aceita. */
export type Convite = {
  tecnicoId: string;
  clubeId: string;
  motivo: 'demissao' | 'temporada';
};

/** Fato da carreira de um técnico humano, para o histórico da tela Clube. */
export type EventoDeCarreira = {
  temporada: number;
  /** Data do calendário em que aconteceu (0 = antes da primeira rodada). */
  data: number;
  tecnicoId: string;
  clubeId: string;
  tipo: 'demitidoPorResultado' | 'demitidoPorCaixa' | 'contratado';
};

export type ClubeFutebol = {
  id: string;
  nome: string;
  sigla: string;
  cidade: string;
  pais: PaisFutebol;
  cores: readonly [CorUniforme, CorUniforme];
  escudo: Escudo;
  /** Divisão atual na pirâmide do país (1 = primeira). */
  divisao: number;
  /** Na mesma escala da Força (doc 03, seção 8). */
  prestigio: number;
  elenco: string[];
  tecnicoId: string;
  moral: Moral;
  /** Escalação escolhida pelo técnico humano; a IA escala a cada jogo. */
  escalacao: Escalacao | null;
  financas: FinancasClube;
  diretoria: Diretoria;
};

/** Categorias do extrato do caixa (doc 06, Clube). Positivo entra, negativo sai. */
export const CATEGORIAS_DO_CAIXA = [
  'bilheteria',
  'tv',
  'patrocinio',
  'premios',
  'vendas',
  'salarios',
  'manutencao',
  'operacional',
  'juros',
  'compras',
  'obras',
  'estrutura',
  'multas',
] as const;
export type CategoriaDoCaixa = (typeof CATEGORIAS_DO_CAIXA)[number];

export type LinhaDoExtrato = {
  temporada: number;
  semana: number;
  lancamentos: Partial<Record<CategoriaDoCaixa, number>>;
  saldo: number;
};

export type FinancasClube = {
  saldo: number;
  /** Empréstimo do banco. */
  divida: number;
  capacidade: number;
  ingresso: number;
  /** Centro de treinamento e base: até +4 na Força dos juvenis. */
  estrutura: number;
  obra: { lugares: number; semanas: number } | null;
  semanasNoVermelho: number;
  receitaNaTemporada: number;
  saldoNoInicio: number;
  ultimoPublico: number;
  investiuNaTemporada: boolean;
  /** Últimas 10 datas. */
  extrato: LinhaDoExtrato[];
  /** Compras, vendas e obras desde a última linha do extrato (já estão no saldo). */
  pendentes: Partial<Record<CategoriaDoCaixa, number>>;
};

/** Jogador na lista de transferências; sem clube é um jogador de fora. */
export type ItemDoMercado = { jogadorId: string; clubeId: string | null; preco: number };

/** Proposta de um clube da IA por um jogador do técnico humano. */
export type Proposta = {
  id: string;
  jogadorId: string;
  clubeId: string;
  valor: number;
  semana: number;
};

export type JogoDisputado = {
  rodada: number;
  mandante: string;
  visitante: string;
  golsMandante: number;
  golsVisitante: number;
};

export type CompeticaoLiga = {
  id: string;
  tipo: 'liga';
  pais: PaisFutebol;
  divisao: number;
  clubes: string[];
  rodadas: Rodada[];
  jogos: JogoDisputado[];
  /** Gols por jogador na competição. */
  artilharia: Record<string, number>;
  sobem: number;
  caem: number;
};

export type CompromissoDaData = { competicaoId: string; rodada: number };
export type DataDoCalendario = { semana: number; compromissos: CompromissoDaData[] };

export type Marcador = { jogadorId: string; minuto: number; lado: 0 | 1; penalti: boolean };

/** Resumo da última partida de cada técnico humano, para a manchete do Escritório. */
export type ResumoDoJogo = {
  competicaoId: string;
  rodada: number;
  mandante: string;
  visitante: string;
  gols: readonly [number, number];
  marcadores: Marcador[];
};

export type RegistroTemporada = {
  temporada: number;
  clubeId: string;
  tecnicoId: string;
  divisao: number;
  posicao: number;
  pontos: number;
  campeaoDaDivisao: string;
  desfecho: 'campeao' | 'acesso' | 'meio' | 'rebaixado';
  /** Reputação do técnico depois da virada. */
  reputacao: number;
  artilheiro: { nome: string; gols: number } | null;
};

export type SaveFutebol = {
  versao: 3;
  esporte: 'futebol';
  modo: { tipo: 'mundo'; pais: PaisFutebol };
  duracao: 'completa' | 'curta';
  rng: EstadoRng;
  contador: number;
  temporada: number;
  dataAtual: number;
  situacao: 'emAndamento' | 'fimDeTemporada';
  calendario: DataDoCalendario[];
  tecnicos: Record<string, TecnicoFutebol>;
  clubes: Record<string, ClubeFutebol>;
  jogadores: Record<string, JogadorFutebol>;
  competicoes: Record<string, CompeticaoLiga>;
  ultimosJogos: Record<string, ResumoDoJogo>;
  historico: RegistroTemporada[];
  /** Última semana da temporada cujas contas já foram pagas. */
  semanaPaga: number;
  mercado: ItemDoMercado[];
  propostas: Proposta[];
  /** Recados da semana para o técnico humano (lesão, venda, juvenil…), já com o texto escolhido. */
  noticias: Noticia[];
  convites: Convite[];
  /** Técnico humano com o aparelho na mão (vários técnicos no mesmo aparelho). */
  vez: string;
  carreira: EventoDeCarreira[];
};

export type Noticia = {
  /** Técnico humano a quem o recado se destina. */
  tecnicoId: string;
  chave: string;
  vars: Record<string, string | number>;
  para: string;
};
