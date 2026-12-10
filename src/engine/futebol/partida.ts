import type { Rng } from '../core/rng';
import type { Moral } from '../core/tipos';
import {
  ENCAIXE,
  PARTIDA,
  PESO_DISCIPLINA,
  PESO_GOL,
  POSTURA,
  curva,
  fatorCondicao,
  fatorPosicao,
} from './parametros';
import type { Escalacao, JogadorFutebol, PosicaoFutebol, Postura, Titular } from './tipos';

export type Lado = 0 | 1;

/** Um time como entra na partida. */
export type TimeNaPartida = {
  clubeId: string;
  /** Jogadores do elenco que podem aparecer na partida (titulares e banco), por id. */
  jogadores: ReadonlyMap<string, JogadorFutebol>;
  escalacao: Escalacao;
  moral: Moral;
  /** Multiplicador do time inteiro (bônus de reputação do técnico, doc 02, seção 7). */
  bonus: number;
  /** A IA faz as trocas aos 60' e repõe lesionados sozinha. */
  ia: boolean;
};

export type OpcoesPartida = {
  /** O time do lado 0 joga em casa. Falso em campo neutro. */
  mando: boolean;
  /** Mata-mata em jogo único: prorrogação e pênaltis se empatar. */
  mataMata: boolean;
  /**
   * Jogo de volta: gols da ida, do ponto de vista deste jogo. Com o agregado empatado,
   * vai direto aos pênaltis, sem prorrogação (doc 03, seção 3).
   */
  agregado?: readonly [number, number];
};

/** Mudança pedida pelo técnico (intervalo ou pausa), aplicada no início do instante `t`. */
export type Mudanca = { t: number; lado: Lado; escalacao: Escalacao };

export type Periodo = 1 | 2 | 3 | 4;
export type Relogio = { periodo: Periodo; minuto: number; acrescimo: number };

export type EventoPartida =
  | { tipo: 'gol'; t: number; lado: Lado; jogadorId: string; penalti: boolean }
  | { tipo: 'amarelo'; t: number; lado: Lado; jogadorId: string }
  | { tipo: 'vermelho'; t: number; lado: Lado; jogadorId: string; segundoAmarelo: boolean }
  | { tipo: 'lesao'; t: number; lado: Lado; jogadorId: string; semanas: number }
  | { tipo: 'substituicao'; t: number; lado: Lado; saiId: string; entraId: string }
  | { tipo: 'intervalo'; t: number }
  | { tipo: 'fimDoTempoNormal'; t: number }
  | { tipo: 'fimDaProrrogacao'; t: number }
  | { tipo: 'cobranca'; t: number; lado: Lado; jogadorId: string; convertida: boolean };

export type Duracao = {
  /** Instantes (minutos) do 1º tempo, com acréscimos. */
  primeiro: number;
  segundo: number;
  prorrogacao: boolean;
};

export type ResultadoPartida = {
  gols: readonly [number, number];
  penaltis: readonly [number, number] | null;
  /** Quem venceu (com prorrogação e pênaltis); null se empatou em jogo de liga. */
  vencedor: Lado | null;
  eventos: readonly EventoPartida[];
  duracao: Duracao;
  /** Ids de quem entrou em campo, por lado. */
  participantes: readonly [readonly string[], readonly string[]];
  /** Posse média, por lado (0 a 1). */
  posse: readonly [number, number];
};

type NoCampo = { jogadorId: string; lugar: PosicaoFutebol; titular: boolean };

type EstadoLado = {
  time: TimeNaPartida;
  emCampo: NoCampo[];
  banco: string[];
  substituicoes: number;
  postura: Postura;
  amarelados: Set<string>;
  saiu: Set<string>;
  participantes: Set<string>;
  trocouAos60: boolean;
};

type Setores = { GOL: number; DEF: number; MEI: number; ATA: number };

const SEM_SETORES: Setores = { GOL: 0, DEF: 0, MEI: 0, ATA: 0 };

