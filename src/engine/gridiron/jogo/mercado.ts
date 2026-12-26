import { Rng } from '../../core/rng';
import { folhaDoTime, limiteDeFolha, LIMITES_ELENCO } from '../economia';
import { criarJogadorGridiron, paisDoTime, salarioDeMercado } from '../geracao';
import { definicaoDe } from '../ligas';
import { PESO_SALARIO, TITULARES } from '../parametros';
import type { JogadorGridiron, PosicaoGridiron, TimeGridiron } from '../tipos';
import { melhoresDaPosicao, unidadesDoTime } from '../unidades';
import type { SaveGridiron } from './tipos';

/** Mercado do técnico humano (doc 04, seção 6). */
export const MERCADO = {
  /** Agentes livres por posição no começo da temporada. */
  livres: { QB: 2, RB: 2, WR: 3, TE: 2, OL: 4, DL: 4, LB: 3, DB: 4, K: 1, P: 1 },
  /** Força média dos livres, abaixo do meio da faixa da divisão, e o desvio. */
  abaixo: 5,
  desvio: 4,
  importados: 5,
  /** Quem sobra pede 10% a menos por semana, até a metade do valor de mercado. */
  queda: 0.9,
  piso: 0.5,
  /** Chance por semana de cada livre assinar com outro clube, e de chegar um nome novo. */
  assina: 0.12,
  chega: 0.7,
  /** Depois da primeira semana, dispensar custa ao menos metade do salário do ano. */
  multa: 0.5,
  /** O outro clube quer receber 10% a mais do que dá. */
  agio: 1.1,
  /**
   * Disputa: quantos clubes da divisão se mexem por um livre, em média; quantos entram no máximo; e
   * até quanto a mais pagam. Cerca de metade dos nomes bons é disputada.
   */
  disputa: { media: 0.8, clubes: 2, maximo: 0.4, passo: 0.1 },
  /** Contrato mais longo custa mais por ano. */
  fatorAnos: { 1: 1, 2: 1.05, 3: 1.1 },
} as const;

export type Anos = 1 | 2 | 3;

const POSICOES_IMPORTADAS = ['QB', 'RB', 'WR', 'OL', 'DL', 'LB', 'DB'] as const;

const arredondar = (x: number): number => Math.round(x * 1000) / 1000;

const meuDe = (save: SaveGridiron): TimeGridiron | undefined =>
  save.times.find((t) => t.id === save.tecnico.timeId);

const colegas = (save: SaveGridiron, t: TimeGridiron): TimeGridiron[] =>
  save.times.filter((x) => x.liga === t.liga && x.divisao === t.divisao);

const semanasRegulares = (save: SaveGridiron, t: TimeGridiron): number =>
  save.divisoes.find((d) => d.liga === t.liga && d.divisao === t.divisao)?.semanas.length ?? 0;

/** Última semana (contando de 1) em que se pode trocar: a metade da temporada regular (a 9ª na Liga Nacional). */
export const prazoDeTroca = (save: SaveGridiron, t: TimeGridiron): number =>
  Math.ceil(semanasRegulares(save, t) / 2);

/** Contratar e dispensar: durante toda a temporada regular. */
export const mercadoAberto = (save: SaveGridiron): boolean => {
  const t = meuDe(save);
  return t !== undefined && save.fase === 'temporada' && save.semana < semanasRegulares(save, t);
};

export const trocasAbertas = (save: SaveGridiron): boolean => {
  const t = meuDe(save);
  return t !== undefined && save.fase === 'temporada' && save.semana < prazoDeTroca(save, t);
};

/** Folha com os salários de quem foi dispensado neste ano, o limite e as vagas. */
export type Situacao = {
  folha: number;
  limite: number;
  espaco: number;
  elenco: number;
  maximo: number;
  importados: number;
  vagasImportados: number;
};

