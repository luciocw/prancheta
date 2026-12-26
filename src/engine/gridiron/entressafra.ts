import type { LigaGridiron } from '../../data/tipos';
import type { Rng } from '../core/rng';
import { aproveitamento } from './classificacao';
import {
  carencia,
  ECONOMIA,
  elencoPadrao,
  folhaDoTime,
  LIMITES_ELENCO,
  limiteDeFolha,
  receitaBase,
  temTeto,
} from './economia';
import { ESTRUTURA, type Estrutura } from './estrutura';
import { contratarImportados, criarJogadorGridiron, paisDoTime, salarioDeMercado } from './geracao';
import { definicaoDe, DIVISOES_GRIDIRON } from './ligas';
import { TITULARES } from './parametros';
import { aplicarAcessos, type ResumoDivisao } from './temporada';
import {
  POSICOES_GRIDIRON,
  type JogadorGridiron,
  type PosicaoGridiron,
  type TimeGridiron,
} from './tipos';
import { forcaTitulares, melhoresDaPosicao } from './unidades';

/** Reputação: volta à média, anda com a campanha e tem um acaso (doc 04, seção 8). */
const REP = {
  nacional: { inercia: 0.4, ganho: 0.8, ruido: 13 },
  menores: { inercia: 0.75, ganho: 20, ruido: 5 },
  novo: [45, 12],
  /** Técnico que chega a uma liga nova recomeça perto de 45. */
  chegada: [45, 5],
  /** Reputação mínima para ser chamado de uma liga de baixo. */
  convite: 58,
  chanceConvite: 0.85,
} as const;

/** Peneira e reposição (doc 04, seções 6 e 8). */
export const PENEIRA = {
  calouros: 5,
  abaixo: 10,
  reposicao: 5,
  dispensados: 6,
  dispensadosAbaixo: 3,
} as const;
/** Draft da Liga Nacional: Força média do calouro 79 na 1ª rodada, −2,6 por rodada, desvio 4,5. */
export const DRAFT = {
  rodadas: 7,
  media: 79,
  queda: 2.6,
  desvio: 4.5,
  slot: 4,
  descontoCalouro: 0.45,
  naoDraftado: 62,
} as const;

export type MotivoConvite = 'titulo' | 'reputacao' | 'demissao';
export type ConviteGridiron = { timeId: string; motivo: MotivoConvite };

export type TecnicoGridiron = {
  nome: string;
  timeId: string | null;
  reputacao: number;
  ruins: number;
  historico: {
    ano: number;
    timeId: string;
    liga: LigaGridiron;
    divisao: number;
    posicao: number;
    aproveitamento: number;
    titulo: boolean;
  }[];
  titulos: { ano: number; timeId: string; liga: LigaGridiron; divisao: number }[];
  convites: ConviteGridiron[];
};

export type MundoGridiron = {
  ano: number;
  times: TimeGridiron[];
  tetos: Partial<Record<LigaGridiron, number>>;
  /** O que os clubes construíram; quem não aparece não tem nada. */
  estruturas?: Readonly<Record<string, Estrutura>>;
};

/** Calouro que o técnico escolheu à mão: a opinião do olheiro e a Força de verdade. */
export type CalouroEscolhido = {
  nome: string;
  posicao: PosicaoGridiron;
  /** Rodada do draft; null na peneira e entre os dispensados. */
  rodada: number | null;
  centro: number;
  margem: number;
  forca: number;
};

/** O que a entressafra conta ao técnico humano (tela de fim de temporada). */
export type RelatorioEntressafra = {
  aposentados: string[];
  saida: string[];
  calouros: string[];
  escolhidos: CalouroEscolhido[];
  importados: string[];
  receita: number;
  saldo: number;
  demitido: boolean;
};

const limitar = (x: number, min: number, max: number): number => Math.max(min, Math.min(max, x));
const media = (xs: readonly number[]): number =>
  xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length;

const daDivisao = (
  times: readonly TimeGridiron[],
  liga: LigaGridiron,
  divisao: number,
): TimeGridiron[] => times.filter((t) => t.liga === liga && t.divisao === divisao);

