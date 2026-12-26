import { Rng } from '../../core/rng';
import { ESTRUTURA } from '../estrutura';
import { elencoPadrao } from '../economia';
import { DRAFT, montarElencosGridiron, novoLocal, PENEIRA } from '../entressafra';
import { definicaoDe } from '../ligas';
import { type JogadorGridiron, type PosicaoGridiron, type TimeGridiron } from '../tipos';
import { forcaTitulares, mediaDaPosicao } from '../unidades';
import { estruturaDe } from './caixa';
import { abrirMercado } from './mercado';
import { divisoesDaTemporada } from './novo';
import { limparCarreiras } from './premios';
import { encerrarTemporada, meuTime } from './semana';
import { mesmaOferta, ofertasDeEscolha, type OfertaDeEscolha } from './trocaDeEscolhas';
import type { Candidato, EscolhaDeCalouros, SaveGridiron } from './tipos';

/** Escolha de calouros pelo técnico (doc 04, seção 6, Fase 12). */
export const ESCOLHAS = {
  /** A opinião geral erra a Força com este desvio; a faixa sem olheiros tem 4 pontos por lado. */
  olheiro: 3,
  /** Turma do draft: desvio de cada calouro em volta da rodada dele, e os que sobram. */
  desvio: 2.5,
  sobras: 16,
  forcaSobra: 60,
  /** A IA leva a melhor faixa, com um gosto próprio, e desconta quem não supre uma carência. */
  gosto: 1,
  semCarencia: 1.5,
  carencias: 4,
  candidatosPeneira: 10,
  candidatosDispensados: 12,
} as const;

/** Ninguém escolhe chutador no draft: K e P chegam pelo Mercado. */
export const POSICOES_DE_CALOURO = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB'] as const;

export const faixaDe = (centro: number, margem: number): readonly [number, number] => [
  Math.max(1, centro - margem),
  Math.min(99, centro + margem),
];

/** As posições mais fracas do time, da pior para a melhor. */
export const necessidades = (t: TimeGridiron, quantas = 3): PosicaoGridiron[] =>
  [...POSICOES_DE_CALOURO]
    .sort((a, b) => mediaDaPosicao(t.elenco, a) - mediaDaPosicao(t.elenco, b))
    .slice(0, quantas);

/** Posições com menos gente em relação ao elenco padrão da liga. */
const carencias = (t: TimeGridiron): ReadonlySet<PosicaoGridiron> => {
  const plano = elencoPadrao(t.liga);
  const razao = (p: PosicaoGridiron): number =>
    t.elenco.filter((j) => j.posicao === p).length / plano[p];
  return new Set(
    [...POSICOES_DE_CALOURO].sort((a, b) => razao(a) - razao(b)).slice(0, ESCOLHAS.carencias),
  );
};

const sortearPosicao = (rng: Rng, t: TimeGridiron): PosicaoGridiron => {
  const plano = elencoPadrao(t.liga);
  return POSICOES_DE_CALOURO[rng.indicePonderado(POSICOES_DE_CALOURO.map((p) => plano[p]))] ?? 'OL';
};

const candidato = (rng: Rng, jogador: JogadorGridiron): Candidato => {
  const geral = Math.max(
    5,
    Math.min(95, Math.round(jogador.forca + rng.gauss(0, ESCOLHAS.olheiro))),
  );
  return { jogador, geral, centro: geral, margem: ESTRUTURA.margens[0] };
};

/** Os olheiros do clube corrigem parte do erro da opinião geral. */
const comOlheiros = (candidatos: Candidato[], nivel: number): Candidato[] =>
  porFaixa(
    candidatos.map((c) => ({
      ...c,
      centro: Math.round(
        c.geral + (c.jogador.forca - c.geral) * Math.min(1, nivel * ESTRUTURA.olheiros),
      ),
      margem: ESTRUTURA.margens[nivel] ?? ESTRUTURA.margens[0],
    })),
  );

const porFaixa = (c: Candidato[]): Candidato[] => c.sort((a, b) => b.centro - a.centro);

