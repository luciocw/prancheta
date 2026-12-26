import { diretoriaInicial, reputacaoPedida } from '../carreira/carreira';
import { mercadoDoInicio } from '../economia/mercado';
import { financasIniciais } from '../economia/financas';
import { comEdicao, type PacoteDeEdicoes } from '../../../data/edicoes';
import { TIMES_FUTEBOL } from '../../../data/gerado/futebol-times';
import { CLUBES_CLASSICO } from '../../../data/gerado/classico';
import type { TimeFutebolDados } from '../../../data/tipos';
import { historiaVazia } from '../../core/historia';
import { gerarNome } from '../../core/nomes';
import { Rng } from '../../core/rng';
import { melhorEscalacao, sortearEstilo } from '../escalacao';
import { pularDatasSemHumanos } from './rodada';
import { gerarElenco } from '../geracao';
import { criarCopas, criarLigas, herancaInicial, montarCalendario } from '../mundo/competicoes';
import { faixaDaDivisao, nivelDaDivisao } from '../mundo/piramide';
import type { JogadorFutebol } from '../tipos';
import { forcaPelaOrdem } from '../valores';
import type { ClubeFutebol, ModoFutebol, SaveFutebol, TecnicoFutebol } from './tipos';

export type InicioDeCarreira = { tipo: 'sorteio' } | { tipo: 'livre'; clubeId: string };

export type TecnicoNovo = { nome: string; inicio: InicioDeCarreira };

export type OpcoesNovoJogo = {
  semente: number;
  /** De 1 a 4 técnicos humanos, na ordem de cadastro (doc 02, seção 8). */
  tecnicos: readonly TecnicoNovo[];
  modo: ModoFutebol;
  duracao: SaveFutebol['duracao'];
  /** Pacote do editor de times (doc 06): nomes, cores e escudos trocados pelo jogador. */
  edicoes?: PacoteDeEdicoes;
  /** Semana do desafio, quando a partida é um desafio. */
  desafio?: string;
};

export const ID_HUMANO = 'humano-1';
export const MAX_HUMANOS = 4;
export const idDoHumano = (i: number): string => `humano-${String(i + 1)}`;

type ClubeInicial = { dados: TimeFutebolDados; divisao: number; ordem: number; n: number };

/** Os clubes do modo, com a divisão e a ordem de força de cada um. */
export const clubesDoModo = (modo: ModoFutebol, edicoes?: PacoteDeEdicoes): ClubeInicial[] => {
  if (modo.tipo === 'mundo') {
    return TIMES_FUTEBOL.map((dados) => ({
      dados: comEdicao(dados, edicoes),
      divisao: dados.divisao,
      ordem: dados.ordem,
      n: TIMES_FUTEBOL.filter((x) => x.pais === dados.pais && x.divisao === dados.divisao).length,
    }));
  }
  const porId = new Map(TIMES_FUTEBOL.map((t) => [t.id, t]));
  return CLUBES_CLASSICO.filter((c) => c.divisao <= modo.divisoes).flatMap((c) => {
    const dados = porId.get(c.timeId);
    return dados === undefined
      ? []
      : [{ dados: comEdicao(dados, edicoes), divisao: c.divisao, ordem: c.ordem, n: 20 }];
  });
};