/** Instante em que começa cada período e o relógio de cada instante. */
export const relogioDe = (t: number, d: Duracao): Relogio => {
  if (t < d.primeiro) {
    return t < 45
      ? { periodo: 1, minuto: t + 1, acrescimo: 0 }
      : { periodo: 1, minuto: 45, acrescimo: t - 44 };
  }
  const t2 = t - d.primeiro;
  if (t2 < d.segundo) {
    return t2 < 45
      ? { periodo: 2, minuto: 46 + t2, acrescimo: 0 }
      : { periodo: 2, minuto: 90, acrescimo: t2 - 44 };
  }
  const t3 = t2 - d.segundo;
  return t3 < 15
    ? { periodo: 3, minuto: 91 + t3, acrescimo: 0 }
    : { periodo: 4, minuto: 91 + t3, acrescimo: 0 };
};

export const totalDeInstantes = (d: Duracao): number =>
  d.primeiro + d.segundo + (d.prorrogacao ? 30 : 0);

const jogador = (lado: EstadoLado, id: string): JogadorFutebol | undefined =>
  lado.time.jogadores.get(id);

const criarLado = (time: TimeNaPartida): EstadoLado => {
  const emCampo = time.escalacao.titulares.map((t: Titular) => ({
    jogadorId: t.jogadorId,
    lugar: t.lugar,
    titular: true,
  }));
  return {
    time,
    emCampo,
    banco: [...time.escalacao.banco],
    substituicoes: 0,
    postura: time.escalacao.postura,
    amarelados: new Set(),
    saiu: new Set(),
    participantes: new Set(emCampo.map((c) => c.jogadorId)),
    trocouAos60: false,
  };
};

/** Força efetiva de quem está em campo: Força × condição × posição × cansaço. */
const efetiva = (lado: EstadoLado, c: NoCampo, cansado: boolean): number => {
  const j = jogador(lado, c.jogadorId);
  if (j === undefined) return 0;
  const cansaco = cansado && c.titular ? PARTIDA.fatorCansaco : 1;
  return j.forca * fatorCondicao(j.condicao) * fatorPosicao(j.posicao, c.lugar) * cansaco;
};

const calcularSetores = (lado: EstadoLado, emCasa: boolean, cansado: boolean): Setores => {
  if (lado.emCampo.length === 0) return SEM_SETORES;
  let gol = 0;
  const soma = { D: 0, M: 0, A: 0 };
  const n = { D: 0, M: 0, A: 0 };
  for (const c of lado.emCampo) {
    const f = efetiva(lado, c, cansado);
    if (c.lugar === 'G') gol = Math.max(gol, f);
    else {
      soma[c.lugar] += f;
      n[c.lugar] += 1;
    }
  }
  const media = (s: 'D' | 'M' | 'A'): number => (n[s] === 0 ? 0 : soma[s] / n[s]);
  const k = (emCasa ? PARTIDA.mando : 1) * PARTIDA.moral[lado.time.moral] * lado.time.bonus;
  const p = POSTURA[lado.postura];
  return {
    GOL: gol * k,
    DEF: media('D') * curva('D', n.D) * k * p.def,
    MEI: media('M') * curva('M', n.M) * k,
    ATA: media('A') * curva('A', n.A) * k * p.ata,
  };
};

const aplicarEncaixe = (s: Setores, minha: Postura, dele: Postura): Setores => {
  const e = ENCAIXE.find((x) => x.minha === minha && x.dele === dele);
  if (e === undefined) return s;
  return e.setor === 'ATA' ? { ...s, ATA: s.ATA * e.fator } : { ...s, MEI: s.MEI * e.fator };
};

/** Probabilidade de gol numa chance que não é pênalti (seção 4.2). */
export const probabilidadeDeGol = (ata: number, def: number, gol: number): number => {
  const atq = ata ** PARTIDA.expoDuelo;
  const dfs = (PARTIDA.pesoDef * def + PARTIDA.pesoGol * gol) ** PARTIDA.expoDuelo;
  const duelo = atq + dfs > 0 ? atq / (atq + dfs) : 0;
  return Math.min(PARTIDA.golMax, Math.max(PARTIDA.golMin, (PARTIDA.golBase * duelo) / 0.5));
};

