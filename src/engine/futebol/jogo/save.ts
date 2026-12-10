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
  type Leitor,
  type Resultado,
  type Validador,
} from '../../core/validacao';
import { diretoriaInicial } from '../carreira/carreira';
import { financasIniciais } from '../economia/financas';
import type { Situacao } from '../../core/tipos';
import {
  FORMACOES,
  POSTURAS,
  type Escalacao,
  type EstiloFutebol,
  type JogadorFutebol,
  type Titular,
} from '../tipos';
import { CATEGORIAS_DO_CAIXA } from './tipos';
import type {
  Convite,
  Diretoria,
  EventoDeCarreira,
  CategoriaDoCaixa,
  ClubeFutebol,
  CompeticaoLiga,
  FinancasClube,
  ItemDoMercado,
  LinhaDoExtrato,
  Noticia,
  Proposta,
  ControleTecnico,
  DataDoCalendario,
  JogoDisputado,
  RegistroTemporada,
  ResumoDoJogo,
  SaveFutebol,
  TecnicoFutebol,
} from './tipos';

export const VERSAO_ATUAL = 2;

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

type JogadorV1 = Omit<JogadorFutebol, 'aVenda' | 'jogos' | 'gols'>;

const camposJogadorV1 = (ler: Leitor): JogadorV1 => ({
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
});

const jogadorV1: Validador<JogadorV1> = objeto(camposJogadorV1);

