import { Rng } from '../../core/rng';
import type { ClubeFutebol, SaveFutebol } from '../jogo/tipos';
import { nivelDoClube } from '../mundo/piramide';
import type { JogadorFutebol } from '../tipos';
import type { Acao, Motivo } from './acoes';
import { receitaSemanalEstimada } from './financas';
import { ehHumano, titularesIds, transferir, valorDoJogador } from './mercado';
import { ECONOMIA } from './parametros';
import { folhaDoClube } from './semana';

/**
 * Empréstimo de jogadores até o fim da temporada (doc 02, seção 5, Fase 16). O emprestado joga
 * no outro clube, que paga o salário inteiro; na virada, volta para o dono.
 */
const REGRA = ECONOMIA.emprestimo;

const recusa = (motivo: Motivo): Acao => ({ ok: false, motivo });

const elencoDo = (save: SaveFutebol, c: ClubeFutebol): JogadorFutebol[] =>
  c.elenco.map((id) => save.jogadores[id]).filter((j): j is JogadorFutebol => j !== undefined);

/** A janela vai até a metade do calendário. */
export const janelaDeEmprestimo = (save: SaveFutebol): boolean =>
  save.situacao === 'emAndamento' && save.dataAtual < Math.floor(save.calendario.length / 2);

export type Emprestado = { jogador: JogadorFutebol; clube: ClubeFutebol };

/** Os meus jogadores que estão jogando em outros clubes. */
export const cedidosPor = (save: SaveFutebol, clubeId: string): Emprestado[] =>
  Object.entries(save.emprestimos).flatMap(([id, donoId]) => {
    if (donoId !== clubeId) return [];
    const jogador = save.jogadores[id];
    const clube = Object.values(save.clubes).find((c) => c.elenco.includes(id));
    return jogador === undefined || clube === undefined ? [] : [{ jogador, clube }];
  });

/** Quantos jogadores de outros clubes estão emprestados a este. */
export const recebidosPor = (save: SaveFutebol, clube: ClubeFutebol): JogadorFutebol[] =>
  elencoDo(save, clube).filter((j) => save.emprestimos[j.id] !== undefined);

export const taxaDoEmprestimo = (j: JogadorFutebol): number =>
  Math.round(valorDoJogador(j) * REGRA.taxa);

const forcaMedia = (js: readonly JogadorFutebol[]): number => {
  const ids = titularesIds(js);
  const xi = js.filter((j) => ids.has(j.id));
  return xi.reduce((s, j) => s + j.forca, 0) / Math.max(1, xi.length);
};

/**
 * Reservas jovens que os clubes da IA emprestariam a este clube: perto do nível do time dele. A
 * lista muda a cada temporada, e não a cada visita.
 */
export const ofertasDeEmprestimo = (save: SaveFutebol, clube: ClubeFutebol): Emprestado[] => {
  if (!janelaDeEmprestimo(save)) return [];
  const rng = new Rng(save.rng).derivar(`emprestimos:${String(save.temporada)}:${clube.id}`);
  const nivel = forcaMedia(elencoDo(save, clube));
  const lista: Emprestado[] = [];
  for (const dono of rng.embaralhar(Object.values(save.clubes))) {
    if (lista.length >= REGRA.ofertas) break;
    if (dono.id === clube.id || ehHumano(save, dono)) continue;
    if (dono.elenco.length <= ECONOMIA.elencoMinimoIA) continue;
    const elenco = elencoDo(save, dono);
    const titulares = titularesIds(elenco);
    const jogador = elenco.find(
      (j) =>
        j.idade <= REGRA.idade &&
        !titulares.has(j.id) &&
        !j.deLeilao &&
        save.emprestimos[j.id] === undefined &&
        j.forca >= nivel - REGRA.abaixo &&
        j.forca <= nivel + REGRA.acima,
    );
    if (jogador !== undefined) lista.push({ jogador, clube: dono });
  }
  return lista.sort((a, b) => b.jogador.forca - a.jogador.forca);
};

const emprestar = (
  save: SaveFutebol,
  j: JogadorFutebol,
  donoId: string,
  paraId: string,
  taxa: number,
): SaveFutebol => {
  // Contrato, salário e cláusula continuam os do dono.
  const movido = transferir({ ...save, clausulas: {} }, j.id, paraId, taxa, j.salario, 1);
  const depois = movido.jogadores[j.id];
  return {
    ...movido,
    clausulas: save.clausulas,
    jogadores:
      depois === undefined
        ? movido.jogadores
        : { ...movido.jogadores, [j.id]: { ...depois, contratoAte: j.contratoAte } },
    emprestimos: { ...save.emprestimos, [j.id]: donoId },
  };
};

