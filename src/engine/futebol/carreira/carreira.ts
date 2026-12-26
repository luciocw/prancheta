import { gerarNome } from '../../core/nomes';
import { Rng } from '../../core/rng';
import { melhorEscalacao, sortearEstilo } from '../escalacao';
import type {
  ClubeFutebol,
  Convite,
  Diretoria,
  EventoDeCarreira,
  SaveFutebol,
  TecnicoFutebol,
  TipoDeCopa,
} from '../jogo/tipos';
import type { JogadorFutebol } from '../tipos';

/** Números da carreira do técnico (doc 02, seção 7; `tools/calibragem/mundo_futebol.py`). */
export const CARREIRA = {
  efeito: 0.06,
  efeitoLimite: 2,
  confiancaInicial: 50,
  confiancaGanho: 3,
  confiancaDemite: 15,
  rodadasEmBaixa: 3,
  carencia: 8,
  rodadasFinaisSemDemissao: 4,
  semanasNoVermelho: 12,
  repDesempenho: 25,
  repTitulo: 6,
  repAcesso: 5,
  repQueda: -6,
  repDemissao: -5,
  /** Copa Nacional ou Grande Copa. */
  repCopa: 4,
  /** Taça das Américas ou Copa dos Campeões. */
  repContinental: 8,
  /** Segundo escalão continental. */
  repSegundo: 4,
  /** No Modo Clássico (38 rodadas), a confiança anda 30/38 por rodada. */
  confiancaClassico: 30 / 38,
  /** Confiança a mais por vencer um clássico, e a menos por perder. */
  confiancaRival: 4,
  repAncora: 0.1,
  repSemClube: -2,
  trocaFim: 0.15,
  conviteGrande: 0.2,
  convitesPorHumano: 3,
} as const;

/** Reputação que o clube "pede" do técnico: (prestígio − 40) × 2 + 5, entre 5 e 97. */
export const reputacaoPedida = (prestigio: number): number =>
  Math.max(5, Math.min(97, (prestigio - 40) * 2 + 5));

export const diretoriaInicial = (): Diretoria => ({
  confianca: CARREIRA.confiancaInicial,
  baixa: 0,
  jogos: 0,
});

const ehHumano = (t: TecnicoFutebol | undefined): boolean => t?.controle.tipo === 'humano';

/** Rendimento do time pela reputação do técnico: ±6% a cada 15 pontos, limite de ±12%. */
export const bonusDoTecnico = (save: SaveFutebol, clube: ClubeFutebol): number => {
  const t = save.tecnicos[clube.tecnicoId];
  if (t === undefined) return 1;
  const d = (t.reputacao - reputacaoPedida(clube.prestigio)) / 15;
  return 1 + CARREIRA.efeito * Math.max(-CARREIRA.efeitoLimite, Math.min(CARREIRA.efeitoLimite, d));
};

/**
 * Posição esperada do clube na própria liga, pela ordem de prestígio: 0 é o favorito, n − 1
 * o último. Devolve também o tamanho da liga.
 */
export const posicaoEsperada = (
  save: SaveFutebol,
  clubeId: string,
): { indice: number; n: number } => {
  const liga = Object.values(save.competicoes).find((c) => c.clubes.includes(clubeId));
  if (liga === undefined) return { indice: 0, n: 1 };
  const ordem = [...liga.clubes].sort(
    (a, b) => (save.clubes[b]?.prestigio ?? 0) - (save.clubes[a]?.prestigio ?? 0),
  );
  return { indice: Math.max(0, ordem.indexOf(clubeId)), n: liga.clubes.length };
};

/** Rascunho mutável do mundo dos técnicos durante uma operação. */
type Mundo = {
  save: SaveFutebol;
  tecnicos: Record<string, TecnicoFutebol>;
  clubes: Record<string, ClubeFutebol>;
  convites: Convite[];
  carreira: EventoDeCarreira[];
  contador: number;
  rng: Rng;
};

const abrir = (save: SaveFutebol, rotulo: string): Mundo => ({
  save,
  tecnicos: { ...save.tecnicos },
  clubes: { ...save.clubes },
  convites: [...save.convites],
  carreira: [...save.carreira],
  contador: save.contador,
  rng: new Rng(save.rng).derivar(rotulo),
});

const fechar = (m: Mundo): SaveFutebol => ({
  ...m.save,
  tecnicos: m.tecnicos,
  clubes: m.clubes,
  convites: m.convites,
  carreira: m.carreira,
  contador: m.contador,
});