export const calcularPosse = (meiA: number, meiB: number): readonly [number, number] => {
  const a = meiA ** PARTIDA.expoPosse;
  const b = meiB ** PARTIDA.expoPosse;
  return a + b > 0 ? [a / (a + b), b / (a + b)] : [0.5, 0.5];
};

/** Setores dos dois times já com o encaixe entre posturas. */
const setoresDoConfronto = (
  lados: readonly [EstadoLado, EstadoLado],
  mando: boolean,
  cansado: boolean,
): [Setores, Setores] => {
  const [a, b] = lados;
  const sa = calcularSetores(a, mando, cansado);
  const sb = calcularSetores(b, false, cansado);
  return [aplicarEncaixe(sa, a.postura, b.postura), aplicarEncaixe(sb, b.postura, a.postura)];
};

const sortearPorPeso = <T>(
  rng: Rng,
  itens: readonly T[],
  peso: (item: T) => number,
): T | undefined => {
  const i = rng.indicePonderado(itens.map(peso));
  return i < 0 ? undefined : itens[i];
};

/** Melhor reserva para uma posição: primeiro da mesma posição, senão o mais forte. */
const melhorReserva = (lado: EstadoLado, posicao: PosicaoFutebol): string | undefined => {
  const disponiveis = lado.banco
    .map((id) => jogador(lado, id))
    .filter((j): j is JogadorFutebol => j !== undefined && !lado.saiu.has(j.id));
  const daPosicao = disponiveis.filter((j) => j.posicao === posicao);
  const lista =
    daPosicao.length > 0
      ? daPosicao
      : posicao === 'G'
        ? []
        : disponiveis.filter((j) => j.posicao !== 'G');
  let melhor: JogadorFutebol | undefined;
  for (const j of lista) {
    if (
      melhor === undefined ||
      j.forca * fatorCondicao(j.condicao) > melhor.forca * fatorCondicao(melhor.condicao)
    )
      melhor = j;
  }
  return melhor?.id;
};

const substituir = (
  lado: EstadoLado,
  ladoId: Lado,
  saiId: string,
  entraId: string,
  t: number,
  eventos: EventoPartida[],
  lugar?: PosicaoFutebol,
): void => {
  const i = lado.emCampo.findIndex((c) => c.jogadorId === saiId);
  const saindo = lado.emCampo[i];
  if (saindo === undefined) return;
  lado.emCampo[i] = { jogadorId: entraId, lugar: lugar ?? saindo.lugar, titular: false };
  lado.banco = lado.banco.filter((id) => id !== entraId);
  lado.saiu.add(saiId);
  lado.participantes.add(entraId);
  lado.substituicoes += 1;
  eventos.push({ tipo: 'substituicao', t, lado: ladoId, saiId, entraId });
};

/** Setor mais povoado (de onde sai alguém quando o time precisa se reorganizar). */
const setorMaisPovoado = (lado: EstadoLado): PosicaoFutebol => {
  const n = { D: 0, M: 0, A: 0 };
  for (const c of lado.emCampo) if (c.lugar !== 'G') n[c.lugar] += 1;
  if (n.M >= n.D && n.M >= n.A) return 'M';
  return n.D >= n.A ? 'D' : 'A';
};