/** Traz um jogador emprestado: 10% do valor de taxa e o salário dele. */
export const pegarEmprestado = (save: SaveFutebol, clubeId: string, jogadorId: string): Acao => {
  const clube = save.clubes[clubeId];
  if (clube === undefined) return recusa('naoEncontrado');
  const oferta = ofertasDeEmprestimo(save, clube).find((o) => o.jogador.id === jogadorId);
  if (oferta === undefined) return recusa('naoEncontrado');
  if (clube.elenco.length >= ECONOMIA.elencoMaximo) return recusa('elencoCheio');
  if (recebidosPor(save, clube).length >= REGRA.limite) return recusa('limiteDeEmprestimos');
  const taxa = taxaDoEmprestimo(oferta.jogador);
  if (taxa > clube.financas.saldo) return recusa('semCaixa');
  return {
    ok: true,
    save: emprestar(save, oferta.jogador, oferta.clube.id, clubeId, taxa),
  };
};

/** Por que este jogador do técnico não pode ser cedido agora; null quando pode. */
export const impedeCeder = (
  save: SaveFutebol,
  clubeId: string,
  jogadorId: string,
): Motivo | null => {
  const clube = save.clubes[clubeId];
  const j = save.jogadores[jogadorId];
  if (clube === undefined || j === undefined || !clube.elenco.includes(jogadorId))
    return 'naoEncontrado';
  if (save.emprestimos[jogadorId] !== undefined) return 'emprestado';
  if (!janelaDeEmprestimo(save)) return 'janelaFechada';
  if (j.idade > REGRA.idade) return 'soJovens';
  if (clube.elenco.length <= ECONOMIA.elencoMinimo) return 'elencoMinimo';
  return cedidosPor(save, clubeId).length >= REGRA.limite ? 'limiteDeEmprestimos' : null;
};

/** Clubes da IA em que ele seria titular e que podem pagar o salário: até três. */
export const interessadosEm = (
  save: SaveFutebol,
  clubeId: string,
  jogadorId: string,
): ClubeFutebol[] => {
  const j = save.jogadores[jogadorId];
  if (j === undefined || impedeCeder(save, clubeId, jogadorId) !== null) return [];
  const rng = new Rng(save.rng).derivar(`ceder:${String(save.temporada)}:${jogadorId}`);
  const lista: ClubeFutebol[] = [];
  for (const c of rng.embaralhar(Object.values(save.clubes))) {
    if (lista.length >= REGRA.interessados) break;
    if (c.id === clubeId || ehHumano(save, c)) continue;
    if (c.elenco.length >= ECONOMIA.elencoMaximoIA) continue;
    const receita = receitaSemanalEstimada(
      c.prestigio,
      c.financas.capacidade,
      nivelDoClube(save, c),
    );
    if (folhaDoClube(save, c) + j.salario > ECONOMIA.tetoFolha * receita) continue;
    if (titularesIds([...elencoDo(save, c), j]).has(j.id)) lista.push(c);
  }
  return lista;
};

/** Cede o jogador até o fim da temporada, sem taxa. */
export const ceder = (
  save: SaveFutebol,
  clubeId: string,
  jogadorId: string,
  paraId: string,
): Acao => {
  const motivo = impedeCeder(save, clubeId, jogadorId);
  if (motivo !== null) return recusa(motivo);
  const j = save.jogadores[jogadorId];
  const aceita = interessadosEm(save, clubeId, jogadorId).some((c) => c.id === paraId);
  return j === undefined || !aceita
    ? recusa('naoEncontrado')
    : { ok: true, save: emprestar(save, j, clubeId, paraId, 0) };
};

/** Fim da temporada: cada emprestado volta para o dono. */
export const devolverEmprestados = (save: SaveFutebol): SaveFutebol => {
  const ids = Object.keys(save.emprestimos);
  if (ids.length === 0) return save;
  const fora = new Set(ids);
  const voltam = new Map<string, string[]>();
  for (const [id, donoId] of Object.entries(save.emprestimos))
    if (save.jogadores[id] !== undefined) voltam.set(donoId, [...(voltam.get(donoId) ?? []), id]);
  const clubes = Object.fromEntries(
    Object.entries(save.clubes).map(([id, c]) => [
      id,
      {
        ...c,
        elenco: [...c.elenco.filter((x) => !fora.has(x)), ...(voltam.get(id) ?? [])],
      },
    ]),
  );
  return { ...save, clubes, emprestimos: {} };
};