export const situacaoDoElenco = (save: SaveGridiron, t: TimeGridiron): Situacao => {
  const folha = folhaDoTime(t) + (t.id === save.tecnico.timeId ? save.multas : 0);
  const limite = limiteDeFolha(t, colegas(save, t), save.tetos);
  const def = definicaoDe(t.liga, t.divisao);
  return {
    folha,
    limite,
    espaco: limite - folha,
    elenco: t.elenco.length,
    maximo: t.liga === 'US1' ? LIMITES_ELENCO.nacional : LIMITES_ELENCO.maximo,
    importados: t.elenco.filter((j) => j.importado).length,
    vagasImportados: def.importados === 0 ? 0 : def.importados + (t.recem ? 2 : 0),
  };
};

const criarLivre = (
  rng: Rng,
  t: TimeGridiron,
  ano: number,
  posicao: PosicaoGridiron,
  rotulo: string,
  importado: boolean,
): JogadorGridiron => {
  const [fmin, fmax] = definicaoDe(t.liga, t.divisao).faixa;
  const j = criarJogadorGridiron({
    rng,
    id: `livre-${String(ano)}-${rotulo}`,
    pais: importado ? 'US' : paisDoTime(t.liga, t.cidade),
    liga: t.liga,
    posicao,
    forca: importado
      ? fmax - 1 + rng.proximo() * 7
      : rng.gauss((fmin + fmax) / 2 - MERCADO.abaixo, MERCADO.desvio),
    idade: importado ? rng.inteiro(23, 29) : rng.inteiro(21, 32),
    temporada: ano,
    importado,
    apelidos: new Set(),
  });
  j.contratoAte = ano;
  return j;
};

/**
 * Monta a lista de agentes livres da divisão do técnico, no começo da temporada ou quando ele
 * assume outro clube. `exJogadores` são os que saíram do elenco dele na entressafra. Os sorteios
 * derivam do estado do save, sem consumi-lo.
 */
export const abrirMercado = (
  save: SaveGridiron,
  exJogadores: readonly JogadorGridiron[] = [],
): void => {
  save.multas = 0;
  save.trocas = [];
  save.livres = [];
  const t = meuDe(save);
  if (t === undefined) return;
  const rng = new Rng(save.rng).derivar(`mercado-${String(save.ano)}-${t.id}`);
  save.livres = exJogadores.map((j) => ({
    ...j,
    lesao: 0,
    jogos: 0,
    escalacao: 'auto',
    contratoAte: save.ano,
    salario: salarioDeMercado(j.posicao, j.forca, j.idade, t.liga),
  }));
  const quantos: Readonly<Record<PosicaoGridiron, number>> = MERCADO.livres;
  for (const posicao of ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P'] as const) {
    for (let i = 0; i < quantos[posicao]; i++)
      save.livres.push(criarLivre(rng, t, save.ano, posicao, `${posicao}${String(i)}`, false));
  }
  if (definicaoDe(t.liga, t.divisao).importados > 0) {
    for (const p of rng.embaralhar(POSICOES_IMPORTADAS).slice(0, MERCADO.importados))
      save.livres.push(criarLivre(rng, t, save.ano, p, `imp-${p}`, true));
  }
};

/** Uma semana de mercado: alguns livres assinam com outros clubes, os pedidos caem, chega gente nova. */
export const passarSemanaDoMercado = (save: SaveGridiron): void => {
  const t = meuDe(save);
  if (t === undefined || !mercadoAberto(save)) return;
  const rng = new Rng(save.rng).derivar(
    `mercado-semana-${String(save.ano)}-${String(save.semana)}`,
  );
  const divisao = colegas(save, t);
  const outros = divisao.filter((x) => x.id !== t.id);
  save.livres = save.livres.filter((j) => {
    if (!rng.chance(MERCADO.assina)) return true;
    // O importado que ninguém trouxe vai para outra liga.
    if (j.importado) return false;
    for (const x of rng.embaralhar(outros)) {
      const pior = x.elenco
        .filter((y) => y.posicao === j.posicao && !y.importado)
        .sort((a, b) => a.forca - b.forca)[0];
      if (pior === undefined || pior.forca >= j.forca) continue;
      const folha = folhaDoTime(x) - pior.salario + j.salario;
      if (folha > limiteDeFolha(x, divisao, save.tetos)) continue;
      x.elenco = [...x.elenco.filter((y) => y !== pior), j];
      return false;
    }
    return true;
  });
  for (const j of save.livres) {
    const mercado = salarioDeMercado(j.posicao, j.forca, j.idade, t.liga);
    j.salario = arredondar(Math.max(mercado * MERCADO.piso, j.salario * MERCADO.queda));
  }
  if (rng.chance(MERCADO.chega)) {
    const p = rng.escolher(['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB'] as const);
    save.livres.push(criarLivre(rng, t, save.ano, p, `s${String(save.semana)}`, false));
  }
};