/** Quem tem até 24 anos e joga ao menos 6 partidas de titular evolui 1 ponto a mais. */
export const JOVEM_QUE_JOGA = { idade: 24, jogos: 6, bonus: 1 } as const;

/** Idade "de desgaste": QB, K e P envelhecem 3 anos mais devagar. */
const idadeEfetiva = (j: JogadorGridiron): number =>
  j.idade - (j.posicao === 'QB' || j.posicao === 'K' || j.posicao === 'P' ? 3 : 0);

export const evoluir = (rng: Rng, j: JogadorGridiron): void => {
  const i = idadeEfetiva(j);
  const d =
    i <= 24
      ? rng.inteiro(0, 4)
      : i <= 28
        ? rng.inteiro(-1, 2)
        : i <= 31
          ? rng.inteiro(-3, 1)
          : rng.inteiro(-5, -1);
  const jogou = i <= JOVEM_QUE_JOGA.idade && j.jogos >= JOVEM_QUE_JOGA.jogos;
  j.forca = limitar(j.forca + d + (jogou ? JOVEM_QUE_JOGA.bonus : 0), 20, 99);
  j.idade++;
  j.jogos = 0;
};

const aposenta = (rng: Rng, j: JogadorGridiron): boolean => {
  const i = idadeEfetiva(j);
  return (i >= 33 && rng.chance(0.35)) || i >= 38;
};

export const novoLocal = (
  rng: Rng,
  t: TimeGridiron,
  ano: number,
  posicao: PosicaoGridiron,
  forca: number,
  idade: number,
  rotulo: string,
  calouro = false,
): JogadorGridiron => {
  const j = criarJogadorGridiron({
    rng,
    id: `${t.id}-${rotulo}-${String(ano)}-${String(rng.inteiro(0, 1e9))}`,
    pais: paisDoTime(t.liga, t.cidade),
    liga: t.liga,
    posicao,
    forca,
    idade,
    temporada: ano,
    importado: false,
    apelidos: new Set(),
  });
  if (calouro) {
    j.salario = Math.round(j.salario * DRAFT.descontoCalouro * 1000) / 1000;
    j.contratoAte = ano + 3;
  }
  return j;
};

/**
 * Reputação e demissão de um técnico ao fim da temporada. Devolve true se ele sai. A troca por
 * acaso (4% ao ano) é a rotatividade da IA: o humano só cai pela campanha ou pela reputação.
 */
const avaliarTecnico = (
  rng: Rng,
  t: TimeGridiron,
  ap: number,
  jogos: number,
  humano: boolean,
): boolean => {
  const nacional = t.liga === 'US1';
  const ruim = nacional ? ap * jogos < 6 : ap < 0.34;
  t.ruins = ruim ? t.ruins + 1 : 0;
  if (t.recem) {
    t.ruins = 0;
  } else if (
    t.ruins >= 2 ||
    (rng.chance(0.04) && !humano) ||
    (!nacional && t.reputacao < 42 && rng.chance(0.2))
  ) {
    return true;
  }
  const r = nacional ? REP.nacional : REP.menores;
  const campanha = nacional ? ap * 17 - 8.5 : ap - 0.5;
  t.reputacao = limitar(
    50 + r.inercia * (t.reputacao - 50) + r.ganho * campanha + rng.gauss(0, r.ruido),
    5,
    99,
  );
  return false;
};

const ordemDoDraft = (resumo: ResumoDivisao): string[] => {
  const linhas = resumo.grupos.flatMap((g) => g.classificacao);
  const fase = new Map<string, number>();
  resumo.fases.forEach((f, i) => {
    for (const c of f.confrontos) {
      fase.set(c.casa, i + 1);
      fase.set(c.fora, i + 1);
    }
  });
  const campeao = resumo.campeao;
  return [...linhas]
    .sort(
      (a, b) =>
        (fase.get(a.timeId) ?? 0) +
          (a.timeId === campeao ? 1 : 0) -
          ((fase.get(b.timeId) ?? 0) + (b.timeId === campeao ? 1 : 0)) ||
        aproveitamento(a) - aproveitamento(b) ||
        a.pontosPro - a.pontosContra - (b.pontosPro - b.pontosContra),
    )
    .map((l) => l.timeId);
};