const turmaDoDraft = (rng: Rng, t: TimeGridiron, ano: number, porRodada: number): Candidato[] => {
  const forcas: number[] = [];
  for (let rodada = 0; rodada < DRAFT.rodadas; rodada++) {
    for (let slot = 0; slot < porRodada; slot++)
      forcas.push(
        rng.gauss(
          DRAFT.media - DRAFT.queda * rodada - (DRAFT.slot * slot) / Math.max(1, porRodada - 1),
          ESCOLHAS.desvio,
        ),
      );
  }
  for (let i = 0; i < ESCOLHAS.sobras; i++) forcas.push(rng.gauss(ESCOLHAS.forcaSobra, 4));
  return porFaixa(
    forcas.map((f) =>
      candidato(
        rng,
        novoLocal(rng, t, ano, sortearPosicao(rng, t), f, rng.inteiro(21, 23), 'turma', true),
      ),
    ),
  );
};

/** O que o time vai escolher, quantos leva e quantos aparecem. */
export const resumoDaEscolha = (
  t: TimeGridiron,
): { tipo: EscolhaDeCalouros['tipo']; vagas: number; total: number } => {
  if (t.liga === 'US1')
    return { tipo: 'draft', vagas: DRAFT.rodadas, total: DRAFT.rodadas * 32 + ESCOLHAS.sobras };
  return t.liga === 'US2'
    ? {
        tipo: 'dispensados',
        vagas: PENEIRA.dispensados,
        total: ESCOLHAS.candidatosDispensados,
      }
    : { tipo: 'peneira', vagas: PENEIRA.calouros, total: ESCOLHAS.candidatosPeneira };
};

const criarEscolha = (rng: Rng, save: SaveGridiron, t: TimeGridiron): EscolhaDeCalouros => {
  const { tipo, vagas, total } = resumoDaEscolha(t);
  const base = { tipo, vagas, vez: 0, ultimas: [], relatorios: 0, donos: [], parceiros: [] };
  const { olheiros } = estruturaDe(save, t.id);
  const ordem = save.entressafra?.ordem ?? [];
  if (tipo === 'draft')
    return {
      ...base,
      donos: Array.from({ length: DRAFT.rodadas }, () => ordem).flat(),
      candidatos: comOlheiros(turmaDoDraft(rng, t, save.ano, ordem.length), olheiros),
    };
  const dispensados = tipo === 'dispensados';
  const faixa = definicaoDe(t.liga, t.divisao).faixa;
  const media = dispensados
    ? (faixa[0] + faixa[1]) / 2 - PENEIRA.dispensadosAbaixo
    : Math.max(forcaTitulares(t.elenco), t.prestigio) - PENEIRA.abaixo;
  const [idadeMin, idadeMax] = dispensados ? [23, 27] : [20, 23];
  // Metade vem nas posições de que o time mais precisa; o resto, em qualquer uma.
  const precisa = necessidades(t, Math.ceil(total / 2));
  return {
    ...base,
    candidatos: comOlheiros(
      Array.from({ length: total }, (_, i) =>
        candidato(
          rng,
          novoLocal(
            rng,
            t,
            save.ano,
            precisa[i] ?? sortearPosicao(rng, t),
            rng.gauss(media, 4),
            rng.inteiro(idadeMin, idadeMax),
            'novato',
          ),
        ),
      ),
      olheiros,
    ),
  };
};

/** "Rodada 2, escolha 13" a partir do número corrido da escolha. */
export const rodadaDaEscolha = (
  i: number,
  porRodada: number,
): { rodada: number; slot: number } => ({
  rodada: Math.floor(i / porRodada) + 1,
  slot: (i % porRodada) + 1,
});

/** De quem é a vez no draft; null quando ele acabou. */
export const daVez = (
  save: SaveGridiron,
): { timeId: string; rodada: number; slot: number } | null => {
  const escolha = save.entressafra?.escolha;
  const porRodada = save.entressafra?.ordem.length ?? 0;
  if (escolha?.tipo !== 'draft' || porRodada === 0) return null;
  const timeId = escolha.donos[escolha.vez];
  return timeId === undefined ? null : { timeId, ...rodadaDaEscolha(escolha.vez, porRodada) };
};

