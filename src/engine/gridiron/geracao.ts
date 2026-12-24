import type { LigaGridiron, TimeGridironDados } from '../../data/tipos';
import { gerarNome } from '../core/nomes';
import type { Rng } from '../core/rng';
import type { PaisOrigem } from '../core/tipos';
import { ECONOMIA, receitaBase } from './economia';
import { definicaoDe } from './ligas';
import { ELENCO_MENOR, ELENCO_NACIONAL, PESO_SALARIO, TITULARES } from './parametros';
import { melhoresDaPosicao } from './unidades';
import {
  POSICOES_GRIDIRON,
  type JogadorGridiron,
  type PosicaoGridiron,
  type TimeGridiron,
} from './tipos';

export const limitarForcaGridiron = (f: number): number => Math.max(1, Math.min(99, Math.round(f)));

/** Salário de mercado por temporada (doc 04, seção 6), em milhões. Mínimo de 0,8 só nos EUA. */
export const salarioDeMercado = (
  posicao: PosicaoGridiron,
  forca: number,
  idade: number,
  liga: LigaGridiron,
): number => {
  const fatorIdade = idade < 30 ? 1 : idade < 32 ? 0.8 : 0.55;
  const valor = PESO_SALARIO[posicao] * 1.11 ** (forca - 75) * fatorIdade;
  const minimo = liga === 'US1' ? 0.8 : liga === 'US2' ? 0.1 : 0;
  return Math.round(Math.max(minimo, valor) * 1000) / 1000;
};

/** Importado custa 30% a mais que um local de mesma Força. */
const ACRESCIMO_IMPORTADO = 1.3;

/** Quanto cada posição pesa na escolha do importado (o que mais melhora o time). */
const IMPACTO: Partial<Record<PosicaoGridiron, number>> = {
  QB: 3,
  OL: 1,
  DL: 1.2,
  WR: 1,
  DB: 1.1,
  LB: 0.8,
  RB: 0.8,
  TE: 0.4,
};

const CIDADES_ESTRANGEIRAS_AT: Readonly<Record<string, PaisOrigem>> = {
  Praga: 'CZ',
  Székesfehérvár: 'HU',
  Budapeste: 'HU',
  Bratislava: 'SK',
};

export const paisDoTime = (liga: LigaGridiron, cidade: string): PaisOrigem => {
  if (liga === 'US1' || liga === 'US2') return 'US';
  if (liga === 'AT') return CIDADES_ESTRANGEIRAS_AT[cidade] ?? 'AT';
  return liga;
};

export type NovoJogadorGridiron = {
  rng: Rng;
  id: string;
  pais: PaisOrigem;
  liga: LigaGridiron;
  posicao: PosicaoGridiron;
  forca: number;
  idade: number;
  temporada: number;
  importado: boolean;
  apelidos: Set<string>;
};

export const criarJogadorGridiron = (p: NovoJogadorGridiron): JogadorGridiron => {
  const forca = limitarForcaGridiron(p.forca);
  const salario = salarioDeMercado(p.posicao, forca, p.idade, p.liga);
  return {
    id: p.id,
    esporte: 'gridiron',
    nome: gerarNome(p.rng, p.pais, p.apelidos),
    nacionalidade: p.pais,
    idade: p.idade,
    posicao: p.posicao,
    forca,
    importado: p.importado,
    lesao: 0,
    salario: p.importado ? Math.round(salario * ACRESCIMO_IMPORTADO * 1000) / 1000 : salario,
    contratoAte: p.importado ? p.temporada : p.temporada + p.rng.inteiro(0, 3),
    escalacao: 'auto',
    jogos: 0,
  };
};

/**
 * Traz os importados (doc 04, seções 3 e 8): cada um entra na posição em que mais melhora os
 * titulares, no lugar do local mais fraco dessa posição. Força entre o teto da faixa −1 e +6.
 */
export const contratarImportados = (
  rng: Rng,
  time: TimeGridiron,
  quantos: number,
  temporada: number,
  /** Limite de folha: só entra o importado que cabe (doc 04, seção 8). */
  limite = Number.POSITIVE_INFINITY,
  /** Quem não pode perder a vaga para um importado. */
  protegidos: ReadonlySet<string> = new Set(),
): void => {
  const podeSair = (j: JogadorGridiron, p: PosicaoGridiron): boolean =>
    j.posicao === p && !j.importado && !protegidos.has(j.id);
  const def = definicaoDe(time.liga, time.divisao);
  const folha = (): number => time.elenco.reduce((s, j) => s + j.salario, 0);
  const teto = def.faixa[1];
  const apelidos = new Set<string>();
  for (let i = 0; i < quantos; i++) {
    let melhor: { ganho: number; jogador: JogadorGridiron } | null = null;
    for (const posicao of POSICOES_GRIDIRON) {
      const peso = IMPACTO[posicao];
      if (peso === undefined) continue;
      if (!time.elenco.some((j) => podeSair(j, posicao))) continue;
      const candidato = criarJogadorGridiron({
        rng,
        id: `${time.id}-imp-${String(temporada)}-${String(i)}-${posicao}`,
        pais: 'US',
        liga: time.liga,
        posicao,
        forca: teto - 1 + rng.proximo() * 7,
        idade: rng.inteiro(23, 29),
        temporada,
        importado: true,
        apelidos,
      });
      const tit = melhoresDaPosicao(time.elenco, posicao, TITULARES[posicao]);
      const pior = tit.length >= TITULARES[posicao] ? Math.min(...tit.map((j) => j.forca)) : 20;
      const ganho = ((candidato.forca - pior) * peso) / TITULARES[posicao];
      const saiAqui = time.elenco
        .filter((j) => podeSair(j, posicao))
        .reduce((m, j) => Math.min(m, j.salario), Number.POSITIVE_INFINITY);
      const cabe = folha() - (Number.isFinite(saiAqui) ? saiAqui : 0) + candidato.salario <= limite;
      if (cabe && ganho > 0 && (melhor === null || ganho > melhor.ganho))
        melhor = { ganho, jogador: candidato };
    }
    if (melhor === null) return;
    const novo = melhor.jogador;
    const locais = time.elenco
      .filter((j) => podeSair(j, novo.posicao))
      .sort((a, b) => a.forca - b.forca);
    const sai = locais[0];
    time.elenco = time.elenco.filter((j) => j !== sai);
    time.elenco.push(novo);
  }
};