/** Tira um jogador de campo (expulsão ou lesão) e reorganiza se o gol ficou vazio. */
const retirar = (
  lado: EstadoLado,
  ladoId: Lado,
  id: string,
  t: number,
  eventos: EventoPartida[],
  repor: boolean,
): void => {
  const saindo = lado.emCampo.find((c) => c.jogadorId === id);
  if (saindo === undefined) return;
  lado.saiu.add(id);
  const podeTrocar = lado.substituicoes < PARTIDA.maxSubstituicoes;
  if (repor && podeTrocar) {
    const reserva = melhorReserva(lado, saindo.lugar);
    if (reserva !== undefined) {
      substituir(lado, ladoId, id, reserva, t, eventos);
      return;
    }
  }
  lado.emCampo = lado.emCampo.filter((c) => c.jogadorId !== id);
  if (saindo.lugar !== 'G' || lado.emCampo.length === 0) return;
  // Goleiro saiu sem reposição direta: entra o goleiro reserva no lugar de alguém do setor
  // mais povoado; sem goleiro no banco ou sem trocas, um jogador de linha vai para o gol.
  const setor = setorMaisPovoado(lado);
  const candidatos = lado.emCampo.filter((c) => c.lugar === setor);
  const maisFraco = candidatos.reduce<NoCampo | undefined>(
    (pior, c) =>
      pior === undefined || efetiva(lado, c, false) < efetiva(lado, pior, false) ? c : pior,
    undefined,
  );
  if (maisFraco === undefined) return;
  const goleiroReserva = melhorReserva(lado, 'G');
  if (podeTrocar && goleiroReserva !== undefined) {
    substituir(lado, ladoId, maisFraco.jogadorId, goleiroReserva, t, eventos, 'G');
    return;
  }
  lado.emCampo = lado.emCampo.map((c) => (c === maisFraco ? { ...c, lugar: 'G' } : c));
};

/** Em condição igual, a IA troca primeiro quem corre mais: atacantes, depois meias. */
const ORDEM_DE_TROCA: Readonly<Record<PosicaoFutebol, number>> = { A: 0, M: 1, D: 2, G: 3 };

/** Trocas da IA aos 60': até 3 titulares de menor condição, por reservas da mesma posição. */
const trocasDaIA = (lado: EstadoLado, ladoId: Lado, t: number, eventos: EventoPartida[]): void => {
  lado.trocouAos60 = true;
  const titulares = lado.emCampo
    .filter((c) => c.titular && c.lugar !== 'G')
    .map((c) => ({ c, j: jogador(lado, c.jogadorId) }))
    .filter((x): x is { c: NoCampo; j: JogadorFutebol } => x.j !== undefined)
    .sort(
      (a, b) =>
        a.j.condicao - b.j.condicao || ORDEM_DE_TROCA[a.c.lugar] - ORDEM_DE_TROCA[b.c.lugar],
    );
  let feitas = 0;
  for (const { c, j } of titulares) {
    if (feitas >= PARTIDA.trocasDaIA || lado.substituicoes >= PARTIDA.maxSubstituicoes) break;
    const candidatos = lado.banco
      .map((id) => jogador(lado, id))
      .filter(
        (r): r is JogadorFutebol =>
          r !== undefined && r.posicao === c.lugar && !lado.saiu.has(r.id),
      );
    const reserva = candidatos.sort(
      (a, b) => b.forca * fatorCondicao(b.condicao) - a.forca * fatorCondicao(a.condicao),
    )[0];
    if (reserva === undefined) continue;
    const rendeTitular =
      j.forca * fatorCondicao(j.condicao) * fatorPosicao(j.posicao, c.lugar) * PARTIDA.fatorCansaco;
    if (reserva.forca * fatorCondicao(reserva.condicao) < rendeTitular) continue;
    substituir(lado, ladoId, c.jogadorId, reserva.id, t, eventos);
    feitas++;
  }
};

/** Aplica uma escalação nova pedida pelo técnico. Devolve falso se ela não for válida. */
const aplicarMudanca = (
  lado: EstadoLado,
  ladoId: Lado,
  nova: Escalacao,
  t: number,
  eventos: EventoPartida[],
): boolean => {
  const atuais = new Set(lado.emCampo.map((c) => c.jogadorId));
  const entram = nova.titulares.filter((x) => !atuais.has(x.jogadorId));
  const ficam = new Set(nova.titulares.map((x) => x.jogadorId));
  const saem = [...atuais].filter((id) => !ficam.has(id));
  const valida =
    nova.titulares.length <= lado.emCampo.length &&
    entram.length === saem.length &&
    lado.substituicoes + entram.length <= PARTIDA.maxSubstituicoes &&
    entram.every((x) => lado.banco.includes(x.jogadorId) && !lado.saiu.has(x.jogadorId));
  if (!valida) return false;
  saem.forEach((sai, i) => {
    const entra = entram[i];
    if (entra !== undefined) substituir(lado, ladoId, sai, entra.jogadorId, t, eventos);
  });
  const lugares = new Map(nova.titulares.map((x) => [x.jogadorId, x.lugar]));
  lado.emCampo = lado.emCampo.map((c) => ({ ...c, lugar: lugares.get(c.jogadorId) ?? c.lugar }));
  lado.postura = nova.postura;
  return true;
};

