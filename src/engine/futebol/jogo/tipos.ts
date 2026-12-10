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
};

export type SaveFutebol = {
  versao: 1;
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
};
