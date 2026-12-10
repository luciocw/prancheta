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

export type OpcoesNovoJogo = {
  semente: number;
  nomeTecnico: string;
  pais: PaisFutebol;
  inicio: InicioDeCarreira;
  duracao: SaveFutebol['duracao'];
};

/** Reputação que o clube "pede" do técnico: (prestígio − 40) × 2 + 5, entre 5 e 97 (doc 02, seção 7). */
export const reputacaoPedida = (prestigio: number): number =>
  Math.max(5, Math.min(97, (prestigio - 40) * 2 + 5));

export const ID_HUMANO = 'humano-1';

/** Cria o mundo de um país com elencos, técnicos da IA, ligas e calendário, e põe o humano num clube. */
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
    };
  }

  const ultima = faixas.length;
  const candidatos = Object.values(clubes).filter((c) => c.divisao === ultima);
  const escolhido = o.inicio.tipo === 'livre' ? clubes[o.inicio.clubeId] : rng.escolher(candidatos);
  if (escolhido === undefined) throw new Error('clube inicial não encontrado');

  const anterior = tecnicos[escolhido.tecnicoId];
  if (anterior !== undefined) tecnicos[anterior.id] = { ...anterior, clubeId: null };
  tecnicos[ID_HUMANO] = {
    id: ID_HUMANO,
    nome: o.nomeTecnico.trim() === '' ? 'Professor' : o.nomeTecnico.trim(),
    controle: { tipo: 'humano', inicio: o.inicio.tipo },
    reputacao: Math.max(0, reputacaoPedida(escolhido.prestigio) - 5),
    estilo: { postura: 'equilibrada', formacao: '4-4-2' },
    clubeId: escolhido.id,
  };
  const elencoHumano = escolhido.elenco
    .map((id) => jogadores[id])
    .filter((j): j is JogadorFutebol => j !== undefined);
  clubes[escolhido.id] = {
    ...escolhido,
    tecnicoId: ID_HUMANO,
    escalacao: melhorEscalacao(elencoHumano, '4-4-2', 'equilibrada'),
  };

  const competicoes: Record<string, CompeticaoLiga> = {};
  for (let divisao = 1; divisao <= ultima; divisao++) {
    const ids = Object.values(clubes)
      .filter((c) => c.divisao === divisao)
      .map((c) => c.id);
    const liga = criarCompeticaoLiga(rng, o.pais, divisao, ids, o.duracao, divisao === ultima);
    competicoes[liga.id] = liga;
  }

  return mercadoDoInicio({
    versao: 2,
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
  });
};