const disputaDePenaltis = (
  lados: readonly [EstadoLado, EstadoLado],
  rng: Rng,
  t: number,
  eventos: EventoPartida[],
): [number, number] => {
  const ordem = lados.map((lado) => {
    const linha = lado.emCampo
      .map((c) => jogador(lado, c.jogadorId))
      .filter((j): j is JogadorFutebol => j !== undefined)
      .sort(
        (a, b) => (a.posicao === 'G' ? 1 : 0) - (b.posicao === 'G' ? 1 : 0) || b.forca - a.forca,
      );
    const goleiro = lado.emCampo.find((c) => c.lugar === 'G');
    const forcaGoleiro =
      goleiro === undefined ? 30 : (jogador(lado, goleiro.jogadorId)?.forca ?? 30);
    return { linha, forcaGoleiro };
  });
  const placar: [number, number] = [0, 0];
  const batidas: [number, number] = [0, 0];
  const cobrar = (ladoId: Lado): void => {
    const minha = ordem[ladoId];
    const dele = ordem[ladoId === 0 ? 1 : 0];
    const k = batidas[ladoId];
    batidas[ladoId] += 1;
    if (minha === undefined || dele === undefined || minha.linha.length === 0) return;
    const batedor = minha.linha[k % minha.linha.length];
    if (batedor === undefined) return;
    const p = Math.min(
      0.92,
      Math.max(0.55, PARTIDA.penaltiConversao + (batedor.forca - dele.forcaGoleiro) * 0.005),
    );
    const convertida = rng.chance(p);
    if (convertida) placar[ladoId] += 1;
    eventos.push({ tipo: 'cobranca', t, lado: ladoId, jogadorId: batedor.id, convertida });
  };
  const decidido = (): boolean =>
    placar[0] > placar[1] + Math.max(0, 5 - batidas[1]) ||
    placar[1] > placar[0] + Math.max(0, 5 - batidas[0]);
  for (let k = 0; k < 5 && !decidido(); k++) {
    cobrar(0);
    if (decidido()) break;
    cobrar(1);
  }
  for (let k = 0; placar[0] === placar[1] && k < 60; k++) {
    cobrar(0);
    cobrar(1);
  }
  if (placar[0] === placar[1]) placar[rng.chance(0.5) ? 0 : 1] += 1;
  return placar;
};

/**
 * Simula uma partida minuto a minuto (doc 02, seção 4). Determinística: o mesmo Rng e as
 * mesmas mudanças dão o mesmo resultado. Uma mudança no instante t só altera o que vem depois.
 */
export const simularPartida = (
  times: readonly [TimeNaPartida, TimeNaPartida],
  opcoes: OpcoesPartida,
  rng: Rng,
  mudancas: readonly Mudanca[] = [],
): ResultadoPartida => executar(times, opcoes, rng, mudancas, null).resultado;

/** Quem está em campo, no banco e quantas trocas cada lado já fez. */
export type SituacaoEmCampo = {
  emCampo: Titular[];
  /** Reservas que ainda podem entrar. */
  banco: string[];
  substituicoes: number;
  postura: Postura;
  amarelados: string[];
};

const fotografar = (lado: EstadoLado): SituacaoEmCampo => ({
  emCampo: lado.emCampo.map((c) => ({ jogadorId: c.jogadorId, lugar: c.lugar })),
  banco: lado.banco.filter(
    (id) => !lado.saiu.has(id) && !lado.emCampo.some((c) => c.jogadorId === id),
  ),
  substituicoes: lado.substituicoes,
  postura: lado.postura,
  amarelados: [...lado.amarelados],
});

/**
 * A situação dos dois lados no começo do instante t, antes das mudanças pedidas para ele.
 * É o que o técnico vê ao pausar ou no intervalo.
 */