const pedidaDe = (m: Mundo, clubeId: string | null): number => {
  const c = clubeId === null ? undefined : m.clubes[clubeId];
  return c === undefined ? 0 : reputacaoPedida(c.prestigio);
};

const ocupar = (m: Mundo, tecnicoId: string, clubeId: string): void => {
  const t = m.tecnicos[tecnicoId];
  const c = m.clubes[clubeId];
  if (t === undefined || c === undefined) return;
  m.tecnicos[tecnicoId] = { ...t, clubeId };
  const humano = ehHumano(t);
  const elenco = c.elenco
    .map((id) => m.save.jogadores[id])
    .filter((j): j is JogadorFutebol => j !== undefined);
  m.clubes[clubeId] = {
    ...c,
    tecnicoId,
    diretoria: diretoriaInicial(),
    escalacao: humano ? melhorEscalacao(elenco, '4-4-2', 'equilibrada') : null,
  };
};

/**
 * Preenche a vaga com o melhor técnico da IA disponível que não esteja muito abaixo do nível
 * do clube; sem candidato, estreia um técnico novo. Com `fila`, aceita técnicos empregados em
 * clubes menores (convite), e o clube antigo entra na fila.
 */
const contratarParaVaga = (
  m: Mundo,
  clubeId: string,
  exceto: string | null,
  fila: string[] | null,
): void => {
  const clube = m.clubes[clubeId];
  if (clube === undefined) return;
  const alvo = reputacaoPedida(clube.prestigio);
  const cands = Object.values(m.tecnicos).filter((t) => {
    if (ehHumano(t) || t.id === exceto) return false;
    if (t.clubeId === null) return t.reputacao >= alvo - 12;
    return (
      fila !== null &&
      t.clubeId !== clubeId &&
      t.reputacao >= alvo - 8 &&
      pedidaDe(m, t.clubeId) <= alvo - 5
    );
  });
  const novo = cands.reduce<TecnicoFutebol | undefined>(
    (a, t) => (a === undefined || t.reputacao > a.reputacao ? t : a),
    undefined,
  );
  if (novo !== undefined) {
    if (novo.clubeId !== null && fila !== null) {
      const antigo = m.clubes[novo.clubeId];
      if (antigo !== undefined) fila.push(antigo.id);
    }
    ocupar(m, novo.id, clubeId);
    return;
  }
  const id = `t${String(++m.contador)}`;
  m.tecnicos[id] = {
    id,
    nome: gerarNome(m.rng, clube.pais, new Set()),
    controle: { tipo: 'ia' },
    reputacao: Math.round(Math.max(1, alvo - (6 + m.rng.proximo() * 10))),
    estilo: sortearEstilo(m.rng),
    clubeId: null,
    demissoes: 0,
  };
  ocupar(m, id, clubeId);
};

/** Ofertas para um humano sem clube: os clubes mais fortes que aceitam a reputação dele. */
const ofertasParaDesempregado = (m: Mundo, humanoId: string): void => {
  const h = m.tecnicos[humanoId];
  if (h === undefined || h.clubeId !== null) return;
  const ocupados = new Set(
    m.convites.filter((c) => c.tecnicoId !== humanoId).map((c) => c.clubeId),
  );
  const daIA = Object.values(m.clubes).filter(
    (c) => !ehHumano(m.tecnicos[c.tecnicoId]) && !ocupados.has(c.id),
  );
  let ops = daIA.filter(
    (c) =>
      reputacaoPedida(c.prestigio) <= h.reputacao + 12 &&
      (m.tecnicos[c.tecnicoId]?.reputacao ?? 0) < h.reputacao,
  );
  if (ops.length === 0) ops = [...daIA].sort((a, b) => a.prestigio - b.prestigio).slice(0, 8);
  const melhores = [...ops]
    .sort((a, b) => b.prestigio - a.prestigio)
    .slice(0, CARREIRA.convitesPorHumano);
  m.convites = [
    ...m.convites.filter((c) => c.tecnicoId !== humanoId),
    ...melhores.map((c): Convite => ({ tecnicoId: humanoId, clubeId: c.id, motivo: 'demissao' })),
  ];
};

const demitir = (m: Mundo, clubeId: string, tipo: EventoDeCarreira['tipo']): void => {
  const c = m.clubes[clubeId];
  const t = c === undefined ? undefined : m.tecnicos[c.tecnicoId];
  if (c === undefined || t === undefined) return;
  m.tecnicos[t.id] = {
    ...t,
    clubeId: null,
    reputacao: Math.max(1, t.reputacao + CARREIRA.repDemissao),
    demissoes: t.demissoes + 1,
  };
  if (ehHumano(t)) {
    m.carreira.push({
      temporada: m.save.temporada,
      data: m.save.dataAtual,
      tecnicoId: t.id,
      clubeId,
      tipo,
    });
  }
  contratarParaVaga(m, clubeId, t.id, null);
  if (ehHumano(t)) ofertasParaDesempregado(m, t.id);
};

