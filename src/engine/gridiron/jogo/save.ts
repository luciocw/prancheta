import {
  historiaValida,
  historiaVazia,
  retrospectoValido,
  retrospectoVazio,
  somarTemporada,
  type Historia,
} from '../../core/historia';
import { chaveDaDivisao } from './recordes';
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
  type Leitor,
  type Resultado,
  type Validador,
} from '../../core/validacao';
import {
  DRAFT,
  type ConviteGridiron,
  type RelatorioEntressafra,
  type TecnicoGridiron,
} from '../entressafra';
import type { Confronto, FaseJogada } from '../playoffs';
import {
  ATAQUES,
  DEFESAS,
  ESCALACOES,
  POSICOES_GRIDIRON,
  QUARTAS,
  RITMOS,
  type JogadorGridiron,
  type PlanoDeJogo,
  type TimeGridiron,
} from '../tipos';
import { abrirMercado } from './mercado';
import type { Estrutura } from '../estrutura';
import { ESTATISTICAS, type Numeros } from '../numeros';
import {
  PREMIOS,
  TIPOS_DE_ESCOLHA,
  type EntressafraAberta,
  type EstadoDivisao,
  type Homenageado,
  type PremiosDaDivisao,
  type SaveGridiron,
  type SemanaDeCaixa,
  type TemporadaDoJogador,
} from './tipos';

export const VERSAO_GRIDIRON = 4;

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
type Versao = 1 | 2 | 3 | 4 | 5 | 6;
const liga = umDe(LIGAS_GRIDIRON);

/** Na versão 1 o jogador não tinha escalação à mão nem jogos na temporada. */
const jogadorDa = (versao: Versao): Validador<JogadorGridiron> =>
  objeto((ler) => ({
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
    escalacao: versao === 1 ? 'auto' : ler('escalacao', umDe(ESCALACOES)),
    jogos: versao === 1 ? 0 : ler('jogos', numero),
  }));

