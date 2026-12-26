import {
  historiaValida,
  historiaVazia,
  retrospectoValido,
  somarTemporada,
} from '../../core/historia';
import { chaveDaLiga } from './recordes';
import { PAISES_FUTEBOL, type PaisFutebol } from '../../../data/tipos';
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
import { nivelDaDivisao } from '../mundo/piramide';
import type { Situacao } from '../../core/tipos';
import {
  FORMACOES,
  POSTURAS,
  type Escalacao,
  type EstiloFutebol,
  type JogadorFutebol,
  type Titular,
} from '../tipos';
import { CATEGORIAS_DO_CAIXA, TIPOS_DE_COPA } from './tipos';
import type {
  CompeticaoCopa,
  Confronto,
  EtapaDaCopa,
  FaseDeCopa,
  GrupoDeCopa,
  ModoFutebol,
  PremiosDaCopa,
  Convite,
  Diretoria,
  EventoDeCarreira,
  CategoriaDoCaixa,
  ClubeFutebol,
  CompeticaoLiga,
  FinancasClube,
  GarotoDaBase,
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
  TemporadaDoJogador,
  TecnicoFutebol,
} from './tipos';

export const VERSAO_ATUAL = 5;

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

type JogadorV1 = Omit<JogadorFutebol, 'aVenda' | 'deLeilao' | 'jogos' | 'gols'>;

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

type JogadorV4 = Omit<JogadorFutebol, 'deLeilao'>;

const camposJogadorV4 = (ler: Leitor): JogadorV4 => ({
  ...camposJogadorV1(ler),
  aVenda: ler('aVenda', ouNulo(numero)),
  jogos: ler('jogos', numero),
  gols: ler('gols', numero),
});

const jogadorV4: Validador<JogadorV4> = objeto(camposJogadorV4);