/** Pontos de cada clube nos jogos de liga da data, com a rodada e o total de rodadas da liga. */
export type PontosDaData = Map<
  string,
  { pontos: number; rodada: number; rodadas: number; classico: boolean }
>;

/**
 * Depois de cada data: confiança da diretoria pelos pontos contra o esperado, demissão por
 * resultado (3 rodadas abaixo de 15, depois da 8ª e até 4 antes do fim) ou por 12 semanas no
 * vermelho, e ofertas novas para os humanos sem clube.
 */
export const carreiraDepoisDaData = (
  save: SaveFutebol,
  pontos: PontosDaData,
  antes: SaveFutebol,
): SaveFutebol => {
  const m = abrir(save, `carreira:${String(save.temporada)}:${String(save.dataAtual)}`);
  // Convites da virada valem até a primeira rodada; os de demissão se renovam a cada data.
  m.convites = [];
  const demitidos: [string, EventoDeCarreira['tipo']][] = [];
  const ganho =
    CARREIRA.confiancaGanho * (save.modo.tipo === 'classico' ? CARREIRA.confiancaClassico : 1);
  for (const c of Object.values(save.clubes)) {
    const p = pontos.get(c.id);
    let d = c.diretoria;
    if (p !== undefined) {
      const { indice, n } = posicaoEsperada(save, c.id);
      const esperado = 2 - (1.3 * indice) / Math.max(1, n - 1);
      // Clássico vale mais para a diretoria, na vitória e na derrota.
      const rival = !p.classico || p.pontos === 1 ? 0 : p.pontos === 3 ? 1 : -1;
      const variacao = ganho * (p.pontos - esperado) + CARREIRA.confiancaRival * rival;
      const confianca = Math.max(0, Math.min(100, d.confianca + variacao));
      d = {
        confianca,
        jogos: d.jogos + 1,
        baixa: confianca < CARREIRA.confiancaDemite ? d.baixa + 1 : 0,
      };
      m.clubes[c.id] = { ...c, diretoria: d };
      if (
        d.baixa >= CARREIRA.rodadasEmBaixa &&
        d.jogos >= CARREIRA.carencia &&
        p.rodada < p.rodadas - CARREIRA.rodadasFinaisSemDemissao
      ) {
        demitidos.push([c.id, 'demitidoPorResultado']);
        continue;
      }
    }
    // Demite quando o caixa cruza as 12 semanas no vermelho (uma data pode fechar várias semanas).
    const eraAntes = antes.clubes[c.id]?.financas.semanasNoVermelho ?? 0;
    if (
      eraAntes < CARREIRA.semanasNoVermelho &&
      c.financas.semanasNoVermelho >= CARREIRA.semanasNoVermelho
    )
      demitidos.push([c.id, 'demitidoPorCaixa']);
  }
  for (const [id, tipo] of demitidos) demitir(m, id, tipo);
  for (const t of Object.values(m.tecnicos))
    if (ehHumano(t) && t.clubeId === null) ofertasParaDesempregado(m, t.id);
  return fechar(m);
};

/** Classificação final de uma liga, como a virada a recebe. */
export type FimDeLiga = {
  divisao: number;
  ordem: readonly string[];
  sobem: readonly string[];
  caem: readonly string[];
  temAcima: boolean;
};

/** Variação da reputação de cada técnico empregado pela campanha (antes da âncora). */
/** Quanto cada copa vale na reputação de quem a ganha. */
const repDaCopa = (copa: TipoDeCopa): number =>
  copa === 'nacional' || copa === 'grande'
    ? CARREIRA.repCopa
    : copa === 'americas' || copa === 'campeoes'
      ? CARREIRA.repContinental
      : copa === 'sulamericana' || copa === 'europa'
        ? CARREIRA.repSegundo
        : 0;