export type Recusa =
  | { ok: false; motivo: 'fechado' | 'indisponivel' | 'elencoCheio' | 'importados' | 'minimo' }
  | { ok: false; motivo: 'folha'; falta: number };
export type Permissao = { ok: true } | Recusa;

/** Salário por ano que o jogador pede para assinar por `anos` temporadas. */
export const pedidoDoLivre = (
  j: JogadorGridiron,
  anos: Anos,
  oferta: number | null = null,
): number => arredondar(Math.max(j.salario, oferta ?? 0) * MERCADO.fatorAnos[anos]);

/** Importado assina só por um ano. */
export const anosPossiveis = (j: JogadorGridiron): readonly Anos[] =>
  j.importado ? [1] : [1, 2, 3];

export type Rival = { timeId: string; limite: number };

/**
 * Clubes da divisão que também querem o livre, e até quanto cada um paga por ano. Só entra quem
 * teria nele um titular e tem espaço na folha. Vale o mesmo sorteio a semana inteira: fechar e
 * abrir a janela não muda os rivais.
 */
export const rivaisPor = (save: SaveGridiron, j: JogadorGridiron): Rival[] => {
  const t = meuDe(save);
  if (t === undefined || j.importado) return [];
  const rng = new Rng(save.rng).derivar(`disputa-${j.id}`);
  const divisao = colegas(save, t);
  const { media, clubes, maximo } = MERCADO.disputa;
  const podem = divisao.filter((x) => {
    const pior = piorDaPosicao(x, j.posicao);
    if (x.id === t.id || pior === undefined || !interessa(x, j)) return false;
    return folhaDoTime(x) - pior.salario + j.salario <= limiteDeFolha(x, divisao, save.tetos);
  });
  return podem
    .filter(() => rng.chance(media / Math.max(2, podem.length)))
    .slice(0, clubes)
    .map((x) => ({
      timeId: x.id,
      limite: arredondar(j.salario * (1 + maximo * rng.derivar(x.id).proximo())),
    }));
};

/**
 * Meio passo da disputa: um lance do rival ou uma resposta. Arredonda sempre para cima
 * ($ 1 mil no mínimo): com salário baixo, o lance ficaria parado para sempre.
 */
const meioPasso = (salarioBase: number): number =>
  Math.ceil((salarioBase * MERCADO.disputa.passo * 1000) / 2) / 1000;

/** O maior lance de um rival acima do oferecido; null quando ninguém cobre. */
export const quemCobre = (
  rivais: readonly Rival[],
  salarioBase: number,
  oferta: number,
): { timeId: string; lance: number } | null => {
  const minimo = oferta + meioPasso(salarioBase);
  const rival = [...rivais].sort((a, b) => b.limite - a.limite).find((r) => r.limite >= minimo);
  return rival === undefined
    ? null
    : { timeId: rival.timeId, lance: arredondar(Math.min(rival.limite, minimo)) };
};

/** A oferta que cobre o lance de um rival. */
export const cobrir = (salarioBase: number, lance: number): number =>
  arredondar(lance + meioPasso(salarioBase));

const piorDaPosicao = (x: TimeGridiron, p: PosicaoGridiron): JogadorGridiron | undefined =>
  x.elenco.filter((y) => y.posicao === p && !y.importado).sort((a, b) => a.forca - b.forca)[0];