/** Elenco inicial: 53 na Liga Nacional, 40 nas outras (doc 04, seção 3). */
const criarElenco = (
  rng: Rng,
  time: TimeGridiron,
  alvo: number,
  temporada: number,
): JogadorGridiron[] => {
  const nacional = time.liga === 'US1';
  const plano = nacional ? ELENCO_NACIONAL : ELENCO_MENOR;
  const queda = nacional ? 10 : 9;
  const [idadeMin, idadeMax] = nacional ? [22, 33] : [21, 32];
  const pais = paisDoTime(time.liga, time.cidade);
  const apelidos = new Set<string>();
  const elenco: JogadorGridiron[] = [];
  for (const posicao of POSICOES_GRIDIRON) {
    for (let k = 0; k < plano[posicao]; k++) {
      const titular = k < TITULARES[posicao];
      elenco.push(
        criarJogadorGridiron({
          rng,
          id: `${time.id}-${posicao}${String(k + 1)}`,
          pais,
          liga: time.liga,
          posicao,
          forca: rng.gauss(alvo - (titular ? 0 : queda), 4),
          idade: rng.inteiro(idadeMin, idadeMax),
          temporada,
          importado: false,
          apelidos,
        }),
      );
    }
  }
  return elenco;
};

/**
 * Nível de cada time na divisão: o 1º da ordem do CSV fica no topo da faixa e o último na base.
 * Na Liga Nacional a ordem é sorteada (como na liga real, sem divisão de força), com a curva do protótipo.
 */
const niveis = (
  rng: Rng,
  times: readonly TimeGridironDados[],
  faixa: readonly [number, number],
  nacional: boolean,
): Map<string, number> => {
  const ordenados = nacional
    ? rng.embaralhar(times)
    : [...times].sort((a, b) => a.ordem - b.ordem || (a.grupo ?? '').localeCompare(b.grupo ?? ''));
  const n = ordenados.length;
  const [fmin, fmax] = faixa;
  return new Map(
    ordenados.map((t, i) => {
      const x = n > 1 ? i / (n - 1) : 0;
      return [t.id, fmax - (fmax - fmin) * (nacional ? x ** 0.85 : x)];
    }),
  );
};

/** Orçamento inicial de salários: 62% da receita do prestígio (doc 04, seção 8). */
const orcamentoInicial = (t: TimeGridiron): number => receitaBase(t) * ECONOMIA.folhaSobreReceita;

/** Desvio da reputação inicial na Liga Nacional: 12 deixa o desvio das vitórias perto do real (3,1). */
const DESVIO_REP_NACIONAL = 12;

/** Cria os 152 times das seis ligas com elenco, importados e reputação do técnico. */
export const criarTimesGridiron = (
  rng: Rng,
  dados: readonly TimeGridironDados[],
  temporada: number,
): TimeGridiron[] => {
  const grupos = new Map<string, TimeGridironDados[]>();
  for (const d of dados) {
    const chave = `${d.liga}-${String(d.divisao)}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), d]);
  }
  const times: TimeGridiron[] = [];
  for (const lista of grupos.values()) {
    const primeiro = lista[0];
    if (primeiro === undefined) continue;
    const def = definicaoDe(primeiro.liga, primeiro.divisao);
    const nivel = niveis(
      rng.derivar(`nivel-${def.liga}-${String(def.divisao)}`),
      lista,
      def.faixa,
      def.liga === 'US1',
    );
    for (const d of lista) {
      const r = rng.derivar(d.id);
      const time: TimeGridiron = {
        id: d.id,
        nome: d.nome,
        sigla: d.sigla,
        cidade: d.cidade,
        cores: d.cores,
        escudo: d.escudo,
        liga: d.liga,
        divisao: d.divisao,
        grupo: d.grupo,
        elenco: [],
        prestigio: Math.round((nivel.get(d.id) ?? def.faixa[0]) * 10) / 10,
        caixa: 0,
        recem: false,
        ruins: 0,
        reputacao: Math.max(
          10,
          Math.min(95, r.gauss(50, d.liga === 'US1' ? DESVIO_REP_NACIONAL : 15)),
        ),
      };
      time.elenco = criarElenco(r, time, nivel.get(d.id) ?? def.faixa[0], temporada);
      contratarImportados(r, time, def.importados, temporada, orcamentoInicial(time));
      times.push(time);
    }
  }
  return times;
};