/**
 * Ajusta o elenco ao plano de posições e ao limite de folha, sem mexer nos importados nem em
 * quem o técnico acabou de escolher.
 */
const acertarElenco = (
  rng: Rng,
  t: TimeGridiron,
  ano: number,
  limite: number,
  maximo: number,
  protegidos: ReadonlySet<string>,
): void => {
  const plano = elencoPadrao(t.liga);
  for (const p of POSICOES_GRIDIRON) {
    while (t.elenco.filter((j) => j.posicao === p).length < plano[p]) {
      t.elenco.push(
        novoLocal(
          rng,
          t,
          ano,
          p,
          rng.gauss(t.prestigio - PENEIRA.reposicao, 4),
          rng.inteiro(22, 28),
          'rep',
        ),
      );
    }
  }
  while (t.elenco.length > maximo) {
    const tit = new Set(
      POSICOES_GRIDIRON.flatMap((p) => melhoresDaPosicao(t.elenco, p, TITULARES[p])),
    );
    const reservas = t.elenco.filter((j) => !tit.has(j) && !j.importado && !protegidos.has(j.id));
    const sai = reservas.reduce<JogadorGridiron | undefined>(
      (pior, j) =>
        pior === undefined ||
        j.forca - Math.max(0, j.idade - 28) < pior.forca - Math.max(0, pior.idade - 28)
          ? j
          : pior,
      undefined,
    );
    if (sai === undefined) break;
    t.elenco = t.elenco.filter((j) => j !== sai);
  }
  for (let guarda = 0; folhaDoTime(t) > limite && guarda < 80; guarda++) {
    const caro = t.elenco
      .filter((j) => !j.importado && !protegidos.has(j.id))
      .reduce<JogadorGridiron | undefined>(
        (m, j) => (m === undefined || j.salario > m.salario ? j : m),
        undefined,
      );
    if (caro === undefined) break;
    t.elenco = t.elenco.filter((j) => j !== caro);
    t.elenco.push(
      novoLocal(
        rng,
        t,
        ano,
        caro.posicao,
        Math.min(caro.forca - 6, t.prestigio - 10),
        rng.inteiro(22, 26),
        'barato',
      ),
    );
  }
};

/** O que a primeira parte da entressafra deixa pronto para as escolhas de calouros. */
export type FechamentoDaTemporada = {
  relatorio: RelatorioEntressafra;
  /** Clubes que ficaram sem técnico. */
  vagas: string[];
  /** Ordem do draft da Liga Nacional, uma rodada. */
  ordem: string[];
  /** Quem a Liga Nacional não renovou. */
  livres: JogadorGridiron[];
};

/**
 * Primeira parte da entressafra das seis ligas (doc 04, seção 6): finanças, reputação e
 * demissões, acesso e rebaixamento, aposentadorias, evolução e renovações. O ano do mundo já vira.
 */