/** Cria o mundo com elencos, técnicos da IA, ligas, copas e calendário, e põe os humanos nos clubes. */
export const novoJogo = (o: OpcoesNovoJogo): SaveFutebol => {
  const rng = Rng.daSemente(o.semente);
  let contador = 0;
  const novoId = (prefixo: string) => (): string => `${prefixo}${++contador}`;
  const idJogador = novoId('j');
  const idTecnico = novoId('t');
  const clubes: Record<string, ClubeFutebol> = {};
  const jogadores: Record<string, JogadorFutebol> = {};
  const tecnicos: Record<string, TecnicoFutebol> = {};
  const iniciais = clubesDoModo(o.modo, o.edicoes);

  for (const { dados: d, divisao, ordem, n } of iniciais) {
    const piramide = o.modo.tipo === 'classico' ? 'CLASSICO' : d.pais;
    const faixa = faixaDaDivisao(piramide, divisao);
    const prestigio = forcaPelaOrdem(ordem - 1, n, faixa[0], faixa[1]);
    const elenco = gerarElenco({
      rng,
      pais: d.pais,
      forcaAlvo: prestigio,
      temporada: 1,
      novoId: idJogador,
    });
    for (const j of elenco) jogadores[j.id] = j;
    const tecnicoId = idTecnico();
    tecnicos[tecnicoId] = {
      id: tecnicoId,
      nome: gerarNome(rng, d.pais, new Set()),
      controle: { tipo: 'ia' },
      reputacao: Math.round(
        Math.max(0, Math.min(100, reputacaoPedida(prestigio) + rng.gauss(0, 8))),
      ),
      estilo: sortearEstilo(rng),
      clubeId: d.id,
      demissoes: 0,
    };
    clubes[d.id] = {
      id: d.id,
      nome: d.nome,
      sigla: d.sigla,
      cidade: d.cidade,
      pais: d.pais,
      cores: d.cores,
      escudo: d.escudo,
      divisao,
      prestigio,
      elenco: elenco.map((j) => j.id),
      tecnicoId,
      moral: 'normal',
      escalacao: null,
      financas: financasIniciais(prestigio, nivelDaDivisao(o.modo, piramide, divisao)),
      diretoria: diretoriaInicial(),
    };
  }

  // O sorteio é feito na última divisão do país escolhido (ou da pirâmide do Clássico).
  const doInicio = Object.values(clubes).filter(
    (c) => o.modo.tipo === 'classico' || c.pais === o.modo.pais,
  );
  const ultima = Math.max(...doInicio.map((c) => c.divisao));
  const humanos = o.tecnicos.slice(0, MAX_HUMANOS);
  if (humanos.length === 0) throw new Error('novo jogo sem técnico');
  humanos.forEach((h, i) => {
    const id = idDoHumano(i);
    const livres = doInicio.filter(
      (c) =>
        c.divisao === ultima && tecnicos[clubes[c.id]?.tecnicoId ?? '']?.controle.tipo === 'ia',
    );
    const pedido = h.inicio.tipo === 'livre' ? clubes[h.inicio.clubeId] : undefined;
    const escolhido =
      pedido !== undefined && tecnicos[pedido.tecnicoId]?.controle.tipo === 'ia'
        ? pedido
        : rng.escolher(livres);
    const anterior = tecnicos[escolhido.tecnicoId];
    if (anterior !== undefined) tecnicos[anterior.id] = { ...anterior, clubeId: null };
    tecnicos[id] = {
      id,
      nome: h.nome.trim() === '' ? 'Professor' : h.nome.trim(),
      controle: { tipo: 'humano', inicio: h.inicio.tipo },
      reputacao: Math.max(0, reputacaoPedida(escolhido.prestigio) - 5),
      estilo: { postura: 'equilibrada', formacao: '4-4-2' },
      clubeId: escolhido.id,
      demissoes: 0,
    };
    const elencoHumano = escolhido.elenco
      .map((jid) => jogadores[jid])
      .filter((j): j is JogadorFutebol => j !== undefined);
    clubes[escolhido.id] = {
      ...escolhido,
      tecnicoId: id,
      escalacao: melhorEscalacao(elencoHumano, '4-4-2', 'equilibrada'),
    };
  });

  const lista = Object.values(clubes);
  const competicoes = criarLigas(rng, o.modo, lista, o.duracao);
  const copas = criarCopas(rng, o.modo, lista, o.duracao, herancaInicial(lista));

  return pularDatasSemHumanos(
    mercadoDoInicio({
      versao: 8,
      esporte: 'futebol',
      modo: o.modo,
      duracao: o.duracao,
      rng: rng.estado(),
      contador,
      temporada: 1,
      dataAtual: 0,
      situacao: 'emAndamento',
      calendario: montarCalendario(
        o.modo,
        o.duracao,
        Object.values(competicoes),
        Object.values(copas),
      ),
      tecnicos,
      clubes,
      jogadores,
      competicoes,
      copas,
      ultimosJogos: {},
      historico: [],
      semanaPaga: 0,
      mercado: [],
      propostas: [],
      leiloes: {},
      noticias: [],
      convites: [],
      vez: ID_HUMANO,
      carreira: [],
      carreiras: {},
      peneiras: {},
      emprestimos: {},
      clausulas: {},
      historia: historiaVazia(),
      retrospectos: {},
      desafio: o.desafio ?? null,
    }),
  );
};