const registrarEscolhido = (
  save: SaveGridiron,
  { jogador, centro, margem }: Candidato,
  rodada: number | null,
): void => {
  const r = save.relatorio;
  if (r === null) return;
  r.calouros.push(
    `${jogador.nome} (${jogador.posicao}${rodada === null ? '' : `, ${String(rodada)}ª rodada`})`,
  );
  r.escolhidos.push({
    nome: jogador.nome,
    posicao: jogador.posicao,
    rodada,
    centro,
    margem,
    forca: jogador.forca,
  });
};

/** Uma escolha do draft: o calouro entra no elenco do clube da vez. */
const draftar = (save: SaveGridiron, c: Candidato): void => {
  const vez = daVez(save);
  const escolha = save.entressafra?.escolha;
  const t = save.times.find((x) => x.id === vez?.timeId);
  if (vez === null || escolha === null || escolha === undefined) return;
  escolha.vez++;
  if (t === undefined) return;
  escolha.candidatos = escolha.candidatos.filter((x) => x !== c);
  t.elenco.push(c.jogador);
  if (t.id === save.tecnico.timeId) {
    registrarEscolhido(save, c, vez.rodada);
    escolha.ultimas = [];
  } else {
    escolha.ultimas.push({
      timeId: t.id,
      nome: c.jogador.nome,
      posicao: c.jogador.posicao,
    });
  }
};

const preferidoDaIA = (
  rng: Rng,
  t: TimeGridiron,
  candidatos: readonly Candidato[],
): Candidato | undefined => {
  const faltam = carencias(t);
  let melhor: { nota: number; c: Candidato } | undefined;
  for (const c of candidatos) {
    const nota =
      c.geral +
      rng.gauss(0, ESCOLHAS.gosto) -
      (faltam.has(c.jogador.posicao) ? 0 : ESCOLHAS.semCarencia);
    if (melhor === undefined || nota > melhor.nota) melhor = { nota, c };
  }
  return melhor?.c;
};

/** Os outros clubes escolhem até a vez do técnico ou, com `ateOFim`, até o draft acabar. */
const correrDraft = (rng: Rng, save: SaveGridiron, ateOFim: boolean): void => {
  for (let vez = daVez(save); vez !== null; vez = daVez(save)) {
    const id = vez.timeId;
    if (id === save.tecnico.timeId && !ateOFim) return;
    const t = save.times.find((x) => x.id === id);
    const c =
      t === undefined
        ? undefined
        : preferidoDaIA(rng, t, save.entressafra?.escolha?.candidatos ?? []);
    if (c === undefined) return;
    draftar(save, c);
  }
};

/** O técnico quer escolher: monta a turma. O draft espera `comecarDraft`, para dar tempo de trocar escolhas. */
export const iniciarEscolhas = (atual: SaveGridiron): SaveGridiron => {
  if (atual.fase !== 'escolhas' || atual.entressafra?.escolha !== null) return atual;
  const save = structuredClone(atual);
  const t = meuTime(save);
  if (t === undefined || save.entressafra === null) return atual;
  const rng = new Rng(save.rng);
  save.entressafra.escolha = criarEscolha(rng, save, t);
  save.rng = rng.estado();
  return save;
};

/** Os outros clubes escolhem até a vez do técnico. */
export const comecarDraft = (atual: SaveGridiron): SaveGridiron => {
  const save = structuredClone(atual);
  const rng = new Rng(save.rng);
  correrDraft(rng, save, false);
  save.rng = rng.estado();
  return save;
};