export const fecharTemporadaGridiron = (
  rng: Rng,
  mundo: MundoGridiron,
  resumos: readonly ResumoDivisao[],
  humanoId: string | null,
): FechamentoDaTemporada => {
  const ano = mundo.ano + 1;
  const times = mundo.times;
  const porId = new Map(times.map((t) => [t.id, t]));
  const relatorio: RelatorioEntressafra = {
    aposentados: [],
    saida: [],
    calouros: [],
    escolhidos: [],
    importados: [],
    receita: 0,
    saldo: 0,
    demitido: false,
  };
  const vagas: string[] = [];

  // 1. Finanças, prestígio, reputação e demissões, com a campanha que acabou.
  for (const r of resumos) {
    const def = definicaoDe(r.liga, r.divisao);
    const lista = daDivisao(times, r.liga, r.divisao);
    const receitaMedia = media(lista.map(receitaBase));
    const linhas = r.grupos
      .flatMap((g) => g.classificacao)
      .sort((a, b) => aproveitamento(b) - aproveitamento(a));
    linhas.forEach((l, i) => {
      const t = porId.get(l.timeId);
      if (t === undefined) return;
      const ap = aproveitamento(l);
      const base = receitaBase(t);
      const estadio = (mundo.estruturas?.[t.id]?.estadio ?? 0) * ESTRUTURA.estadio * base;
      const receita =
        estadio +
        (temTeto(t.liga)
          ? receitaMedia
          : base * (0.9 + 0.2 * ap) +
            (r.campeao === t.id ? receitaMedia * ECONOMIA.premioCampeao : 0));
      t.caixa =
        Math.round((t.caixa + receita - folhaDoTime(t) - ECONOMIA.operacional * base) * 1000) /
        1000;
      if (t.id === humanoId) {
        relatorio.receita = receita;
        relatorio.saldo = t.caixa;
      }
      const [fmin, fmax] = def.faixa;
      const alvo = fmax - ((fmax - fmin) * i) / Math.max(1, linhas.length - 1);
      t.prestigio = limitar(0.8 * t.prestigio + 0.2 * alvo, fmin - 6, fmax + 3);
      if (avaliarTecnico(rng, t, ap, l.jogos, t.id === humanoId)) {
        if (t.id === humanoId) relatorio.demitido = true;
        vagas.push(t.id);
      }
      t.recem = false;
    });
  }

  // 2. Acesso e rebaixamento, com o prêmio de quem sobe.
  aplicarAcessos(times, resumos);
  for (const r of resumos) {
    for (const id of r.sobem) {
      const t = porId.get(id);
      if (t === undefined) continue;
      t.recem = true;
      const def = definicaoDe(t.liga, t.divisao);
      t.prestigio = Math.max(t.prestigio, def.faixa[0] + 1);
      t.caixa +=
        ECONOMIA.premioAcesso * media(daDivisao(times, t.liga, t.divisao).map(receitaBase));
    }
  }

  // 3. Jogadores: aposentadoria, evolução, contratos.
  const livresNacional: JogadorGridiron[] = [];
  for (const t of times) {
    const humano = t.id === humanoId;
    const ct = mundo.estruturas?.[t.id]?.ct ?? 0;
    const fica: JogadorGridiron[] = [];
    const vencidos: JogadorGridiron[] = [];
    for (const j of t.elenco) {
      j.lesao = 0;
      if (aposenta(rng, j)) {
        if (humano) relatorio.aposentados.push(j.nome);
        continue;
      }
      evoluir(rng, j);
      if (ct > 0 && j.idade <= ESTRUTURA.idadeDoCt && rng.chance(ESTRUTURA.ct * ct))
        j.forca = limitar(j.forca + 1, 20, 99);
      if (j.importado && j.contratoAte < ano) continue;
      if (j.contratoAte < ano) vencidos.push(j);
      else fica.push(j);
    }
    t.elenco = fica;
    const limite = limiteDeFolha(t, daDivisao(times, t.liga, t.divisao), mundo.tetos);
    for (const j of [...vencidos].sort((a, b) => b.forca - a.forca)) {
      j.salario = salarioDeMercado(j.posicao, j.forca, j.idade, t.liga);
      const seriaTitular =
        t.elenco.filter((x) => x.posicao === j.posicao && x.forca > j.forca).length <
        TITULARES[j.posicao];
      const cabe = folhaDoTime(t) + j.salario <= limite * 0.97;
      if (seriaTitular && cabe && rng.chance(0.85)) {
        j.contratoAte = ano + rng.inteiro(1, 3);
        t.elenco.push(j);
      } else {
        if (humano) relatorio.saida.push(j.nome);
        if (t.liga === 'US1') livresNacional.push(j);
      }
    }
  }

  mundo.ano = ano;
  const nacional = resumos.find((r) => r.liga === 'US1');
  return {
    relatorio,
    vagas,
    ordem: nacional === undefined ? [] : ordemDoDraft(nacional),
    livres: livresNacional,
  };
};

