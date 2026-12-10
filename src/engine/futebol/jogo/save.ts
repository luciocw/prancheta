import { PAISES_FUTEBOL } from '../../../data/tipos';
import {
  CORES_UNIFORME,
  FORMATOS_ESCUDO,
  PADROES_ESCUDO,
  type CorUniforme,
} from '../../../data/paleta';
import {
  booleano,
  lista,
  literal,
  numero,
  objeto,
  ouNulo,
  par,
  quadra,
  registro,
  texto,
  uniao,
  umDe,
  type Resultado,
  type Validador,
} from '../../core/validacao';
import type { Situacao } from '../../core/tipos';
import {
  FORMACOES,
  POSTURAS,
  type Escalacao,
  type EstiloFutebol,
  type JogadorFutebol,
  type Titular,
} from '../tipos';
import type {
  ClubeFutebol,
  CompeticaoLiga,
  ControleTecnico,
  DataDoCalendario,
  JogoDisputado,
  RegistroTemporada,
  ResumoDoJogo,
  SaveFutebol,
  TecnicoFutebol,
} from './tipos';

export const VERSAO_ATUAL = 1;

const CORES = Object.keys(CORES_UNIFORME).filter((c): c is CorUniforme => c in CORES_UNIFORME);
const posicao = umDe(['G', 'D', 'M', 'A']);
const paisOrigem = umDe([
  'BR',
  'EN',
  'ES',
  'IT',
  'DE',
  'PT',
  'AR',
  'UY',
  'CL',
  'CO',
  'US',
  'MX',
  'AT',
  'CZ',
  'HU',
  'SK',
]);

const situacao: Validador<Situacao> = uniao<Situacao>([
  objeto((ler) => ({ tipo: ler('tipo', literal('disponivel')) })),
  objeto((ler) => ({ tipo: ler('tipo', literal('lesionado')), semanas: ler('semanas', numero) })),
  objeto((ler) => ({ tipo: ler('tipo', literal('suspenso')), jogos: ler('jogos', numero) })),
]);

const jogador: Validador<JogadorFutebol> = objeto((ler) => ({
  id: ler('id', texto),
  esporte: ler('esporte', literal('futebol')),
  nome: ler('nome', texto),
  nacionalidade: ler('nacionalidade', paisOrigem),
  idade: ler('idade', numero),
  posicao: ler('posicao', posicao),
  forca: ler('forca', numero),
  condicao: ler('condicao', numero),
  moral: ler('moral', umDe(['baixa', 'normal', 'alta'])),
  disciplina: ler('disciplina', umDe(['calmo', 'normal', 'esquentado'])),
  salario: ler('salario', numero),
  contratoAte: ler('contratoAte', numero),
  situacao: ler('situacao', situacao),
  amarelos: ler('amarelos', numero),
}));

const titular: Validador<Titular> = objeto((ler) => ({
  jogadorId: ler('jogadorId', texto),
  lugar: ler('lugar', posicao),
}));

const escalacao: Validador<Escalacao> = objeto((ler) => ({
  formacao: ler('formacao', umDe(FORMACOES)),
  postura: ler('postura', umDe(POSTURAS)),
  titulares: ler('titulares', lista(titular)),
  banco: ler('banco', lista(texto)),
}));

const estilo: Validador<EstiloFutebol> = objeto((ler) => ({
  postura: ler('postura', umDe(POSTURAS)),
  formacao: ler('formacao', umDe(FORMACOES)),
}));

const controle: Validador<ControleTecnico> = uniao<ControleTecnico>([
  objeto((ler) => ({
    tipo: ler('tipo', literal('humano')),
    inicio: ler('inicio', umDe(['sorteio', 'livre'])),
  })),
  objeto((ler) => ({ tipo: ler('tipo', literal('ia')) })),
]);

const tecnico: Validador<TecnicoFutebol> = objeto((ler) => ({
  id: ler('id', texto),
  nome: ler('nome', texto),
  controle: ler('controle', controle),
  reputacao: ler('reputacao', numero),
  estilo: ler('estilo', estilo),
  clubeId: ler('clubeId', ouNulo(texto)),
}));

