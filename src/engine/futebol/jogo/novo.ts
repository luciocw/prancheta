import { diretoriaInicial, reputacaoPedida } from '../carreira/carreira';
import { mercadoDoInicio } from '../economia/mercado';
import { financasIniciais } from '../economia/financas';
import { TIMES_FUTEBOL } from '../../../data/gerado/futebol-times';
import type { PaisFutebol } from '../../../data/tipos';
import { gerarNome } from '../../core/nomes';
import { Rng } from '../../core/rng';
import { melhorEscalacao, sortearEstilo } from '../escalacao';
import { gerarElenco } from '../geracao';
import { FAIXAS_FORCA } from '../liga';
import type { JogadorFutebol } from '../tipos';
import { forcaPelaOrdem } from '../valores';
import { criarCompeticaoLiga, montarCalendario } from './calendario';
import type { ClubeFutebol, CompeticaoLiga, SaveFutebol, TecnicoFutebol } from './tipos';

export type InicioDeCarreira = { tipo: 'sorteio' } | { tipo: 'livre'; clubeId: string };

export type TecnicoNovo = { nome: string; inicio: InicioDeCarreira };

export type OpcoesNovoJogo = {
  semente: number;
  /** De 1 a 4 técnicos humanos, na ordem de cadastro (doc 02, seção 8). */
  tecnicos: readonly TecnicoNovo[];
  pais: PaisFutebol;
  duracao: SaveFutebol['duracao'];
};

export const ID_HUMANO = 'humano-1';
export const MAX_HUMANOS = 4;
export const idDoHumano = (i: number): string => `humano-${String(i + 1)}`;

/** Cria o mundo de um país com elencos, técnicos da IA, ligas e calendário, e põe os humanos nos clubes. */
export const novoJogo = (o: OpcoesNovoJogo): SaveFutebol => {
  const rng = Rng.daSemente(o.semente);
  let contador = 0;
  const novoId = (prefixo: string) => (): string => `${prefixo}${++contador}`;
  const idJogador = novoId('j');
  const idTecnico = novoId('t');
  const faixas = FAIXAS_FORCA[o.pais];
  const dados = TIMES_FUTEBOL.filter((t) => t.pais === o.pais);
  const clubes: Record<string, ClubeFutebol> = {};
  const jogadores: Record<string, JogadorFutebol> = {};
  const tecnicos: Record<string, TecnicoFutebol> = {};

  for (const d of dados) {
    const faixa = faixas[d.divisao - 1] ?? [40, 50];
    const n = dados.filter((x) => x.divisao === d.divisao).length;
    const prestigio = forcaPelaOrdem(d.ordem - 1, n, faixa[0], faixa[1]);
    const elenco = gerarElenco({
      rng,
      pais: o.pais,
      forcaAlvo: prestigio,
      temporada: 1,
      novoId: idJogador,
    });
    for (const j of elenco) jogadores[j.id] = j;
    const tecnicoId = idTecnico();
    tecnicos[tecnicoId] = {
      id: tecnicoId,
      nome: gerarNome(rng, o.pais, new Set()),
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
      divisao: d.divisao,
      prestigio,
      elenco: elenco.map((j) => j.id),
      tecnicoId,
      moral: 'normal',
      escalacao: null,
      financas: financasIniciais(prestigio, d.divisao),
      diretoria: diretoriaInicial(),
    };
  }

  const ultima = faixas.length;
  const humanos = o.tecnicos.slice(0, MAX_HUMANOS);
  if (humanos.length === 0) throw new Error('novo jogo sem técnico');
  humanos.forEach((h, i) => {
    const id = idDoHumano(i);
    const livres = Object.values(clubes).filter(
      (c) => c.divisao === ultima && tecnicos[c.tecnicoId]?.controle.tipo === 'ia',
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

  const competicoes: Record<string, CompeticaoLiga> = {};
  for (let divisao = 1; divisao <= ultima; divisao++) {
    const ids = Object.values(clubes)
      .filter((c) => c.divisao === divisao)
      .map((c) => c.id);
    const liga = criarCompeticaoLiga(rng, o.pais, divisao, ids, o.duracao, divisao === ultima);
    competicoes[liga.id] = liga;
  }

  return mercadoDoInicio({
    versao: 3,
    esporte: 'futebol',
    modo: { tipo: 'mundo', pais: o.pais },
    duracao: o.duracao,
    rng: rng.estado(),
    contador,
    temporada: 1,
    dataAtual: 0,
    situacao: 'emAndamento',
    calendario: montarCalendario(Object.values(competicoes), o.duracao),
    tecnicos,
    clubes,
    jogadores,
    competicoes,
    ultimosJogos: {},
    historico: [],
    semanaPaga: 0,
    mercado: [],
    propostas: [],
    noticias: [],
    convites: [],
    vez: ID_HUMANO,
    carreira: [],
  });
};