export const variacaoDaTemporada = (
  save: SaveFutebol,
  fim: readonly FimDeLiga[],
  copas: ReadonlyMap<string, readonly TipoDeCopa[]> = new Map(),
): Map<string, number> => {
  const d = new Map<string, number>();
  for (const f of fim) {
    const n = f.ordem.length;
    f.ordem.forEach((clubeId, pos) => {
      const c = save.clubes[clubeId];
      if (c === undefined) return;
      const { indice } = posicaoEsperada(save, clubeId);
      let v = (CARREIRA.repDesempenho * (indice - pos)) / Math.max(1, n - 1);
      if (pos === 0) v += CARREIRA.repTitulo;
      if (f.temAcima && f.sobem.includes(clubeId)) v += CARREIRA.repAcesso;
      if (f.caem.includes(clubeId)) v += CARREIRA.repQueda;
      for (const copa of copas.get(clubeId) ?? []) v += repDaCopa(copa);
      d.set(c.tecnicoId, v);
    });
  }
  return d;
};

const limitar = (r: number): number => Math.max(1, Math.min(99, r));

/** Aplica a variação da campanha (chamada antes da virada econômica, com o prestígio antigo). */
export const reputacaoDaTemporada = (
  save: SaveFutebol,
  fim: readonly FimDeLiga[],
  copas: ReadonlyMap<string, readonly TipoDeCopa[]> = new Map(),
): SaveFutebol => {
  const variacao = variacaoDaTemporada(save, fim, copas);
  const tecnicos = { ...save.tecnicos };
  for (const [id, v] of variacao) {
    const t = tecnicos[id];
    if (t !== undefined) tecnicos[id] = { ...t, reputacao: limitar(t.reputacao + v) };
  }
  return { ...save, tecnicos };
};

/**
 * Roda dos técnicos na virada (com prestígio e divisões novos): âncora no nível do clube,
 * troca de quem ficou muito abaixo, clubes grandes atrás de quem se destaca em clube menor, e
 * convites aos humanos. Um clube nunca convida dois humanos na mesma virada.
 */
export const rodaDosTecnicos = (save: SaveFutebol): SaveFutebol => {
  const m = abrir(save, `roda:${String(save.temporada)}`);
  m.convites = [];
  for (const t of Object.values(m.tecnicos)) {
    const alvo = t.clubeId === null ? null : pedidaDe(m, t.clubeId);
    m.tecnicos[t.id] = {
      ...t,
      reputacao: limitar(
        alvo === null
          ? t.reputacao + CARREIRA.repSemClube
          : t.reputacao + CARREIRA.repAncora * (alvo - t.reputacao),
      ),
    };
  }
  for (const c of Object.values(m.clubes)) m.clubes[c.id] = { ...c, diretoria: diretoriaInicial() };

  const humanos = Object.values(m.tecnicos).filter(ehHumano);
  const convidar = (clubeId: string, minimoEmpregado: number, minimoLivre: number): void => {
    if (m.convites.some((x) => x.clubeId === clubeId)) return;
    const alvo = pedidaDe(m, clubeId);
    const candidato = humanos
      .map((h) => m.tecnicos[h.id])
      .filter((h): h is TecnicoFutebol => {
        if (h === undefined || h.clubeId === clubeId) return false;
        if (m.convites.filter((x) => x.tecnicoId === h.id).length >= CARREIRA.convitesPorHumano)
          return false;
        if (h.clubeId === null) return h.reputacao >= alvo - minimoLivre;
        return h.reputacao >= alvo - minimoEmpregado && pedidaDe(m, h.clubeId) <= alvo - 5;
      })
      .sort((a, b) => b.reputacao - a.reputacao)[0];
    if (candidato !== undefined)
      m.convites.push({ tecnicoId: candidato.id, clubeId, motivo: 'temporada' });
  };

  const fila: string[] = [];
  const liberar = (c: ClubeFutebol): void => {
    const t = m.tecnicos[c.tecnicoId];
    if (t !== undefined) m.tecnicos[t.id] = { ...t, clubeId: null, demissoes: t.demissoes + 1 };
    fila.push(c.id);
  };
  for (const c of Object.values(m.clubes)) {
    const t = m.tecnicos[c.tecnicoId];
    if (t === undefined || ehHumano(t)) continue;
    if (t.reputacao < reputacaoPedida(c.prestigio) - 8 && m.rng.chance(CARREIRA.trocaFim))
      liberar(c);
  }
  for (const c of [...Object.values(m.clubes)].sort((a, b) => b.prestigio - a.prestigio)) {
    const t = m.tecnicos[c.tecnicoId];
    if (t === undefined || ehHumano(t) || t.clubeId === null) continue;
    const alvo = reputacaoPedida(c.prestigio);
    if (t.reputacao >= alvo - 3 || !m.rng.chance(CARREIRA.conviteGrande)) continue;
    const destaque = Object.values(m.tecnicos).some(
      (x) =>
        x.clubeId !== null &&
        x.clubeId !== c.id &&
        x.reputacao >= alvo + 2 &&
        pedidaDe(m, x.clubeId) <= alvo - 5,
    );
    if (!destaque) continue;
    convidar(c.id, -2, -2);
    if (!m.convites.some((x) => x.clubeId === c.id)) liberar(c);
  }
  for (let guarda = 0; fila.length > 0 && guarda < 2000; guarda++) {
    fila.sort((a, b) => (m.clubes[a]?.prestigio ?? 0) - (m.clubes[b]?.prestigio ?? 0));
    const id = fila.pop();
    if (id === undefined) break;
    const c = m.clubes[id];
    // A vaga aberta por um humano que aceitar o convite é preenchida em `aceitarConvite`.
    if (c === undefined || m.tecnicos[c.tecnicoId]?.clubeId === id) continue;
    convidar(id, 8, 12);
    contratarParaVaga(m, id, null, fila);
  }
  for (const h of humanos) if (m.tecnicos[h.id]?.clubeId === null) ofertasParaDesempregado(m, h.id);
  return fechar(m);
};