export const situacaoNoInstante = (
  times: readonly [TimeNaPartida, TimeNaPartida],
  opcoes: OpcoesPartida,
  rng: Rng,
  mudancas: readonly Mudanca[],
  t: number,
): readonly [SituacaoEmCampo, SituacaoEmCampo] | null =>
  executar(
    times,
    opcoes,
    rng,
    mudancas.filter((m) => m.t < t),
    t,
  ).foto;

const executar = (
  times: readonly [TimeNaPartida, TimeNaPartida],
  opcoes: OpcoesPartida,
  rng: Rng,
  mudancas: readonly Mudanca[],
  observarEm: number | null,
): { resultado: ResultadoPartida; foto: readonly [SituacaoEmCampo, SituacaoEmCampo] | null } => {
  let foto: readonly [SituacaoEmCampo, SituacaoEmCampo] | null = null;
  const lados: [EstadoLado, EstadoLado] = [criarLado(times[0]), criarLado(times[1])];
  const duracao: Duracao = {
    primeiro: 45 + rng.inteiro(1, 3),
    segundo: 45 + rng.inteiro(2, 6),
    prorrogacao: false,
  };
  const eventos: EventoPartida[] = [];
  const gols: [number, number] = [0, 0];
  let somaPosse = 0;
  let instantes = 0;
  let sujo = true;
  let setores: [Setores, Setores] = [SEM_SETORES, SEM_SETORES];
  let posse: readonly [number, number] = [0.5, 0.5];
  let ritmo = 1;
  let cansado = false;

  const jogarInstante = (t: number, minutoDeJogo: number): void => {
    if (t === observarEm) foto = [fotografar(lados[0]), fotografar(lados[1])];
    for (const m of mudancas) {
      if (m.t === t && aplicarMudanca(lados[m.lado], m.lado, m.escalacao, t, eventos)) sujo = true;
    }
    if (!cansado && minutoDeJogo >= PARTIDA.minutoCansaco) {
      cansado = true;
      sujo = true;
      for (const ladoId of [0, 1] as const) {
        const lado = lados[ladoId];
        if (lado.time.ia && !lado.trocouAos60) trocasDaIA(lado, ladoId, t, eventos);
      }
    }
    if (sujo) {
      setores = setoresDoConfronto(lados, opcoes.mando, cansado);
      posse = calcularPosse(setores[0].MEI, setores[1].MEI);
      ritmo = POSTURA[lados[0].postura].ritmo * POSTURA[lados[1].postura].ritmo;
      sujo = false;
    }
    somaPosse += posse[0];
    instantes++;
    for (const ladoId of [0, 1] as const) {
      const lado = lados[ladoId];
      const outro = ladoId === 0 ? 1 : 0;
      if (rng.chance(PARTIDA.chanceBase * ritmo * posse[ladoId])) {
        const penalti = rng.chance(PARTIDA.penaltiParcela);
        const s = setores[ladoId];
        const d = setores[outro];
        const p = penalti ? PARTIDA.penaltiConversao : probabilidadeDeGol(s.ATA, d.DEF, d.GOL);
        if (rng.chance(p)) {
          const autor = sortearPorPeso(
            rng,
            lado.emCampo,
            (c) => PESO_GOL[c.lugar] * (jogador(lado, c.jogadorId)?.forca ?? 0),
          );
          gols[ladoId] += 1;
          eventos.push({
            tipo: 'gol',
            t,
            lado: ladoId,
            jogadorId: autor?.jogadorId ?? '',
            penalti,
          });
        }
      }
      if (rng.chance(PARTIDA.amareloPorMinuto)) {
        const alvo = sortearPorPeso(rng, lado.emCampo, (c) => {
          const j = jogador(lado, c.jogadorId);
          if (j === undefined) return 0;
          return (
            PESO_DISCIPLINA[j.disciplina] *
            (lado.amarelados.has(j.id) ? PARTIDA.cuidadoDoAmarelado : 1)
          );
        });
        if (alvo !== undefined) {
          if (lado.amarelados.has(alvo.jogadorId)) {
            eventos.push({
              tipo: 'vermelho',
              t,
              lado: ladoId,
              jogadorId: alvo.jogadorId,
              segundoAmarelo: true,
            });
            retirar(lado, ladoId, alvo.jogadorId, t, eventos, false);
            sujo = true;
          } else {
            lado.amarelados.add(alvo.jogadorId);
            eventos.push({ tipo: 'amarelo', t, lado: ladoId, jogadorId: alvo.jogadorId });
          }
        }
      }
      if (rng.chance(PARTIDA.vermelhoPorMinuto)) {
        const alvo = sortearPorPeso(rng, lado.emCampo, (c) => {
          const j = jogador(lado, c.jogadorId);
          return j === undefined ? 0 : PESO_DISCIPLINA[j.disciplina];
        });
        if (alvo !== undefined) {
          eventos.push({
            tipo: 'vermelho',
            t,
            lado: ladoId,
            jogadorId: alvo.jogadorId,
            segundoAmarelo: false,
          });
          retirar(lado, ladoId, alvo.jogadorId, t, eventos, false);
          sujo = true;
        }
      }
      const cansados = lado.emCampo.filter(
        (c) => (jogador(lado, c.jogadorId)?.condicao ?? 100) < 60,
      ).length;
      const parcela = lado.emCampo.length === 0 ? 0 : cansados / lado.emCampo.length;
      if (rng.chance(PARTIDA.lesaoPorMinuto * (1 + parcela))) {
        const alvo = lado.emCampo.length > 0 ? rng.escolher(lado.emCampo) : undefined;
        if (alvo !== undefined) {
          eventos.push({
            tipo: 'lesao',
            t,
            lado: ladoId,
            jogadorId: alvo.jogadorId,
            semanas: rng.inteiro(1, 8),
          });
          retirar(lado, ladoId, alvo.jogadorId, t, eventos, true);
          sujo = true;
        }
      }
    }
  };

  let t = 0;
  for (let i = 0; i < duracao.primeiro; i++, t++) jogarInstante(t, Math.min(i + 1, 45));
  eventos.push({ tipo: 'intervalo', t });
  for (let i = 0; i < duracao.segundo; i++, t++) jogarInstante(t, Math.min(46 + i, 90));
  eventos.push({ tipo: 'fimDoTempoNormal', t });

  let penaltis: [number, number] | null = null;
  const ida = opcoes.agregado ?? [0, 0];
  const total = (): [number, number] => [gols[0] + ida[0], gols[1] + ida[1]];
  if (opcoes.mataMata && opcoes.agregado !== undefined) {
    if (total()[0] === total()[1]) penaltis = disputaDePenaltis(lados, rng, t, eventos);
  } else if (opcoes.mataMata && gols[0] === gols[1]) {
    duracao.prorrogacao = true;
    for (let i = 0; i < 30; i++, t++) jogarInstante(t, 91 + i);
    eventos.push({ tipo: 'fimDaProrrogacao', t });
    if (gols[0] === gols[1]) penaltis = disputaDePenaltis(lados, rng, t, eventos);
  }

  const [soma0, soma1] = opcoes.mataMata ? total() : [gols[0], gols[1]];
  const vencedor: Lado | null =
    soma0 > soma1
      ? 0
      : soma1 > soma0
        ? 1
        : penaltis === null
          ? null
          : penaltis[0] > penaltis[1]
            ? 0
            : 1;
  const posseMedia = instantes === 0 ? 0.5 : somaPosse / instantes;
  if (t === observarEm) foto = [fotografar(lados[0]), fotografar(lados[1])];
  const resultado: ResultadoPartida = {
    gols,
    penaltis,
    vencedor,
    eventos,
    duracao,
    participantes: [[...lados[0].participantes], [...lados[1].participantes]],
    posse: [posseMedia, 1 - posseMedia],
  };
  return { resultado, foto };
};

/** Setores dos dois times no apito inicial (para a simulação rápida e para a tela de pré-jogo). */
export const setoresIniciais = (
  times: readonly [TimeNaPartida, TimeNaPartida],
  mando: boolean,
): [Setores, Setores] =>
  setoresDoConfronto([criarLado(times[0]), criarLado(times[1])], mando, false);

export type { Setores };