export const podeContratar = (
  save: SaveGridiron,
  id: string,
  anos: Anos,
  /** Salário por ano, sem o acréscimo do contrato longo; sem ele, vale o que o jogador pede. */
  oferta: number | null = null,
): Permissao => {
  const t = meuDe(save);
  const j = save.livres.find((x) => x.id === id);
  if (!mercadoAberto(save)) return { ok: false, motivo: 'fechado' };
  if (t === undefined || j === undefined || !anosPossiveis(j).includes(anos))
    return { ok: false, motivo: 'indisponivel' };
  const s = situacaoDoElenco(save, t);
  if (s.elenco >= s.maximo) return { ok: false, motivo: 'elencoCheio' };
  if (j.importado && s.importados >= s.vagasImportados) return { ok: false, motivo: 'importados' };
  const falta = pedidoDoLivre(j, anos, oferta) - s.espaco;
  return falta > 0 ? { ok: false, motivo: 'folha', falta } : { ok: true };
};

/** Assina com o livre. Se há rivais, a oferta precisa ser maior do que todos pagam. */
export const contratarLivre = (
  atual: SaveGridiron,
  id: string,
  anos: Anos,
  oferta: number | null = null,
): SaveGridiron => {
  if (!podeContratar(atual, id, anos, oferta).ok) return atual;
  const livre = atual.livres.find((x) => x.id === id);
  if (
    livre === undefined ||
    quemCobre(rivaisPor(atual, livre), livre.salario, Math.max(livre.salario, oferta ?? 0)) !== null
  )
    return atual;
  const save = structuredClone(atual);
  const t = meuDe(save);
  const j = save.livres.find((x) => x.id === id);
  if (t === undefined || j === undefined) return atual;
  save.livres = save.livres.filter((x) => x !== j);
  t.elenco.push({
    ...j,
    salario: pedidoDoLivre(j, anos, oferta),
    contratoAte: save.ano + anos - 1,
  });
  return save;
};

/** O técnico desistiu da disputa: o livre assina com o rival pelo último lance dele. */
export const perderLivre = (
  atual: SaveGridiron,
  id: string,
  timeId: string,
  lance: number,
): SaveGridiron => {
  const livre = atual.livres.find((x) => x.id === id);
  if (livre === undefined || !rivaisPor(atual, livre).some((r) => r.timeId === timeId))
    return atual;
  const save = structuredClone(atual);
  const x = save.times.find((y) => y.id === timeId);
  if (x === undefined) return atual;
  save.livres = save.livres.filter((y) => y.id !== id);
  const pior = piorDaPosicao(x, livre.posicao);
  x.elenco = [...x.elenco.filter((y) => y !== pior), { ...livre, salario: lance }];
  return save;
};

const naPosicao = (t: TimeGridiron, p: PosicaoGridiron): number =>
  t.elenco.filter((j) => j.posicao === p).length;

/**
 * Quanto do salário deste ano continua na folha se o técnico dispensar o jogador: nada antes da
 * primeira semana; depois, ao menos metade, e mais conforme a temporada anda.
 */
export const custoDaDispensa = (save: SaveGridiron, j: JogadorGridiron): number => {
  const t = meuDe(save);
  if (t === undefined || save.semana === 0) return 0;
  const passou = save.semana / Math.max(1, semanasRegulares(save, t));
  return arredondar(j.salario * Math.min(1, Math.max(MERCADO.multa, passou)));
};

export const podeDispensar = (save: SaveGridiron, id: string): Permissao => {
  const t = meuDe(save);
  const j = t?.elenco.find((x) => x.id === id);
  if (!mercadoAberto(save)) return { ok: false, motivo: 'fechado' };
  if (t === undefined || j === undefined) return { ok: false, motivo: 'indisponivel' };
  return t.elenco.length <= LIMITES_ELENCO.minimo || naPosicao(t, j.posicao) <= TITULARES[j.posicao]
    ? { ok: false, motivo: 'minimo' }
    : { ok: true };
};

export const dispensar = (atual: SaveGridiron, id: string): SaveGridiron => {
  if (!podeDispensar(atual, id).ok) return atual;
  const save = structuredClone(atual);
  const t = meuDe(save);
  const j = t?.elenco.find((x) => x.id === id);
  if (t === undefined || j === undefined) return atual;
  save.multas = arredondar(save.multas + custoDaDispensa(save, j));
  t.elenco = t.elenco.filter((x) => x !== j);
  return save;
};