const timeDa = (versao: Versao): Validador<TimeGridiron> =>
  objeto((ler) => ({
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
    elenco: ler('elenco', lista(jogadorDa(versao))),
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

const relatorioDa = (versao: Versao): Validador<RelatorioEntressafra> =>
  objeto((ler) => ({
    aposentados: ler('aposentados', lista(texto)),
    saida: ler('saida', lista(texto)),
    calouros: ler('calouros', lista(texto)),
    escolhidos:
      versao >= 3
        ? ler(
            'escolhidos',
            lista(
              objeto((l) => ({
                nome: l('nome', texto),
                posicao: l('posicao', umDe(POSICOES_GRIDIRON)),
                rodada: l('rodada', ouNulo(numero)),
                centro: l('centro', numero),
                margem: versao >= 4 ? l('margem', numero) : 4,
                forca: l('forca', numero),
              })),
            ),
          )
        : [],
    importados: ler('importados', lista(texto)),
    receita: ler('receita', numero),
    saldo: ler('saldo', numero),
    demitido: ler('demitido', booleano),
  }));

/** Aceita uma versão antiga e já devolve a atual. */
const atualizar =
  (versao: 1 | 2 | 3 | 4 | 5): Validador<6> =>
  (v, c) => {
    const r = literal(versao)(v, c);
    return r.ok ? { ok: true, valor: 6 } : r;
  };

/** Antes das trocas de escolhas, cada clube escolhia uma vez por rodada, sempre na mesma ordem. */
const donosSemTrocas = (ler: Leitor, ordem: readonly string[]): string[] =>
  ler('tipo', umDe(TIPOS_DE_ESCOLHA)) === 'draft'
    ? Array.from({ length: DRAFT.rodadas }, () => ordem).flat()
    : [];

const entressafraDa = (versao: Versao): Validador<EntressafraAberta> =>
  objeto((ler) => {
    const ordem = ler('ordem', lista(texto));
    return {
      clube: ler('clube', ouNulo(texto)),
      antes: ler('antes', lista(jogadorDa(4))),
      ordem,
      livres: ler('livres', lista(jogadorDa(4))),
      escolha: ler(
        'escolha',
        ouNulo(
          objeto((l) => ({
            tipo: l('tipo', umDe(TIPOS_DE_ESCOLHA)),
            candidatos: l(
              'candidatos',
              lista(
                objeto((x) => ({
                  jogador: x('jogador', jogadorDa(4)),
                  centro: x('centro', numero),
                  geral: x(versao >= 4 ? 'geral' : 'centro', numero),
                  margem: versao >= 4 ? x('margem', numero) : 4,
                })),
              ),
            ),
            vagas: l('vagas', numero),
            vez: l('vez', numero),
            relatorios: versao >= 4 ? l('relatorios', numero) : 0,
            donos: versao >= 5 ? l('donos', lista(texto)) : donosSemTrocas(l, ordem),
            parceiros: versao >= 5 ? l('parceiros', lista(texto)) : [],
            ultimas: l(
              'ultimas',
              lista(
                objeto((x) => ({
                  timeId: x('timeId', texto),
                  nome: x('nome', texto),
                  posicao: x('posicao', umDe(POSICOES_GRIDIRON)),
                })),
              ),
            ),
          })),
        ),
      ),
    };
  });

/** Só estatísticas conhecidas, com valor numérico. */
const numeros: Validador<Numeros> = (v, c) => {
  const r = registro(numero)(v, c);
  if (!r.ok) return r;
  const saida: Numeros = {};
  for (const e of ESTATISTICAS) {
    const x = r.valor[e];
    if (x !== undefined) saida[e] = x;
  }
  return { ok: true, valor: saida };
};

const temporadaDoJogador: Validador<TemporadaDoJogador> = objeto((ler) => ({
  ano: ler('ano', numero),
  timeId: ler('timeId', texto),
  jogos: ler('jogos', numero),
  forca: ler('forca', numero),
  numeros: ler('numeros', numeros),
  titulo: ler('titulo', booleano),
  premios: ler('premios', lista(umDe(PREMIOS))),
}));

const homenageado: Validador<Homenageado> = objeto((ler) => ({
  jogadorId: ler('jogadorId', texto),
  nome: ler('nome', texto),
  posicao: ler('posicao', umDe(POSICOES_GRIDIRON)),
  timeId: ler('timeId', texto),
}));

const premiosDaDivisao: Validador<PremiosDaDivisao> = objeto((ler) => ({
  ano: ler('ano', numero),
  liga: ler('liga', liga),
  divisao: ler('divisao', numero),
  melhor: ler('melhor', homenageado),
  defensor: ler('defensor', homenageado),
  revelacao: ler('revelacao', ouNulo(homenageado)),
  selecao: ler('selecao', lista(homenageado)),
}));

const semanaDeCaixa: Validador<SemanaDeCaixa> = objeto((ler) => ({
  semana: ler('semana', numero),
  cotas: ler('cotas', numero),
  bilheteria: ler('bilheteria', numero),
  folha: ler('folha', numero),
  operacional: ler('operacional', numero),
}));

const estrutura: Validador<Estrutura> = objeto((ler) => ({
  ct: ler('ct', numero),
  olheiros: ler('olheiros', numero),
  estadio: ler('estadio', numero),
}));

const versaoDe = (dados: unknown): unknown =>
  typeof dados === 'object' && dados !== null && 'versao' in dados ? dados.versao : undefined;

/** Antes da Fase 17: o livro de recordes começa com os títulos do próprio técnico. */
const historiaDoHistorico = (ler: Leitor): Historia =>
  somarTemporada(historiaVazia(), {
    campeoes: ler('tecnico', tecnico).titulos.map((x) => ({
      competicao: chaveDaDivisao(x),
      clubeId: x.timeId,
    })),
    marcas: [],
    placares: [],
  });

const saveDa = (versao: Versao): Validador<SaveGridiron> =>
  objeto((ler) => ({
    formato: ler('formato', literal('prancheta-gridiron')),
    versao: ler('versao', versao === 6 ? literal(6) : atualizar(versao)),
    semente: ler('semente', texto),
    rng: ler('rng', quadra(numero)),
    ano: ler('ano', numero),
    semana: ler('semana', numero),
    fase: ler('fase', umDe(['temporada', 'fim', 'escolhas'])),
    times: ler('times', lista(timeDa(versao))),
    tetos: ler('tetos', tetos),
    tecnico: ler('tecnico', tecnico),
    plano: ler('plano', plano),
    divisoes: ler('divisoes', lista(divisao)),
    posicoesNacional: ler('posicoesNacional', registro(numero)),
    relatorio: ler('relatorio', ouNulo(relatorioDa(versao))),
    livres: versao === 1 ? [] : ler('livres', lista(jogadorDa(4))),
    multas: versao === 1 ? 0 : ler('multas', numero),
    trocas: versao === 1 ? [] : ler('trocas', lista(texto)),
    entressafra: versao >= 3 ? ler('entressafra', ouNulo(entressafraDa(versao))) : null,
    numeros: versao >= 4 ? ler('numeros', registro(numeros)) : {},
    carreiras: versao >= 4 ? ler('carreiras', registro(lista(temporadaDoJogador))) : {},
    premios: versao >= 4 ? ler('premios', lista(premiosDaDivisao)) : [],
    extrato: versao >= 4 ? ler('extrato', lista(semanaDeCaixa)) : [],
    estruturas: versao >= 4 ? ler('estruturas', registro(estrutura)) : {},
    historia: versao >= 6 ? ler('historia', historiaValida) : historiaDoHistorico(ler),
    retrospecto: versao >= 6 ? ler('retrospecto', retrospectoValido) : retrospectoVazio(),
    desafio: versao >= 6 ? ler('desafio', ouNulo(texto)) : null,
  }));

/**
 * Lê um save do gridiron vindo do aparelho ou de arquivo. A versão 1 (antes do mercado do
 * técnico) ganha a escalação automática e uma lista de agentes livres na hora da leitura; a 2
 * (antes de o técnico escolher os calouros) só precisa dos campos novos vazios, e a 3 (antes
 * dos números dos jogadores) também. A 4 (antes das trocas de escolhas) ganha os donos da ordem, e a 5 (antes dos recordes),
 * o livro com os títulos do técnico.
 */
export const lerSaveGridiron = (dados: unknown): Resultado<SaveGridiron> => {
  const versao = versaoDe(dados);
  if (versao !== 1)
    return saveDa(versao === 2 || versao === 3 || versao === 4 || versao === 5 ? versao : 6)(
      dados,
      'save',
    );
  const lido = saveDa(1)(dados, 'save');
  if (lido.ok) abrirMercado(lido.valor);
  return lido;
};

/** Distingue os dois esportes num arquivo importado. */
export const ehSaveGridiron = (dados: unknown): boolean =>
  typeof dados === 'object' &&
  dados !== null &&
  'formato' in dados &&
  dados.formato === 'prancheta-gridiron';