const jogador: Validador<JogadorFutebol> = objeto((ler) => ({
  ...camposJogadorV1(ler),
  aVenda: ler('aVenda', ouNulo(numero)),
  jogos: ler('jogos', numero),
  gols: ler('gols', numero),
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

type TecnicoV2 = Omit<TecnicoFutebol, 'demissoes'>;

const camposTecnicoV2 = (ler: Leitor): TecnicoV2 => ({
  id: ler('id', texto),
  nome: ler('nome', texto),
  controle: ler('controle', controle),
  reputacao: ler('reputacao', numero),
  estilo: ler('estilo', estilo),
  clubeId: ler('clubeId', ouNulo(texto)),
});

const tecnicoV2: Validador<TecnicoV2> = objeto(camposTecnicoV2);

const tecnico: Validador<TecnicoFutebol> = objeto((ler) => ({
  ...camposTecnicoV2(ler),
  demissoes: ler('demissoes', numero),
}));

type ClubeV2 = Omit<ClubeFutebol, 'diretoria'>;
type ClubeV1 = Omit<ClubeV2, 'financas'>;

const camposClubeV1 = (ler: Leitor): ClubeV1 => ({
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
});

const clubeV1: Validador<ClubeV1> = objeto(camposClubeV1);

const CATEGORIAS: readonly CategoriaDoCaixa[] = CATEGORIAS_DO_CAIXA;

/** Lançamentos do extrato: só categorias conhecidas, com valor numérico. */
const lancamentos: Validador<Partial<Record<CategoriaDoCaixa, number>>> = (v, c) => {
  const r = registro(numero)(v, c);
  if (!r.ok) return r;
  const saida: Partial<Record<CategoriaDoCaixa, number>> = {};
  for (const [k, x] of Object.entries(r.valor)) {
    const chave = CATEGORIAS.find((cat) => cat === k);
    if (chave === undefined) return { ok: false, erro: `${c}.${k}: categoria desconhecida` };
    saida[chave] = x;
  }
  return { ok: true, valor: saida };
};

const linhaDoExtrato: Validador<LinhaDoExtrato> = objeto((ler) => ({
  temporada: ler('temporada', numero),
  semana: ler('semana', numero),
  lancamentos: ler('lancamentos', lancamentos),
  saldo: ler('saldo', numero),
}));

const financas: Validador<FinancasClube> = objeto((ler) => ({
  saldo: ler('saldo', numero),
  divida: ler('divida', numero),
  capacidade: ler('capacidade', numero),
  ingresso: ler('ingresso', numero),
  estrutura: ler('estrutura', numero),
  obra: ler(
    'obra',
    ouNulo(objeto((l) => ({ lugares: l('lugares', numero), semanas: l('semanas', numero) }))),
  ),
  semanasNoVermelho: ler('semanasNoVermelho', numero),
  receitaNaTemporada: ler('receitaNaTemporada', numero),
  saldoNoInicio: ler('saldoNoInicio', numero),
  ultimoPublico: ler('ultimoPublico', numero),
  investiuNaTemporada: ler('investiuNaTemporada', booleano),
  extrato: ler('extrato', lista(linhaDoExtrato)),
  pendentes: ler('pendentes', lancamentos),
}));

const camposClubeV2 = (ler: Leitor): ClubeV2 => ({
  ...camposClubeV1(ler),
  financas: ler('financas', financas),
});

const clubeV2: Validador<ClubeV2> = objeto(camposClubeV2);

const diretoria: Validador<Diretoria> = objeto((ler) => ({
  confianca: ler('confianca', numero),
  baixa: ler('baixa', numero),
  jogos: ler('jogos', numero),
}));

const clube: Validador<ClubeFutebol> = objeto((ler) => ({
  ...camposClubeV2(ler),
  diretoria: ler('diretoria', diretoria),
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

type RegistroV2 = Omit<RegistroTemporada, 'desfecho' | 'reputacao' | 'artilheiro'>;

const camposRegistroV2 = (ler: Leitor): RegistroV2 => ({
  temporada: ler('temporada', numero),
  clubeId: ler('clubeId', texto),
  tecnicoId: ler('tecnicoId', texto),
  divisao: ler('divisao', numero),
  posicao: ler('posicao', numero),
  pontos: ler('pontos', numero),
  campeaoDaDivisao: ler('campeaoDaDivisao', texto),
});

const registroV2: Validador<RegistroV2> = objeto(camposRegistroV2);

const registroTemporada: Validador<RegistroTemporada> = objeto((ler) => ({
  ...camposRegistroV2(ler),
  desfecho: ler('desfecho', umDe(['campeao', 'acesso', 'meio', 'rebaixado'])),
  reputacao: ler('reputacao', numero),
  artilheiro: ler(
    'artilheiro',
    ouNulo(objeto((l) => ({ nome: l('nome', texto), gols: l('gols', numero) }))),
  ),
}));

type SaveV2 = Omit<
  SaveFutebol,
  'versao' | 'tecnicos' | 'clubes' | 'historico' | 'noticias' | 'convites' | 'vez' | 'carreira'
> & {
  versao: 2;
  noticias: NoticiaV2[];
  tecnicos: Record<string, TecnicoV2>;
  clubes: Record<string, ClubeV2>;
  historico: RegistroV2[];
};

type SaveV1 = Omit<
  SaveV2,
  'versao' | 'clubes' | 'jogadores' | 'semanaPaga' | 'mercado' | 'propostas' | 'noticias'
> & {
  versao: 1;
  clubes: Record<string, ClubeV1>;
  jogadores: Record<string, JogadorV1>;
};

type Comum = Omit<SaveV1, 'versao' | 'clubes' | 'jogadores'>;

const camposComuns = (ler: Leitor): Comum => ({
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
  tecnicos: ler('tecnicos', registro(tecnicoV2)),
  competicoes: ler('competicoes', registro(liga)),
  ultimosJogos: ler('ultimosJogos', registro(resumo)),
  historico: ler('historico', lista(registroV2)),
});

const saveV1: Validador<SaveV1> = objeto((ler) => ({
  ...camposComuns(ler),
  versao: ler('versao', literal(1)),
  clubes: ler('clubes', registro(clubeV1)),
  jogadores: ler('jogadores', registro(jogadorV1)),
}));

const itemDoMercado: Validador<ItemDoMercado> = objeto((ler) => ({
  jogadorId: ler('jogadorId', texto),
  clubeId: ler('clubeId', ouNulo(texto)),
  preco: ler('preco', numero),
}));

const proposta: Validador<Proposta> = objeto((ler) => ({
  id: ler('id', texto),
  jogadorId: ler('jogadorId', texto),
  clubeId: ler('clubeId', texto),
  valor: ler('valor', numero),
  semana: ler('semana', numero),
}));

type NoticiaV2 = Omit<Noticia, 'tecnicoId'>;

const noticiaV2: Validador<NoticiaV2> = objeto((ler) => ({
  chave: ler('chave', texto),
  vars: ler('vars', registro(uniao<string | number>([texto, numero]))),
  para: ler('para', texto),
}));

const noticia: Validador<Noticia> = objeto((ler) => ({
  tecnicoId: ler('tecnicoId', texto),
  chave: ler('chave', texto),
  vars: ler('vars', registro(uniao<string | number>([texto, numero]))),
  para: ler('para', texto),
}));

const camposV2 = (ler: Leitor): Omit<SaveV2, 'versao'> => ({
  ...camposComuns(ler),
  clubes: ler('clubes', registro(clubeV2)),
  jogadores: ler('jogadores', registro(jogador)),
  semanaPaga: ler('semanaPaga', numero),
  mercado: ler('mercado', lista(itemDoMercado)),
  propostas: ler('propostas', lista(proposta)),
  noticias: ler('noticias', lista(noticiaV2)),
});

const saveV2: Validador<SaveV2> = objeto((ler) => ({
  ...camposV2(ler),
  versao: ler('versao', literal(2)),
}));

const convite: Validador<Convite> = objeto((ler) => ({
  tecnicoId: ler('tecnicoId', texto),
  clubeId: ler('clubeId', texto),
  motivo: ler('motivo', umDe(['demissao', 'temporada'])),
}));

const eventoDeCarreira: Validador<EventoDeCarreira> = objeto((ler) => ({
  temporada: ler('temporada', numero),
  data: ler('data', numero),
  tecnicoId: ler('tecnicoId', texto),
  clubeId: ler('clubeId', texto),
  tipo: ler('tipo', umDe(['demitidoPorResultado', 'demitidoPorCaixa', 'contratado'])),
}));

const saveV3: Validador<SaveFutebol> = objeto((ler) => ({
  ...camposV2(ler),
  versao: ler('versao', literal(3)),
  tecnicos: ler('tecnicos', registro(tecnico)),
  clubes: ler('clubes', registro(clube)),
  historico: ler('historico', lista(registroTemporada)),
  noticias: ler('noticias', lista(noticia)),
  convites: ler('convites', lista(convite)),
  vez: ler('vez', texto),
  carreira: ler('carreira', lista(eventoDeCarreira)),
}));

/** v1 → v2 (Fase 3): finanças dos clubes, mercado e números da temporada dos jogadores. */
export const migrarV1 = (v1: SaveV1): SaveV2 => ({
  ...v1,
  versao: 2,
  clubes: Object.fromEntries(
    Object.entries(v1.clubes).map(([id, c]) => [
      id,
      { ...c, financas: financasIniciais(c.prestigio, c.divisao) },
    ]),
  ),
  jogadores: Object.fromEntries(
    Object.entries(v1.jogadores).map(([id, j]) => [id, { ...j, aVenda: null, jogos: 0, gols: 0 }]),
  ),
  semanaPaga: 0,
  mercado: [],
  propostas: [],
  noticias: [],
});

/**
 * v2 → v3 (Fase 4): confiança da diretoria, demissões, convites, vez de cada técnico humano e
 * histórico com desfecho, reputação e artilheiro (desconhecidos nas temporadas antigas).
 */
export const migrarV2 = (v2: SaveV2): SaveFutebol => {
  const humano = Object.values(v2.tecnicos).find((t) => t.controle.tipo === 'humano');
  return {
    ...v2,
    versao: 3,
    tecnicos: Object.fromEntries(
      Object.entries(v2.tecnicos).map(([id, t]) => [id, { ...t, demissoes: 0 }]),
    ),
    clubes: Object.fromEntries(
      Object.entries(v2.clubes).map(([id, c]) => [id, { ...c, diretoria: diretoriaInicial() }]),
    ),
    historico: v2.historico.map((h) => ({
      ...h,
      desfecho: h.posicao === 1 ? (h.divisao === 1 ? 'campeao' : 'acesso') : 'meio',
      reputacao: Math.round(v2.tecnicos[h.tecnicoId]?.reputacao ?? 0),
      artilheiro: null,
    })),
    noticias: v2.noticias.map((n) => ({ ...n, tecnicoId: humano?.id ?? 'humano-1' })),
    convites: [],
    vez: humano?.id ?? 'humano-1',
    carreira: [],
  };
};

const versaoDe = (dados: unknown): unknown =>
  typeof dados === 'object' && dados !== null && 'versao' in dados ? dados.versao : undefined;

/**
 * Lê um save vindo do aparelho ou de arquivo: aplica as migrações em cadeia (v1 → v2 → …)
 * e valida o formato final. Nunca confia no que veio de fora.
 */
export const lerSave = (dados: unknown): Resultado<SaveFutebol> => {
  const versao = versaoDe(dados);
  if (versao === 1) {
    const v1 = saveV1(dados, 'save');
    return v1.ok ? { ok: true, valor: migrarV2(migrarV1(v1.valor)) } : v1;
  }
  if (versao === 2) {
    const v2 = saveV2(dados, 'save');
    return v2.ok ? { ok: true, valor: migrarV2(v2.valor) } : v2;
  }
  return saveV3(dados, 'save');
};