/** Salário por ano para renovar por mais `anos` temporadas; nunca menos do que ele já ganha. */
export const pedidoDaRenovacao = (t: TimeGridiron, j: JogadorGridiron, anos: Anos): number =>
  arredondar(
    Math.max(
      j.salario,
      salarioDeMercado(j.posicao, j.forca, j.idade, t.liga) * MERCADO.fatorAnos[anos],
    ),
  );

/** Renova quem está no último ano de contrato; o importado assina de novo só na entressafra. */
export const podeRenovar = (save: SaveGridiron, id: string, anos: Anos): Permissao => {
  const t = meuDe(save);
  const j = t?.elenco.find((x) => x.id === id);
  if (save.fase !== 'temporada') return { ok: false, motivo: 'fechado' };
  if (t === undefined || j === undefined || j.importado || j.contratoAte > save.ano)
    return { ok: false, motivo: 'indisponivel' };
  const aumento = pedidoDaRenovacao(t, j, anos) - j.salario;
  const { espaco } = situacaoDoElenco(save, t);
  return aumento > 0 && aumento > espaco
    ? { ok: false, motivo: 'folha', falta: aumento - espaco }
    : { ok: true };
};

export const renovar = (atual: SaveGridiron, id: string, anos: Anos): SaveGridiron => {
  if (!podeRenovar(atual, id, anos).ok) return atual;
  const save = structuredClone(atual);
  const t = meuDe(save);
  const j = t?.elenco.find((x) => x.id === id);
  if (t === undefined || j === undefined) return atual;
  j.salario = pedidoDaRenovacao(t, j, anos);
  j.contratoAte = save.ano + anos;
  return save;
};

/** Valor de troca: o peso da posição, a Força e a idade. */
export const valorDeTroca = (j: JogadorGridiron): number => {
  const idade = j.idade <= 24 ? 1.25 : j.idade <= 28 ? 1 : j.idade <= 31 ? 0.75 : 0.4;
  return PESO_SALARIO[j.posicao] * 1.11 ** (j.forca - 75) * idade;
};

/** Quanto o time rende em campo, somando as unidades. */
const rendimento = (t: TimeGridiron): number => {
  const u = unidadesDoTime(t);
  return (u.passe + u.corrida + u.defPasse + u.defCorrida) / 4;
};

const comTroca = (t: TimeGridiron, sai: JogadorGridiron, entra: JogadorGridiron): TimeGridiron => ({
  ...t,
  elenco: [...t.elenco.filter((j) => j.id !== sai.id), { ...entra, escalacao: 'auto' }],
});

export type Proposta = {
  timeId: string;
  recebe: JogadorGridiron;
  /** Quanto o meu time ganha ou perde de Força em campo. */
  ganho: number;
};

const temGenteDepois = (t: TimeGridiron, sai: JogadorGridiron, entra: JogadorGridiron): boolean =>
  sai.posicao === entra.posicao || naPosicao(t, sai.posicao) > TITULARES[sai.posicao];

const folhaAceita = (antes: number, depois: number, limite: number): boolean =>
  depois <= limite || depois <= antes;

/** O clube só se interessa por quem entraria no time dele. */
const interessa = (x: TimeGridiron, meu: JogadorGridiron): boolean => {
  const tit = melhoresDaPosicao(x.elenco, meu.posicao, TITULARES[meu.posicao]);
  return tit.length < TITULARES[meu.posicao] || tit.some((j) => j.forca < meu.forca);
};

/**
 * O que os outros clubes da divisão dariam por um jogador meu. Um clube só troca se receber mais
 * valor do que dá, se o time dele não piorar e se a folha couber; cada clube troca uma vez por
 * temporada comigo. Vêm até duas opções por clube, das melhores para o meu time às piores.
 */