/** O humano aceita um convite: assume o clube, e o antigo (se havia) contrata um técnico da IA. */
export const aceitarConvite = (
  save: SaveFutebol,
  tecnicoId: string,
  clubeId: string,
): SaveFutebol => {
  const convite = save.convites.find((c) => c.tecnicoId === tecnicoId && c.clubeId === clubeId);
  const h = save.tecnicos[tecnicoId];
  const clube = save.clubes[clubeId];
  if (convite === undefined || h === undefined || clube === undefined) return save;
  const m = abrir(save, `convite:${String(save.temporada)}:${String(save.dataAtual)}:${tecnicoId}`);
  const anterior = m.tecnicos[clube.tecnicoId];
  if (anterior !== undefined) m.tecnicos[anterior.id] = { ...anterior, clubeId: null };
  const antigo = h.clubeId;
  m.tecnicos[tecnicoId] = { ...h, clubeId: null };
  ocupar(m, tecnicoId, clubeId);
  if (antigo !== null) contratarParaVaga(m, antigo, tecnicoId, null);
  m.convites = m.convites.filter((c) => c.tecnicoId !== tecnicoId && c.clubeId !== clubeId);
  m.carreira.push({
    temporada: save.temporada,
    data: save.dataAtual,
    tecnicoId,
    clubeId,
    tipo: 'contratado',
  });
  const doAntigo = new Set(antigo === null ? [] : (m.clubes[antigo]?.elenco ?? []));
  const jogadores = { ...save.jogadores };
  for (const id of doAntigo) {
    const j = jogadores[id];
    if (j !== undefined && j.aVenda !== null) jogadores[id] = { ...j, aVenda: null };
  }
  return {
    ...fechar(m),
    jogadores,
    propostas: save.propostas.filter((p) => !doAntigo.has(p.jogadorId)),
    mercado: save.mercado.filter((x) => x.clubeId === null || !doAntigo.has(x.jogadorId)),
  };
};

/** O humano recusa um convite. */
export const recusarConvite = (
  save: SaveFutebol,
  tecnicoId: string,
  clubeId: string,
): SaveFutebol => ({
  ...save,
  convites: save.convites.filter((c) => !(c.tecnicoId === tecnicoId && c.clubeId === clubeId)),
});

/** Técnicos humanos na ordem de cadastro. */
export const humanosEmOrdem = (save: SaveFutebol): TecnicoFutebol[] =>
  Object.values(save.tecnicos)
    .filter(ehHumano)
    .sort((a, b) => a.id.localeCompare(b.id, 'pt-BR', { numeric: true }));

/**
 * Ordem de quem escala nesta data: os humanos com clube, na ordem de cadastro, e a cada rodada
 * quem começou passa para o fim da fila (doc 02, seção 8). Humanos sem clube vêm por último,
 * para decidir os convites.
 */
export const ordemDaData = (save: SaveFutebol): string[] => {
  const todos = humanosEmOrdem(save);
  const comClube = todos.filter((t) => t.clubeId !== null).map((t) => t.id);
  const semClube = todos.filter((t) => t.clubeId === null).map((t) => t.id);
  const k = comClube.length === 0 ? 0 : save.dataAtual % comClube.length;
  return [...comClube.slice(k), ...comClube.slice(0, k), ...semClube];
};

/** Próximo técnico humano da fila nesta data, depois do que está com o aparelho; null se é o último. */
export const proximoNaFila = (save: SaveFutebol): string | null => {
  const ordem = ordemDaData(save);
  const i = ordem.indexOf(save.vez);
  return ordem[i + 1] ?? null;
};
