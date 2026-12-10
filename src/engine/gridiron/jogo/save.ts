import {
  CORES_UNIFORME,
  FORMATOS_ESCUDO,
  PADROES_ESCUDO,
  type CorUniforme,
} from '../../../data/paleta';
import { LIGAS_GRIDIRON, type LigaGridiron } from '../../../data/tipos';
import type { PaisOrigem } from '../../core/tipos';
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
  umDe,
  type Resultado,
  type Validador,
} from '../../core/validacao';
import type { ConviteGridiron, RelatorioEntressafra, TecnicoGridiron } from '../entressafra';
import type { Confronto, FaseJogada } from '../playoffs';
import {
  ATAQUES,
  DEFESAS,
  POSICOES_GRIDIRON,
  QUARTAS,
  RITMOS,
  type JogadorGridiron,
  type PlanoDeJogo,
  type TimeGridiron,
} from '../tipos';
import type { EstadoDivisao, SaveGridiron } from './tipos';

export const VERSAO_GRIDIRON = 1;

const CORES = Object.keys(CORES_UNIFORME).filter((c): c is CorUniforme => c in CORES_UNIFORME);
const PAISES: readonly PaisOrigem[] = [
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
];
const liga = umDe(LIGAS_GRIDIRON);

const jogador: Validador<JogadorGridiron> = objeto((ler) => ({
  id: ler('id', texto),
  esporte: ler('esporte', literal('gridiron')),
  nome: ler('nome', texto),
  nacionalidade: ler('nacionalidade', umDe(PAISES)),
  idade: ler('idade', numero),
  posicao: ler('posicao', umDe(POSICOES_GRIDIRON)),
  forca: ler('forca', numero),
  importado: ler('importado', booleano),
  lesao: ler('lesao', numero),
  salario: ler('salario', numero),
  contratoAte: ler('contratoAte', numero),
}));

const time: Validador<TimeGridiron> = objeto((ler) => ({
  id: ler('id', texto),
  nome: ler('nome', texto),
  sigla: ler('sigla', texto),
  cidade: ler('cidade', texto),
  cores: ler('cores', par(umDe(CORES), umDe(CORES))),
  escudo: ler(
    'escudo',
    objeto((l) => ({
      formato: l('formato', umDe(FORMATOS_ESCUDO)),
      padrao: l('padrao', umDe(PADROES_ESCUDO)),
    })),
  ),
  liga: ler('liga', liga),
  divisao: ler('divisao', numero),
  grupo: ler('grupo', ouNulo(texto)),
  elenco: ler('elenco', lista(jogador)),
  reputacao: ler('reputacao', numero),
  prestigio: ler('prestigio', numero),
  caixa: ler('caixa', numero),
  recem: ler('recem', booleano),
  ruins: ler('ruins', numero),
}));

/** Tetos salariais por liga: só ligas conhecidas, com valor numérico. */
const tetos: Validador<Partial<Record<LigaGridiron, number>>> = (v, c) => {
  const r = registro(numero)(v, c);
  if (!r.ok) return r;
  const saida: Partial<Record<LigaGridiron, number>> = {};
  for (const l of LIGAS_GRIDIRON) {
    const x = r.valor[l];
    if (x !== undefined) saida[l] = x;
  }
  return { ok: true, valor: saida };
};

const convite: Validador<ConviteGridiron> = objeto((ler) => ({
  timeId: ler('timeId', texto),
  motivo: ler('motivo', umDe(['titulo', 'reputacao', 'demissao'])),
}));

const tecnico: Validador<TecnicoGridiron> = objeto((ler) => ({
  nome: ler('nome', texto),
  timeId: ler('timeId', ouNulo(texto)),
  reputacao: ler('reputacao', numero),
  ruins: ler('ruins', numero),
  historico: ler(
    'historico',
    lista(
      objeto((l) => ({
        ano: l('ano', numero),
        timeId: l('timeId', texto),
        liga: l('liga', liga),
        divisao: l('divisao', numero),
        posicao: l('posicao', numero),
        aproveitamento: l('aproveitamento', numero),
        titulo: l('titulo', booleano),
      })),
    ),
  ),
  titulos: ler(
    'titulos',
    lista(
      objeto((l) => ({
        ano: l('ano', numero),
        timeId: l('timeId', texto),
        liga: l('liga', liga),
        divisao: l('divisao', numero),
      })),
    ),
  ),
  convites: ler('convites', lista(convite)),
}));