/** As escolhas do técnico, quando ele não deixa tudo com o auxiliar. */
export type EscolhasFeitas = {
  /** O draft da Liga Nacional já aconteceu, com os calouros nos elencos. */
  draftFeito: boolean;
  /** Quem entra no lugar da peneira ou dos dispensados automáticos; null: o auxiliar escolhe. */
  novatos: JogadorGridiron[] | null;
  /** Escolhidos que o auxiliar não pode cortar ao montar o elenco. */
  protegidos: ReadonlySet<string>;
};
const TUDO_AUTOMATICO: EscolhasFeitas = {
  draftFeito: false,
  novatos: null,
  protegidos: new Set(),
};

/**
 * Segunda parte da entressafra: draft ou peneira, mercado livre e importados. O time do humano
 * passa pelas mesmas regras; o que o auxiliar escolher pode ser mudado no Mercado.
 */
export const montarElencosGridiron = (
  rng: Rng,
  mundo: MundoGridiron,
  fechamento: Pick<FechamentoDaTemporada, 'relatorio' | 'ordem' | 'livres'>,
  humanoId: string | null,
  escolhas: EscolhasFeitas = TUDO_AUTOMATICO,
): void => {
  const { ano, times } = mundo;
  const { relatorio, ordem } = fechamento;
  const livresNacional = [...fechamento.livres];
  const porId = new Map(times.map((t) => [t.id, t]));

  // 4. Draft da Liga Nacional e mercado livre.
  if (ordem.length > 0) {
    for (let rodada = 0; rodada < DRAFT.rodadas && !escolhas.draftFeito; rodada++) {
      ordem.forEach((id, slot) => {
        const t = porId.get(id);
        if (t === undefined) return;
        const f = rng.gauss(
          DRAFT.media - DRAFT.queda * rodada - (DRAFT.slot * slot) / Math.max(1, ordem.length - 1),
          DRAFT.desvio,
        );
        const j = novoLocal(rng, t, ano, carencia(t), f, rng.inteiro(21, 23), 'draft', true);
        t.elenco.push(j);
        if (id === humanoId)
          relatorio.calouros.push(`${j.nome} (${j.posicao}, ${String(rodada + 1)}ª rodada)`);
      });
    }
    livresNacional.sort((a, b) => b.forca - a.forca);
    const teto = mundo.tetos.US1 ?? Number.POSITIVE_INFINITY;
    for (const t of [...daDivisao(times, 'US1', 1)].sort(
      (a, b) => folhaDoTime(a) - folhaDoTime(b),
    )) {
      while (t.elenco.length < LIMITES_ELENCO.nacional) {
        const folga = teto - folhaDoTime(t) - 0.8 * (LIMITES_ELENCO.nacional - t.elenco.length - 1);
        const p = carencia(t);
        const i = livresNacional.findIndex((j) => j.posicao === p && j.salario <= folga);
        const j = i >= 0 ? livresNacional.splice(i, 1)[0] : undefined;
        t.elenco.push(
          j ??
            novoLocal(
              rng,
              t,
              ano,
              p,
              rng.gauss(DRAFT.naoDraftado, 4),
              rng.inteiro(22, 25),
              'livre',
            ),
        );
        if (j !== undefined) j.contratoAte = ano + rng.inteiro(0, 2);
      }
    }
  }

  // 5. Cada divisão completa os elencos: Liga Nacional e Primavera com o teto; as outras com peneira e importados.
  for (const def of DIVISOES_GRIDIRON) {
    const lista = daDivisao(times, def.liga, def.divisao);
    for (const t of lista) {
      const limite = limiteDeFolha(t, lista, mundo.tetos);
      const protegidos = t.id === humanoId ? escolhas.protegidos : TUDO_AUTOMATICO.protegidos;
      if (t.id === humanoId && escolhas.novatos !== null) {
        t.elenco.push(...escolhas.novatos);
      } else if (def.liga === 'US2') {
        for (let i = 0; i < PENEIRA.dispensados; i++) {
          t.elenco.push(
            novoLocal(
              rng,
              t,
              ano,
              carencia(t),
              rng.gauss((def.faixa[0] + def.faixa[1]) / 2 - PENEIRA.dispensadosAbaixo, 4),
              rng.inteiro(23, 27),
              'disp',
            ),
          );
        }
      } else if (def.liga !== 'US1') {
        const nivel = Math.max(forcaTitulares(t.elenco), t.prestigio);
        for (let i = 0; i < PENEIRA.calouros; i++) {
          const j = novoLocal(
            rng,
            t,
            ano,
            carencia(t),
            rng.gauss(nivel - PENEIRA.abaixo, 4),
            rng.inteiro(20, 23),
            'peneira',
          );
          t.elenco.push(j);
          if (t.id === humanoId) relatorio.calouros.push(`${j.nome} (${j.posicao})`);
        }
      }
      const maximo =
        def.liga === 'US1'
          ? LIMITES_ELENCO.nacional
          : POSICOES_GRIDIRON.reduce((s, p) => s + elencoPadrao(def.liga)[p], 0);
      acertarElenco(rng, t, ano, limite, maximo, protegidos);
      if (def.importados > 0) {
        const antes = new Set(t.elenco);
        contratarImportados(rng, t, def.importados + (t.recem ? 2 : 0), ano, limite, protegidos);
        if (t.id === humanoId)
          relatorio.importados.push(
            ...t.elenco.filter((j) => !antes.has(j)).map((j) => `${j.nome} (${j.posicao})`),
          );
      }
    }
  }
};