const jogador: Validador<JogadorFutebol> = objeto((ler) => ({
  ...camposJogadorV4(ler),
  deLeilao: ler('deLeilao', booleano),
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

type LigaV3 = Omit<CompeticaoLiga, 'piramide'> & { pais: PaisFutebol };

const camposLiga = (ler: Leitor): Omit<CompeticaoLiga, 'piramide'> => ({
  id: ler('id', texto),
  tipo: ler('tipo', literal('liga')),
  divisao: ler('divisao', numero),
  clubes: ler('clubes', lista(texto)),
  rodadas: ler('rodadas', lista(lista(jogoMarcado))),
  jogos: ler('jogos', lista(jogoDisputado)),
  artilharia: ler('artilharia', registro(numero)),
  sobem: ler('sobem', numero),
  caem: ler('caem', numero),
});

const ligaV3: Validador<LigaV3> = objeto((ler) => ({
  ...camposLiga(ler),
  pais: ler('pais', umDe(PAISES_FUTEBOL)),
}));

const liga: Validador<CompeticaoLiga> = objeto((ler) => ({
  ...camposLiga(ler),
  piramide: ler('piramide', umDe([...PAISES_FUTEBOL, 'CLASSICO'])),
}));

type DataV3 = Omit<DataDoCalendario, 'meio'>;

const camposData = (ler: Leitor): DataV3 => ({
  semana: ler('semana', numero),
  compromissos: ler(
    'compromissos',
    lista(objeto((l) => ({ competicaoId: l('competicaoId', texto), rodada: l('rodada', numero) }))),
  ),
});

const dataV3: Validador<DataV3> = objeto(camposData);

const data: Validador<DataDoCalendario> = objeto((ler) => ({
  ...camposData(ler),
  meio: ler('meio', booleano),
}));

const placar = par(numero, numero);

const confronto: Validador<Confronto> = objeto((ler) => ({
  mandante: ler('mandante', texto),
  visitante: ler('visitante', texto),
  placares: ler('placares', lista(placar)),
  penaltis: ler('penaltis', ouNulo(placar)),
  vencedor: ler('vencedor', ouNulo(texto)),
}));

const faseDeCopa: Validador<FaseDeCopa> = objeto((ler) => ({
  clubes: ler('clubes', numero),
  preliminar: ler('preliminar', booleano),
  idaEVolta: ler('idaEVolta', booleano),
  neutro: ler('neutro', booleano),
  entram: ler('entram', lista(texto)),
  confrontos: ler('confrontos', lista(confronto)),
}));

const grupoDeCopa: Validador<GrupoDeCopa> = objeto((ler) => ({
  clubes: ler('clubes', lista(texto)),
  rodadas: ler('rodadas', lista(lista(jogoMarcado))),
  jogos: ler('jogos', lista(jogoDisputado)),
}));

const etapaDaCopa: Validador<EtapaDaCopa> = uniao<EtapaDaCopa>([
  objeto((ler) => ({
    tipo: ler('tipo', literal('grupo')),
    rodada: ler('rodada', numero),
    semana: ler('semana', numero),
    meio: ler('meio', booleano),
  })),
  objeto((ler) => ({
    tipo: ler('tipo', literal('fase')),
    fase: ler('fase', numero),
    jogo: ler('jogo', umDe([0, 1])),
    semana: ler('semana', numero),
    meio: ler('meio', booleano),
  })),
]);

const premiosDaCopa: Validador<PremiosDaCopa> = objeto((ler) => ({
  entrada: ler('entrada', numero),
  grupos: ler('grupos', numero),
  vencerFase: ler('vencerFase', lista(numero)),
  final: ler('final', numero),
  campeao: ler('campeao', numero),
}));

const copa: Validador<CompeticaoCopa> = objeto((ler) => ({
  id: ler('id', texto),
  tipo: ler('tipo', literal('copa')),
  copa: ler('copa', umDe(TIPOS_DE_COPA)),
  pais: ler('pais', ouNulo(umDe(PAISES_FUTEBOL))),
  grupos: ler('grupos', lista(grupoDeCopa)),
  fases: ler('fases', lista(faseDeCopa)),
  etapas: ler('etapas', lista(etapaDaCopa)),
  premios: ler('premios', premiosDaCopa),
  artilharia: ler('artilharia', registro(numero)),
  campeao: ler('campeao', ouNulo(texto)),
}));

const modoMundo = objeto((l) => ({
  tipo: l('tipo', literal('mundo')),
  pais: l('pais', umDe(PAISES_FUTEBOL)),
}));

/** Antes da Fase 16, o Clássico não tinha a opção das copas continentais. */
type ModoV4 = { tipo: 'mundo'; pais: PaisFutebol } | { tipo: 'classico'; divisoes: 4 | 8 };

const modoV4: Validador<ModoV4> = uniao<ModoV4>([
  modoMundo,
  objeto((l) => ({ tipo: l('tipo', literal('classico')), divisoes: l('divisoes', umDe([4, 8])) })),
]);

const modo: Validador<ModoFutebol> = uniao<ModoFutebol>([
  modoMundo,
  objeto((l) => ({
    tipo: l('tipo', literal('classico')),
    divisoes: l('divisoes', umDe([4, 8])),
    continental: l('continental', booleano),
  })),
]);

type ResumoV3 = Omit<ResumoDoJogo, 'penaltis'>;

const camposResumo = (ler: Leitor): ResumoV3 => ({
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
});

const resumoV3: Validador<ResumoV3> = objeto(camposResumo);

const resumo: Validador<ResumoDoJogo> = objeto((ler) => ({
  ...camposResumo(ler),
  penaltis: ler('penaltis', ouNulo(placar)),
}));

type RegistroV2 = Omit<RegistroTemporada, 'desfecho' | 'reputacao' | 'artilheiro' | 'copas'>;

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

type RegistroV3 = Omit<RegistroTemporada, 'copas'>;

const camposRegistroV3 = (ler: Leitor): RegistroV3 => ({
  ...camposRegistroV2(ler),
  desfecho: ler('desfecho', umDe(['campeao', 'acesso', 'meio', 'rebaixado'])),
  reputacao: ler('reputacao', numero),
  artilheiro: ler(
    'artilheiro',
    ouNulo(objeto((l) => ({ nome: l('nome', texto), gols: l('gols', numero) }))),
  ),
});

const registroV3: Validador<RegistroV3> = objeto(camposRegistroV3);

const registroTemporada: Validador<RegistroTemporada> = objeto((ler) => ({
  ...camposRegistroV3(ler),
  copas: ler('copas', lista(umDe(TIPOS_DE_COPA))),
}));

/** Formato da versão 7 (Fase 16): sem recordes, retrospectos e desafio. */
type SaveV7 = Omit<SaveFutebol, 'versao' | 'historia' | 'retrospectos' | 'desafio'> & {
  versao: 7;
};

/** Formato da versão 6 (Fase 13): sem peneira, empréstimos e cláusulas. */
type SaveV6 = Omit<SaveV7, 'versao' | 'modo' | 'peneiras' | 'emprestimos' | 'clausulas'> & {
  versao: 6;
  modo: ModoV4;
};

/** Formato da versão 5 (Fase 10): sem a ficha com carreira. */
type SaveV5 = Omit<SaveV6, 'versao' | 'carreiras'> & { versao: 5 };

/** Formato da versão 4 (Fase 5): sem leilão. */
type SaveV4 = Omit<SaveV5, 'versao' | 'jogadores' | 'leiloes'> & {
  versao: 4;
  jogadores: Record<string, JogadorV4>;
};

/** Formato da versão 3 (Fase 4): um país só, sem copas. */
type SaveV3 = Omit<
  SaveV4,
  'versao' | 'modo' | 'competicoes' | 'copas' | 'calendario' | 'ultimosJogos' | 'historico'
> & {
  versao: 3;
  modo: { tipo: 'mundo'; pais: PaisFutebol };
  competicoes: Record<string, LigaV3>;
  calendario: DataV3[];
  ultimosJogos: Record<string, ResumoV3>;
  historico: RegistroV3[];
};

type SaveV2 = Omit<
  SaveV3,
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

type Antigos = 'modo' | 'competicoes' | 'calendario' | 'ultimosJogos';

/** Campos que mudaram de formato na versão 4: lidos à parte. */
const camposAntigos = (ler: Leitor): Pick<Comum, Antigos> => ({
  modo: ler(
    'modo',
    objeto((l) => ({ tipo: l('tipo', literal('mundo')), pais: l('pais', umDe(PAISES_FUTEBOL)) })),
  ),
  calendario: ler('calendario', lista(dataV3)),
  competicoes: ler('competicoes', registro(ligaV3)),
  ultimosJogos: ler('ultimosJogos', registro(resumoV3)),
});

const camposComuns = (ler: Leitor): Omit<Comum, Antigos> => ({
  esporte: ler('esporte', literal('futebol')),
  duracao: ler('duracao', umDe(['completa', 'curta'])),
  rng: ler('rng', quadra(numero)),
  contador: ler('contador', numero),
  temporada: ler('temporada', numero),
  dataAtual: ler('dataAtual', numero),
  situacao: ler('situacao', umDe(['emAndamento', 'fimDeTemporada'])),
  tecnicos: ler('tecnicos', registro(tecnicoV2)),
  historico: ler('historico', lista(registroV2)),
});

const saveV1: Validador<SaveV1> = objeto((ler) => ({
  ...camposComuns(ler),
  ...camposAntigos(ler),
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

const camposV2 = (ler: Leitor): Omit<SaveV2, 'versao' | Antigos> => ({
  ...camposComuns(ler),
  clubes: ler('clubes', registro(clubeV2)),
  jogadores: ler('jogadores', registro(jogadorV4)),
  semanaPaga: ler('semanaPaga', numero),
  mercado: ler('mercado', lista(itemDoMercado)),
  propostas: ler('propostas', lista(proposta)),
  noticias: ler('noticias', lista(noticiaV2)),
});

const saveV2: Validador<SaveV2> = objeto((ler) => ({
  ...camposV2(ler),
  ...camposAntigos(ler),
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

const camposV3 = (ler: Leitor): Omit<SaveV3, 'versao' | 'historico' | Antigos> => ({
  ...camposV2(ler),
  tecnicos: ler('tecnicos', registro(tecnico)),
  clubes: ler('clubes', registro(clube)),
  noticias: ler('noticias', lista(noticia)),
  convites: ler('convites', lista(convite)),
  vez: ler('vez', texto),
  carreira: ler('carreira', lista(eventoDeCarreira)),
});

const saveV3: Validador<SaveV3> = objeto((ler) => ({
  ...camposV3(ler),
  ...camposAntigos(ler),
  versao: ler('versao', literal(3)),
  historico: ler('historico', lista(registroV3)),
}));

const camposV4 = (ler: Leitor): Omit<SaveV4, 'versao'> => ({
  ...camposV3(ler),
  modo: ler('modo', modoV4),
  competicoes: ler('competicoes', registro(liga)),
  copas: ler('copas', registro(copa)),
  calendario: ler('calendario', lista(data)),
  ultimosJogos: ler('ultimosJogos', registro(resumo)),
  historico: ler('historico', lista(registroTemporada)),
});

const saveV4: Validador<SaveV4> = objeto((ler) => ({
  ...camposV4(ler),
  versao: ler('versao', literal(4)),
}));

const camposV5 = (ler: Leitor): Omit<SaveV5, 'versao'> => ({
  ...camposV4(ler),
  jogadores: ler('jogadores', registro(jogador)),
  leiloes: ler('leiloes', registro(numero)),
});

const saveV5: Validador<SaveV5> = objeto((ler) => ({
  ...camposV5(ler),
  versao: ler('versao', literal(5)),
}));

const temporadaDoJogador: Validador<TemporadaDoJogador> = objeto((ler) => ({
  temporada: ler('temporada', numero),
  clubeId: ler('clubeId', texto),
  jogos: ler('jogos', numero),
  gols: ler('gols', numero),
  forca: ler('forca', numero),
  titulo: ler('titulo', booleano),
}));

const camposV6 = (ler: Leitor): Omit<SaveV6, 'versao'> => ({
  ...camposV5(ler),
  carreiras: ler('carreiras', registro(lista(temporadaDoJogador))),
});

const saveV6: Validador<SaveV6> = objeto((ler) => ({
  ...camposV6(ler),
  versao: ler('versao', literal(6)),
}));

const garotoDaBase: Validador<GarotoDaBase> = objeto((ler) => ({
  jogador: ler('jogador', jogador),
  centro: ler('centro', numero),
}));

const camposV7 = (ler: Leitor): Omit<SaveV7, 'versao'> => ({
  ...camposV6(ler),
  modo: ler('modo', modo),
  peneiras: ler('peneiras', registro(lista(garotoDaBase))),
  emprestimos: ler('emprestimos', registro(texto)),
  clausulas: ler(
    'clausulas',
    registro(objeto((l) => ({ clubeId: l('clubeId', texto), parte: l('parte', numero) }))),
  ),
});

const saveV7: Validador<SaveV7> = objeto((ler) => ({
  ...camposV7(ler),
  versao: ler('versao', literal(7)),
}));

const saveV8: Validador<SaveFutebol> = objeto((ler) => ({
  ...camposV7(ler),
  versao: ler('versao', literal(8)),
  historia: ler('historia', historiaValida),
  retrospectos: ler('retrospectos', registro(retrospectoValido)),
  desafio: ler('desafio', ouNulo(texto)),
}));

/** v1 → v2 (Fase 3): finanças dos clubes, mercado e números da temporada dos jogadores. */
export const migrarV1 = (v1: SaveV1): SaveV2 => ({
  ...v1,
  versao: 2,
  clubes: Object.fromEntries(
    Object.entries(v1.clubes).map(([id, c]) => [
      id,
      {
        ...c,
        financas: financasIniciais(c.prestigio, nivelDaDivisao(v1.modo, c.pais, c.divisao)),
      },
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
export const migrarV2 = (v2: SaveV2): SaveV3 => {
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

/**
 * v3 → v4 (Fase 5): ligas com pirâmide, datas de meio de semana, copas e títulos de copa no
 * histórico. O save antigo tem um país só; as copas aparecem a partir da próxima temporada.
 */
export const migrarV3 = (v3: SaveV3): SaveV4 => ({
  ...v3,
  versao: 4,
  competicoes: Object.fromEntries(
    Object.entries(v3.competicoes).map(([id, { pais, ...l }]) => [id, { ...l, piramide: pais }]),
  ),
  copas: {},
  calendario: v3.calendario.map((d) => ({ ...d, meio: false })),
  ultimosJogos: Object.fromEntries(
    Object.entries(v3.ultimosJogos).map(([id, r]) => [id, { ...r, penaltis: null }]),
  ),
  historico: v3.historico.map((h) => ({ ...h, copas: [] })),
});

/** v4 → v5 (Fase 10): leilão entre rodadas. Ninguém no save antigo veio de leilão. */
export const migrarV4 = (v4: SaveV4): SaveV5 => ({
  ...v4,
  versao: 5,
  jogadores: Object.fromEntries(
    Object.entries(v4.jogadores).map(([id, j]) => [id, { ...j, deLeilao: false }]),
  ),
  leiloes: {},
});

/** v5 → v6 (Fase 13): ficha do jogador com as temporadas passadas, que começa vazia. */
export const migrarV5 = (v5: SaveV5): SaveV6 => ({ ...v5, versao: 6, carreiras: {} });

/** v6 → v7 (Fase 16): peneira, empréstimos e cláusulas vazios; o Clássico antigo segue sem continentais. */
export const migrarV6 = (v6: SaveV6): SaveV7 => ({
  ...v6,
  versao: 7,
  modo: v6.modo.tipo === 'classico' ? { ...v6.modo, continental: false } : v6.modo,
  peneiras: {},
  emprestimos: {},
  clausulas: {},
});

/**
 * v7 → v8 (Fase 17): o livro de recordes começa com os campeões que o histórico do técnico guardou;
 * artilheiros, goleadas e retrospectos contam daqui para a frente.
 */
export const migrarV7 = (v7: SaveV7): SaveFutebol => ({
  ...v7,
  versao: 8,
  historia: somarTemporada(historiaVazia(), {
    campeoes: v7.historico.flatMap((h) => {
      const pais = v7.clubes[h.clubeId]?.pais;
      if (pais === undefined || h.campeaoDaDivisao === '') return [];
      const piramide = v7.modo.tipo === 'classico' ? 'CLASSICO' : pais;
      return [
        {
          competicao: chaveDaLiga({ piramide, divisao: h.divisao }),
          clubeId: h.campeaoDaDivisao,
        },
      ];
    }),
    marcas: [],
    placares: [],
  }),
  retrospectos: {},
  desafio: null,
});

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
    return v1.ok
      ? {
          ok: true,
          valor: migrarV7(migrarV6(migrarV5(migrarV4(migrarV3(migrarV2(migrarV1(v1.valor))))))),
        }
      : v1;
  }
  if (versao === 2) {
    const v2 = saveV2(dados, 'save');
    return v2.ok
      ? { ok: true, valor: migrarV7(migrarV6(migrarV5(migrarV4(migrarV3(migrarV2(v2.valor)))))) }
      : v2;
  }
  if (versao === 3) {
    const v3 = saveV3(dados, 'save');
    return v3.ok
      ? { ok: true, valor: migrarV7(migrarV6(migrarV5(migrarV4(migrarV3(v3.valor))))) }
      : v3;
  }
  if (versao === 4) {
    const v4 = saveV4(dados, 'save');
    return v4.ok ? { ok: true, valor: migrarV7(migrarV6(migrarV5(migrarV4(v4.valor)))) } : v4;
  }
  if (versao === 5) {
    const v5 = saveV5(dados, 'save');
    return v5.ok ? { ok: true, valor: migrarV7(migrarV6(migrarV5(v5.valor))) } : v5;
  }
  if (versao === 6) {
    const v6 = saveV6(dados, 'save');
    return v6.ok ? { ok: true, valor: migrarV7(migrarV6(v6.valor)) } : v6;
  }
  if (versao === 7) {
    const v7 = saveV7(dados, 'save');
    return v7.ok ? { ok: true, valor: migrarV7(v7.valor) } : v7;
  }
  return saveV8(dados, 'save');
};