const plano: Validador<PlanoDeJogo> = objeto((ler) => ({
  ataque: ler('ataque', umDe(ATAQUES)),
  ritmo: ler('ritmo', umDe(RITMOS)),
  quarta: ler('quarta', umDe(QUARTAS)),
  defesa: ler('defesa', umDe(DEFESAS)),
}));

const confronto: Validador<Confronto> = objeto((ler) => ({
  casa: ler('casa', texto),
  fora: ler('fora', texto),
  neutro: ler('neutro', booleano),
  fase: ler(
    'fase',
    umDe([
      'wildCard',
      'divisional',
      'semifinal',
      'quartas',
      'finalConferencia',
      'final',
      'decisaoAcesso',
    ]),
  ),
  chave: ler('chave', numero),
}));

const faseJogada: Validador<FaseJogada> = objeto((ler) => ({
  confrontos: ler('confrontos', lista(confronto)),
  vencedores: ler('vencedores', lista(texto)),
}));

const jogo = objeto((ler) => ({
  mandante: ler('mandante', texto),
  visitante: ler('visitante', texto),
}));

const divisao: Validador<EstadoDivisao> = objeto((ler) => ({
  liga: ler('liga', liga),
  divisao: ler('divisao', numero),
  semanas: ler('semanas', lista(lista(jogo))),
  resultados: ler(
    'resultados',
    lista(
      objeto((l) => ({
        mandante: l('mandante', texto),
        visitante: l('visitante', texto),
        pontosMandante: l('pontosMandante', numero),
        pontosVisitante: l('pontosVisitante', numero),
      })),
    ),
  ),
  sementes: ler('sementes', ouNulo(lista(lista(texto)))),
  fases: ler('fases', lista(faseJogada)),
  fim: ler('fim', booleano),
}));

const relatorio: Validador<RelatorioEntressafra> = objeto((ler) => ({
  aposentados: ler('aposentados', lista(texto)),
  saida: ler('saida', lista(texto)),
  calouros: ler('calouros', lista(texto)),
  importados: ler('importados', lista(texto)),
  receita: ler('receita', numero),
  saldo: ler('saldo', numero),
  demitido: ler('demitido', booleano),
}));

const saveV1: Validador<SaveGridiron> = objeto((ler) => ({
  formato: ler('formato', literal('prancheta-gridiron')),
  versao: ler('versao', literal(1)),
  semente: ler('semente', texto),
  rng: ler('rng', quadra(numero)),
  ano: ler('ano', numero),
  semana: ler('semana', numero),
  fase: ler('fase', umDe(['temporada', 'fim'])),
  times: ler('times', lista(time)),
  tetos: ler('tetos', tetos),
  tecnico: ler('tecnico', tecnico),
  plano: ler('plano', plano),
  divisoes: ler('divisoes', lista(divisao)),
  posicoesNacional: ler('posicoesNacional', registro(numero)),
  relatorio: ler('relatorio', ouNulo(relatorio)),
}));

/**
 * Lê um save do gridiron vindo do aparelho ou de arquivo. Ainda há uma versão só; a próxima
 * mudança de formato entra aqui como migração em cadeia, como no futebol.
 */
export const lerSaveGridiron = (dados: unknown): Resultado<SaveGridiron> => saveV1(dados, 'save');

/** Distingue os dois esportes num arquivo importado. */
export const ehSaveGridiron = (dados: unknown): boolean =>
  typeof dados === 'object' &&
  dados !== null &&
  'formato' in dados &&
  dados.formato === 'prancheta-gridiron';