/** A entressafra inteira, com o auxiliar escolhendo tudo. */
export const entressafraGridiron = (
  rng: Rng,
  mundo: MundoGridiron,
  resumos: readonly ResumoDivisao[],
  humanoId: string | null,
): void => {
  montarElencosGridiron(
    rng,
    mundo,
    fecharTemporadaGridiron(rng, mundo, resumos, humanoId),
    humanoId,
  );
};

const degrau = (t: TimeGridiron): number => definicaoDe(t.liga, t.divisao).degrau;

/**
 * Escada de carreira (doc 04, seção 8): as vagas são preenchidas de cima para baixo. O campeão
 * de uma liga tem prioridade nas vagas do degrau de cima; senão, com 85% de chance, vai o técnico
 * de maior reputação (58 ou mais) que trabalha um ou dois degraus abaixo; senão, um estreante.
 * O humano recebe convites antes: por título (sempre há uma vaga no degrau de cima) e por reputação.
 */
export const preencherVagas = (
  rng: Rng,
  mundo: MundoGridiron,
  vagasIniciais: readonly string[],
  campeoes: readonly string[],
  humano: TecnicoGridiron,
  /** Clube que o humano dirigia na temporada que acabou (o mesmo de `humano.timeId`, se não caiu). */
  anterior: string | null = humano.timeId,
): ConviteGridiron[] => {
  const porId = new Map(mundo.times.map((t) => [t.id, t]));
  const vagas = new Set(vagasIniciais);
  const convites: ConviteGridiron[] = [];
  const meu = humano.timeId === null ? undefined : porId.get(humano.timeId);
  if (anterior !== null) vagas.delete(anterior);
  const campeao = meu !== undefined && campeoes.includes(meu.id);

  if (meu !== undefined) {
    const meuDegrau = degrau(meu);
    if (campeao) {
      const acima = mundo.times.filter((t) => degrau(t) === meuDegrau + 1);
      const livre = acima.find((t) => vagas.has(t.id));
      const alvo = livre ?? [...acima].sort((a, b) => a.reputacao - b.reputacao)[0];
      if (alvo !== undefined) {
        vagas.delete(alvo.id);
        convites.push({ timeId: alvo.id, motivo: 'titulo' });
      }
    }
    if (humano.reputacao >= REP.convite) {
      for (const t of mundo.times) {
        if (convites.length >= 3) break;
        const d = degrau(t);
        if (
          vagas.has(t.id) &&
          d > meuDegrau &&
          d <= meuDegrau + 2 &&
          rng.chance(REP.chanceConvite)
        ) {
          vagas.delete(t.id);
          convites.push({ timeId: t.id, motivo: 'reputacao' });
        }
      }
    }
  } else {
    // Sem clube: convites de vagas do degrau em que estava ou abaixo, nunca do clube que o demitiu.
    const antigo = anterior === null ? undefined : porId.get(anterior);
    const teto = antigo === undefined ? 1 : degrau(antigo);
    const abertas = mundo.times.filter((t) => vagas.has(t.id) && degrau(t) <= teto);
    abertas.sort((a, b) => degrau(b) - degrau(a));
    for (const t of abertas) {
      if (convites.length >= 3) break;
      convites.push({ timeId: t.id, motivo: 'demissao' });
    }
    for (const c of convites) vagas.delete(c.timeId);
  }
  // Vagas oferecidas ao humano ficam com um técnico interino até ele decidir.
  for (const c of convites) {
    const t = porId.get(c.timeId);
    if (t !== undefined) t.reputacao = limitar(rng.gauss(REP.novo[0], REP.novo[1]), 10, 95);
  }

  // A IA preenche o resto, do degrau mais alto para o mais baixo.
  const degrauDe = (id: string): number => {
    const t = porId.get(id);
    return t === undefined ? -1 : degrau(t);
  };
  const promovidos = new Set<string>();
  for (let rodada = 0; rodada < 200 && vagas.size > 0; rodada++) {
    const id = [...vagas].sort((a, b) => degrauDe(b) - degrauDe(a))[0];
    if (id === undefined) break;
    vagas.delete(id);
    const t = porId.get(id);
    if (t === undefined) continue;
    const d = degrau(t);
    const abaixo = mundo.times.filter(
      (x) =>
        x.id !== humano.timeId &&
        !promovidos.has(x.id) &&
        !vagas.has(x.id) &&
        degrau(x) < d &&
        degrau(x) >= d - 2,
    );
    const campeaoAbaixo = abaixo.find((x) => campeoes.includes(x.id) && degrau(x) === d - 1);
    const melhor =
      campeaoAbaixo ??
      (rng.chance(REP.chanceConvite)
        ? [...abaixo]
            .filter((x) => x.reputacao >= REP.convite)
            .sort((a, b) => b.reputacao - a.reputacao)[0]
        : undefined);
    if (melhor !== undefined) {
      promovidos.add(melhor.id);
      t.reputacao = limitar(rng.gauss(REP.chegada[0], REP.chegada[1]), 10, 95);
      t.ruins = 0;
      vagas.add(melhor.id);
    } else {
      t.reputacao = limitar(rng.gauss(REP.novo[0], REP.novo[1]), 10, 95);
      t.ruins = 0;
    }
  }
  return convites;
};

/** O humano assume um clube: recomeça perto de 45 se mudou de liga. */
export const assumirClube = (
  rng: Rng,
  mundo: MundoGridiron,
  humano: TecnicoGridiron,
  timeId: string,
): void => {
  const novo = mundo.times.find((t) => t.id === timeId);
  if (novo === undefined) return;
  const antigo =
    humano.timeId === null ? undefined : mundo.times.find((t) => t.id === humano.timeId);
  if (antigo !== undefined && antigo.id !== novo.id) {
    antigo.reputacao = limitar(rng.gauss(REP.novo[0], REP.novo[1]), 10, 95);
    antigo.ruins = 0;
  }
  if (antigo === undefined || antigo.liga !== novo.liga)
    humano.reputacao = limitar(rng.gauss(REP.chegada[0], REP.chegada[1]), 10, 95);
  humano.timeId = novo.id;
  humano.ruins = 0;
  humano.convites = [];
  novo.reputacao = humano.reputacao;
  novo.ruins = 0;
};