const clube: Validador<ClubeFutebol> = objeto((ler) => ({
  id: ler('id', texto),
  nome: ler('nome', texto),
  sigla: ler('sigla', texto),
  cidade: ler('cidade', texto),
  pais: ler('pais', umDe(PAISES_FUTEBOL)),
  cores: ler('cores', par(umDe(CORES), umDe(CORES))),
  escudo: ler(
    'escudo',
    objeto((l) => ({
      formato: l('formato', umDe(FORMATOS_ESCUDO)),
      padrao: l('padrao', umDe(PADROES_ESCUDO)),
    })),
  ),
  divisao: ler('divisao', numero),
  prestigio: ler('prestigio', numero),
  elenco: ler('elenco', lista(texto)),
  tecnicoId: ler('tecnicoId', texto),
  moral: ler('moral', umDe(['baixa', 'normal', 'alta'])),
  escalacao: ler('escalacao', ouNulo(escalacao)),
}));

const jogoDisputado: Validador<JogoDisputado> = objeto((ler) => ({
  rodada: ler('rodada', numero),
  mandante: ler('mandante', texto),
  visitante: ler('visitante', texto),
  golsMandante: ler('golsMandante', numero),
  golsVisitante: ler('golsVisitante', numero),
}));

const jogoMarcado = objeto((ler) => ({
  mandante: ler('mandante', texto),
  visitante: ler('visitante', texto),
}));

const liga: Validador<CompeticaoLiga> = objeto((ler) => ({
  id: ler('id', texto),
  tipo: ler('tipo', literal('liga')),
  pais: ler('pais', umDe(PAISES_FUTEBOL)),
  divisao: ler('divisao', numero),
  clubes: ler('clubes', lista(texto)),
  rodadas: ler('rodadas', lista(lista(jogoMarcado))),
  jogos: ler('jogos', lista(jogoDisputado)),
  artilharia: ler('artilharia', registro(numero)),
  sobem: ler('sobem', numero),
  caem: ler('caem', numero),
}));

const data: Validador<DataDoCalendario> = objeto((ler) => ({
  semana: ler('semana', numero),
  compromissos: ler(
    'compromissos',
    lista(objeto((l) => ({ competicaoId: l('competicaoId', texto), rodada: l('rodada', numero) }))),
  ),
}));

const resumo: Validador<ResumoDoJogo> = objeto((ler) => ({
  competicaoId: ler('competicaoId', texto),
  rodada: ler('rodada', numero),
  mandante: ler('mandante', texto),
  visitante: ler('visitante', texto),
  gols: ler('gols', par(numero, numero)),
  marcadores: ler(
    'marcadores',
    lista(
      objeto((l) => ({
        jogadorId: l('jogadorId', texto),
        minuto: l('minuto', numero),
        lado: l('lado', umDe([0, 1])),
        penalti: l('penalti', booleano),
      })),
    ),
  ),
}));

const registroTemporada: Validador<RegistroTemporada> = objeto((ler) => ({
  temporada: ler('temporada', numero),
  clubeId: ler('clubeId', texto),
  tecnicoId: ler('tecnicoId', texto),
  divisao: ler('divisao', numero),
  posicao: ler('posicao', numero),
  pontos: ler('pontos', numero),
  campeaoDaDivisao: ler('campeaoDaDivisao', texto),
}));

const saveV1: Validador<SaveFutebol> = objeto((ler) => ({
  versao: ler('versao', literal(1)),
  esporte: ler('esporte', literal('futebol')),
  modo: ler(
    'modo',
    objeto((l) => ({ tipo: l('tipo', literal('mundo')), pais: l('pais', umDe(PAISES_FUTEBOL)) })),
  ),
  duracao: ler('duracao', umDe(['completa', 'curta'])),
  rng: ler('rng', quadra(numero)),
  contador: ler('contador', numero),
  temporada: ler('temporada', numero),
  dataAtual: ler('dataAtual', numero),
  situacao: ler('situacao', umDe(['emAndamento', 'fimDeTemporada'])),
  calendario: ler('calendario', lista(data)),
  tecnicos: ler('tecnicos', registro(tecnico)),
  clubes: ler('clubes', registro(clube)),
  jogadores: ler('jogadores', registro(jogador)),
  competicoes: ler('competicoes', registro(liga)),
  ultimosJogos: ler('ultimosJogos', registro(resumo)),
  historico: ler('historico', lista(registroTemporada)),
}));

/**
 * Lê um save vindo do aparelho ou de arquivo: aplica as migrações em cadeia (v1 → v2 → …)
 * e valida o formato final. Nunca confia no que veio de fora.
 */
export const lerSave = (dados: unknown): Resultado<SaveFutebol> => saveV1(dados, 'save');