/** Fecha uma troca de escolhas. Se a vez deixou de ser do técnico no meio do draft, ele corre até a próxima. */
export const trocarEscolhas = (atual: SaveGridiron, oferta: OfertaDeEscolha): SaveGridiron => {
  if (!ofertasDeEscolha(atual).some((o) => mesmaOferta(o, oferta))) return atual;
  const eraMinhaVez = daVez(atual)?.timeId === atual.tecnico.timeId;
  const save = structuredClone(atual);
  const escolha = save.entressafra?.escolha;
  const eu = save.tecnico.timeId;
  if (escolha === null || escolha === undefined || eu === null) return atual;
  for (const i of oferta.dou) escolha.donos[i] = oferta.timeId;
  for (const i of oferta.recebo) escolha.donos[i] = eu;
  escolha.parceiros.push(oferta.timeId);
  return eraMinhaVez ? comecarDraft(save) : save;
};

/** A escolha do técnico no draft; depois dela, os outros clubes escolhem até a próxima vez dele. */
export const escolherNoDraft = (atual: SaveGridiron, jogadorId: string): SaveGridiron => {
  const save = structuredClone(atual);
  const vez = daVez(save);
  const c = save.entressafra?.escolha?.candidatos.find((x) => x.jogador.id === jogadorId);
  if (vez === null || vez.timeId !== save.tecnico.timeId || c === undefined) return atual;
  const rng = new Rng(save.rng);
  draftar(save, c);
  correrDraft(rng, save, false);
  save.rng = rng.estado();
  return save;
};

/**
 * Fecha a entressafra e começa a temporada. Sem `ids`, o auxiliar escolhe os calouros (ou o que
 * falta do draft); com `ids`, ficam só os marcados na peneira ou entre os dispensados.
 */
export const concluirEscolhas = (
  atual: SaveGridiron,
  ids: readonly string[] | null = null,
): SaveGridiron => {
  if (atual.fase !== 'escolhas' || atual.entressafra === null) return atual;
  const save = structuredClone(atual);
  const aberta = save.entressafra;
  const relatorio = save.relatorio;
  if (aberta === null || relatorio === null) return atual;
  const rng = new Rng(save.rng);
  const { escolha } = aberta;
  const humanoId = save.tecnico.timeId;
  const mudou = humanoId !== aberta.clube;
  // Quem assumiu outro clube não recebe as notícias do elenco antigo.
  if (mudou) {
    relatorio.aposentados = [];
    relatorio.saida = [];
  }
  const draftFeito = escolha?.tipo === 'draft';
  if (draftFeito) correrDraft(rng, save, true);
  const novatos =
    escolha === null || draftFeito || ids === null
      ? null
      : escolha.candidatos.filter((c) => ids.includes(c.jogador.id)).slice(0, escolha.vagas);
  for (const c of novatos ?? []) registrarEscolhido(save, c, null);
  const meus = new Set((novatos ?? []).map((c) => c.jogador.id));
  // Os calouros da turma levam o ano no id; no draft, todos os do meu elenco são escolhas minhas.
  if (draftFeito)
    for (const j of meuTime(save)?.elenco ?? [])
      if (j.id.includes(`-turma-${String(save.ano)}-`)) meus.add(j.id);
  montarElencosGridiron(
    rng,
    { ano: save.ano, times: save.times, tetos: save.tetos },
    { relatorio, ordem: aberta.ordem, livres: aberta.livres },
    humanoId,
    { draftFeito, novatos: novatos?.map((c) => c.jogador) ?? null, protegidos: meus },
  );
  save.divisoes = divisoesDaTemporada(save);
  save.fase = 'temporada';
  save.entressafra = null;
  save.rng = rng.estado();
  // Quem saiu do elenco sem se aposentar nem assinar com ninguém ainda pode voltar.
  const empregados = new Set(save.times.flatMap((t) => t.elenco.map((j) => j.id)));
  abrirMercado(
    save,
    mudou
      ? []
      : aberta.antes.filter(
          (j) => !j.importado && !empregados.has(j.id) && !relatorio.aposentados.includes(j.nome),
        ),
  );
  limparCarreiras(save);
  return save;
};

/** Vira a temporada de uma vez, com o auxiliar escolhendo os calouros. Os convites ficam em aberto. */
export const virarTemporada = (save: SaveGridiron): SaveGridiron =>
  concluirEscolhas(encerrarTemporada(save));