export const propostasDeTroca = (save: SaveGridiron, id: string): Proposta[] => {
  const t = meuDe(save);
  const meu = t?.elenco.find((j) => j.id === id);
  if (t === undefined || meu === undefined || meu.importado || meu.lesao > 0) return [];
  if (!trocasAbertas(save)) return [];
  const divisao = colegas(save, t);
  const minha = situacaoDoElenco(save, t);
  const meuRendimento = rendimento(t);
  const valor = valorDeTroca(meu);
  const propostas: Proposta[] = [];
  for (const x of divisao) {
    if (x.id === t.id || save.trocas.includes(x.id) || !interessa(x, meu)) continue;
    const folha = folhaDoTime(x);
    const limite = limiteDeFolha(x, divisao, save.tetos);
    const antes = rendimento(x);
    const daqui: Proposta[] = [];
    for (const j of x.elenco) {
      if (j.importado || j.lesao > 0 || valor < valorDeTroca(j) * MERCADO.agio) continue;
      if (!temGenteDepois(x, j, meu) || !temGenteDepois(t, meu, j)) continue;
      if (!folhaAceita(folha, folha - j.salario + meu.salario, limite)) continue;
      if (!folhaAceita(minha.folha, minha.folha - meu.salario + j.salario, minha.limite)) continue;
      if (rendimento(comTroca(x, j, meu)) < antes) continue;
      daqui.push({
        timeId: x.id,
        recebe: j,
        ganho: rendimento(comTroca(t, meu, j)) - meuRendimento,
      });
    }
    daqui.sort((a, b) => b.ganho - a.ganho || valorDeTroca(b.recebe) - valorDeTroca(a.recebe));
    propostas.push(...daqui.slice(0, 2));
  }
  return propostas.sort(
    (a, b) => b.ganho - a.ganho || valorDeTroca(b.recebe) - valorDeTroca(a.recebe),
  );
};

export const aceitarTroca = (
  atual: SaveGridiron,
  meuId: string,
  timeId: string,
  recebeId: string,
): SaveGridiron => {
  const vale = propostasDeTroca(atual, meuId).some(
    (p) => p.timeId === timeId && p.recebe.id === recebeId,
  );
  if (!vale) return atual;
  const save = structuredClone(atual);
  const t = meuDe(save);
  const x = save.times.find((y) => y.id === timeId);
  const sai = t?.elenco.find((j) => j.id === meuId);
  const entra = x?.elenco.find((j) => j.id === recebeId);
  if (t === undefined || x === undefined || sai === undefined || entra === undefined) return atual;
  t.elenco = comTroca(t, sai, entra).elenco;
  x.elenco = comTroca(x, entra, sai).elenco;
  save.trocas.push(timeId);
  return save;
};

/** Fixa o jogador no time ou no banco. Se a posição já tem todos os titulares fixos, o mais fraco deles sai. */
export const escalar = (
  atual: SaveGridiron,
  id: string,
  escalacao: JogadorGridiron['escalacao'],
): SaveGridiron => {
  const save = structuredClone(atual);
  const t = meuDe(save);
  const j = t?.elenco.find((x) => x.id === id);
  if (t === undefined || j === undefined) return atual;
  j.escalacao = escalacao;
  if (escalacao === 'titular') {
    const fixos = t.elenco
      .filter((x) => x.posicao === j.posicao && x !== j && x.escalacao === 'titular')
      .sort((a, b) => b.forca - a.forca);
    for (const x of fixos.slice(TITULARES[j.posicao] - 1)) x.escalacao = 'auto';
  }
  return save;
};

/** "Melhor escalação": solta todo mundo, e entram os mais fortes disponíveis. */
export const melhorEscalacao = (atual: SaveGridiron): SaveGridiron => {
  const save = structuredClone(atual);
  for (const j of meuDe(save)?.elenco ?? []) j.escalacao = 'auto';
  return save;
};

/** Quantos pontos o livre tem a mais que o titular que ele tiraria do time (negativo: seria reserva). */
export const ganhoNaPosicao = (t: TimeGridiron, j: JogadorGridiron): number => {
  const tit = melhoresDaPosicao(t.elenco, j.posicao, TITULARES[j.posicao]);
  return tit.length < TITULARES[j.posicao]
    ? j.forca
    : j.forca - Math.min(...tit.map((x) => x.forca));
};
