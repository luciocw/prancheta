import { turno, turnoEReturno } from '../../core/calendario';
import type { Rng } from '../../core/rng';
import type { PaisFutebol } from '../../../data/tipos';
import {
  criarCopaComGrupos,
  criarCopaDeTodos,
  criarCopaSegundoEscalao,
  criarFinalUnica,
  semanaCurta,
  SEMANAS_DAS_COPAS,
  type DivisaoDe,
} from '../copas/copas';
import type {
  ClubeFutebol,
  CompeticaoCopa,
  CompeticaoLiga,
  CompromissoDaData,
  DataDoCalendario,
  ModoFutebol,
  Piramide,
} from '../jogo/tipos';
import {
  faixasDaPiramide,
  piramideDoClube,
  piramidesDoModo,
  riquezaDoPais,
  ultimaSemanaDeLiga,
} from './piramide';

type Duracao = 'completa' | 'curta';

export const idDaLiga = (p: Piramide, divisao: number): string =>
  `liga-${p.toLowerCase()}-${divisao}`;

/** Monta a liga de uma divisão com tabela nova (turno e returno, ou turno único na temporada curta). */
export const criarCompeticaoLiga = (
  rng: Rng,
  piramide: Piramide,
  divisao: number,
  clubes: readonly string[],
  duracao: Duracao,
  ultimaDivisao: boolean,
): CompeticaoLiga => {
  const ordem = rng.embaralhar(clubes);
  return {
    id: idDaLiga(piramide, divisao),
    tipo: 'liga',
    piramide,
    divisao,
    clubes: [...clubes],
    rodadas: duracao === 'completa' ? turnoEReturno(ordem) : turno(ordem),
    jogos: [],
    artilharia: {},
    sobem: divisao === 1 ? 0 : 3,
    caem: ultimaDivisao ? 0 : 3,
  };
};

/** Todas as ligas do modo, a partir da divisão atual de cada clube. */
export const criarLigas = (
  rng: Rng,
  modo: ModoFutebol,
  clubes: readonly ClubeFutebol[],
  duracao: Duracao,
): Record<string, CompeticaoLiga> => {
  const ligas: Record<string, CompeticaoLiga> = {};
  for (const p of piramidesDoModo(modo)) {
    const daPiramide = clubes.filter((c) => piramideDoClube(modo, c) === p);
    if (daPiramide.length === 0) continue;
    const ultima = Math.max(...daPiramide.map((c) => c.divisao));
    for (let divisao = 1; divisao <= ultima; divisao++) {
      const ids = daPiramide.filter((c) => c.divisao === divisao).map((c) => c.id);
      if (ids.length < 2) continue;
      const liga = criarCompeticaoLiga(rng, p, divisao, ids, duracao, divisao === ultima);
      ligas[liga.id] = liga;
    }
  }
  return ligas;
};

/** O que a temporada anterior deixou para as copas: campeões e classificação das primeiras divisões. */
export type HerancaDaTemporada = {
  /** Classificação final da primeira divisão de cada país (ou ordem de prestígio na 1ª temporada). */
  primeiraDivisao: ReadonlyMap<PaisFutebol, readonly string[]>;
  campeaoDaCopa: ReadonlyMap<PaisFutebol, string>;
  /** Campeão da Taça das Américas, que defende o título. */
  campeaoDasAmericas: string | null;
  /** Modo Clássico: a pirâmide inteira, do campeão da 1ª divisão ao último da última. */
  classificacaoGeral: readonly string[];
};

const VAGAS_AMERICAS: readonly [PaisFutebol, number][] = [
  ['BR', 5],
  ['AR', 4],
  ['UY', 2],
  ['CL', 2],
  ['CO', 2],
];
const VAGAS_EUROPA: readonly [PaisFutebol, number][] = [
  ['EN', 4],
  ['ES', 4],
  ['IT', 3],
  ['DE', 3],
  ['PT', 2],
];
const VAGAS_AMERICAS2: readonly [PaisFutebol, number][] = [
  ['BR', 4],
  ['AR', 4],
  ['UY', 3],
  ['CL', 3],
  ['CO', 2],
];
const VAGAS_EUROPA2: readonly [PaisFutebol, number][] = [
  ['EN', 3],
  ['ES', 3],
  ['IT', 3],
  ['DE', 3],
  ['PT', 4],
];

/** No Clássico há clubes da 2ª à 4ª divisão nas continentais: com o prêmio cheio, ficariam ricos demais. */
const PREMIO_CONTINENTAL_CLASSICO = 0.25;

export const ID_GRANDE_COPA = 'grande-copa';
export const ID_INTERCONTINENTAL = 'intercontinental';
export const idDaCopaNacional = (pais: PaisFutebol): string => `copa-${pais.toLowerCase()}`;
export const idDaSupercopa = (pais: PaisFutebol): string => `supercopa-${pais.toLowerCase()}`;

const porPrestigio = (clubes: readonly ClubeFutebol[]): string[] =>
  [...clubes].sort((a, b) => b.prestigio - a.prestigio).map((c) => c.id);

const PAISES_DAS_AMERICAS: ReadonlySet<PaisFutebol> = new Set(['BR', 'AR', 'UY', 'CL', 'CO']);

/**
 * Copas continentais do Modo Clássico (opção do Novo jogo): os 16 melhores de cada continente na
 * classificação geral da pirâmide, e os dois campeões na Taça dos Dois Mundos.
 */
const continentaisDoClassico = (
  rng: Rng,
  clubes: readonly ClubeFutebol[],
  divisaoDe: DivisaoDe,
  heranca: HerancaDaTemporada,
): CompeticaoCopa[] => {
  const pais = new Map(clubes.map((c) => [c.id, c.pais]));
  const copa = (tipo: 'americas' | 'campeoes'): CompeticaoCopa =>
    criarCopaComGrupos({
      id: tipo,
      copa: tipo,
      pais: null,
      clubes: heranca.classificacaoGeral
        .filter((id) => {
          const p = pais.get(id);
          return p !== undefined && PAISES_DAS_AMERICAS.has(p) === (tipo === 'americas');
        })
        .slice(0, 16),
      rng: rng.derivar(tipo),
      divisaoDe,
      fator: PREMIO_CONTINENTAL_CLASSICO,
      semanas: SEMANAS_DAS_COPAS.classicoContinental,
    });
  return [
    copa('americas'),
    copa('campeoes'),
    criarFinalUnica({
      id: ID_INTERCONTINENTAL,
      copa: 'intercontinental',
      pais: null,
      clubes: [],
      rng: rng.derivar('intercontinental'),
      divisaoDe,
      fator: PREMIO_CONTINENTAL_CLASSICO,
      semana: SEMANAS_DAS_COPAS.classicoIntercontinental,
      premio: 5_000_000,
    }),
  ];
};

/**
 * Copas da temporada (doc 03, seções 2, 3 e 7). As continentais só existem no Modo Mundo,
 * na temporada completa e com todos os países do continente no jogo.
 */
export const criarCopas = (
  rng: Rng,
  modo: ModoFutebol,
  clubes: readonly ClubeFutebol[],
  duracao: Duracao,
  heranca: HerancaDaTemporada,
): Record<string, CompeticaoCopa> => {
  const copas: Record<string, CompeticaoCopa> = {};
  const divisao = new Map(clubes.map((c) => [c.id, c.divisao]));
  const divisaoDe: DivisaoDe = (id) => divisao.get(id) ?? 1;
  const escala = duracao === 'curta' ? 0.5 : 1;
  const semana = (s: number): number => (duracao === 'curta' ? semanaCurta(s) : s);
  const add = (c: CompeticaoCopa): void => {
    copas[c.id] = c;
  };

  if (modo.tipo === 'classico') {
    const todas = modo.divisoes === 8 ? SEMANAS_DAS_COPAS.grande8 : SEMANAS_DAS_COPAS.grande4;
    add(
      criarCopaDeTodos({
        id: ID_GRANDE_COPA,
        copa: 'grande',
        pais: null,
        clubes: porPrestigio(clubes),
        rng: rng.derivar('grande'),
        divisaoDe,
        fator: escala,
        semanas: todas.map(semana),
      }),
    );
    if (modo.continental && duracao === 'completa')
      for (const c of continentaisDoClassico(rng, clubes, divisaoDe, heranca)) add(c);
    return copas;
  }

  const paises = [...new Set(clubes.map((c) => c.pais))];
  for (const pais of paises) {
    const doPais = clubes.filter((c) => c.pais === pais);
    // Os mais fortes (pela última primeira divisão) entram depois, se houver preliminar.
    const ordem = heranca.primeiraDivisao.get(pais) ?? [];
    const resto = porPrestigio(doPais).filter((id) => !ordem.includes(id));
    const fator = riquezaDoPais(modo, pais) * escala;
    add(
      criarCopaDeTodos({
        id: idDaCopaNacional(pais),
        copa: 'nacional',
        pais,
        clubes: [...ordem.filter((id) => divisao.has(id)), ...resto],
        rng: rng.derivar(`copa:${pais}`),
        divisaoDe,
        fator,
        semanas: SEMANAS_DAS_COPAS.nacional.map(semana),
      }),
    );
    const campeaoDaLiga = ordem[0];
    const campeaoDaCopa = heranca.campeaoDaCopa.get(pais);
    if (
      campeaoDaLiga !== undefined &&
      campeaoDaCopa !== undefined &&
      campeaoDaLiga !== campeaoDaCopa &&
      divisao.has(campeaoDaCopa)
    ) {
      add(
        criarFinalUnica({
          id: idDaSupercopa(pais),
          copa: 'supercopa',
          pais,
          clubes: [campeaoDaLiga, campeaoDaCopa],
          rng: rng.derivar(`supercopa:${pais}`),
          divisaoDe,
          fator,
          semana: SEMANAS_DAS_COPAS.supercopa,
          premio: 1_000_000,
        }),
      );
    }
  }

  if (duracao !== 'completa') return copas;
  const naPrimeira = (pais: PaisFutebol): string[] => {
    const ordem = (heranca.primeiraDivisao.get(pais) ?? []).filter((id) => divisao.get(id) === 1);
    const resto = porPrestigio(clubes.filter((c) => c.pais === pais && c.divisao === 1)).filter(
      (id) => !ordem.includes(id),
    );
    return [...ordem, ...resto];
  };
  const completo = (vagas: readonly [PaisFutebol, number][]): boolean =>
    vagas.every(([p, v]) => naPrimeira(p).length >= v * 2);
  const encher = (
    vagas: readonly [PaisFutebol, number][],
    inicio: readonly string[],
    fora: ReadonlySet<string>,
  ): string[] => {
    const ids = [...inicio];
    for (const [p, v] of vagas) {
      let falta = v - ids.filter((id) => clubes.find((c) => c.id === id)?.pais === p).length;
      for (const id of naPrimeira(p)) {
        if (falta <= 0) break;
        if (ids.includes(id) || fora.has(id)) continue;
        ids.push(id);
        falta -= 1;
      }
    }
    const resto = porPrestigio(
      clubes.filter((c) => c.divisao === 1 && vagas.some(([p]) => p === c.pais)),
    ).filter((id) => !ids.includes(id) && !fora.has(id));
    return [...ids, ...resto].slice(0, 16);
  };
  const ordemDeForca = (ids: readonly string[]): string[] =>
    porPrestigio(clubes.filter((c) => ids.includes(c.id)));

  const temAmericas = completo(VAGAS_AMERICAS2) && completo(VAGAS_AMERICAS);
  const temEuropa = completo(VAGAS_EUROPA2) && completo(VAGAS_EUROPA);
  if (temAmericas) {
    const inicio: string[] = [];
    const copaBR = heranca.campeaoDaCopa.get('BR');
    if (copaBR !== undefined && divisao.has(copaBR)) inicio.push(copaBR);
    const defensor = heranca.campeaoDasAmericas;
    const principal = encher(VAGAS_AMERICAS, inicio, new Set());
    if (defensor !== null && divisao.has(defensor) && !principal.includes(defensor)) {
      principal.splice(15, 1, defensor);
    }
    add(
      criarCopaComGrupos({
        id: 'americas',
        copa: 'americas',
        pais: null,
        clubes: ordemDeForca(principal),
        rng: rng.derivar('americas'),
        divisaoDe,
        fator: 1,
      }),
    );
    add(
      criarCopaSegundoEscalao({
        id: 'sulamericana',
        copa: 'sulamericana',
        pais: null,
        clubes: ordemDeForca(encher(VAGAS_AMERICAS2, [], new Set(principal))),
        rng: rng.derivar('sulamericana'),
        divisaoDe,
        fator: 1,
      }),
    );
  }
  if (temEuropa) {
    const principal = encher(VAGAS_EUROPA, [], new Set());
    add(
      criarCopaComGrupos({
        id: 'campeoes',
        copa: 'campeoes',
        pais: null,
        clubes: ordemDeForca(principal),
        rng: rng.derivar('campeoes'),
        divisaoDe,
        fator: 1,
      }),
    );
    add(
      criarCopaSegundoEscalao({
        id: 'europa',
        copa: 'europa',
        pais: null,
        clubes: ordemDeForca(encher(VAGAS_EUROPA2, [], new Set(principal))),
        rng: rng.derivar('europa'),
        divisaoDe,
        fator: 1,
      }),
    );
  }
  if (temAmericas && temEuropa) {
    add(
      criarFinalUnica({
        id: ID_INTERCONTINENTAL,
        copa: 'intercontinental',
        pais: null,
        clubes: [],
        rng: rng.derivar('intercontinental'),
        divisaoDe,
        fator: 1,
        semana: SEMANAS_DAS_COPAS.intercontinental,
        premio: 5_000_000,
      }),
    );
  }
  return copas;
};

/** Herança da primeira temporada: a ordem de prestígio faz as vezes da tabela anterior. */
export const herancaInicial = (clubes: readonly ClubeFutebol[]): HerancaDaTemporada => {
  const primeiraDivisao = new Map<PaisFutebol, string[]>();
  for (const c of [...clubes].sort((a, b) => b.prestigio - a.prestigio)) {
    if (c.divisao !== 1) continue;
    primeiraDivisao.set(c.pais, [...(primeiraDivisao.get(c.pais) ?? []), c.id]);
  }
  return {
    primeiraDivisao,
    campeaoDaCopa: new Map(),
    campeaoDasAmericas: null,
    classificacaoGeral: [...clubes]
      .sort((a, b) => a.divisao - b.divisao || b.prestigio - a.prestigio)
      .map((c) => c.id),
  };
};

/**
 * Calendário da temporada: as ligas terminam todas juntas; as copas ocupam as datas de meio de
 * semana (doc 03, seção 4). Dentro da semana, o fim de semana vem antes do meio de semana.
 */
export const montarCalendario = (
  modo: ModoFutebol,
  duracao: Duracao,
  ligas: readonly CompeticaoLiga[],
  copas: readonly CompeticaoCopa[],
): DataDoCalendario[] => {
  const datas = new Map<string, DataDoCalendario>();
  const marcar = (semana: number, meio: boolean, c: CompromissoDaData): void => {
    const chave = `${String(semana)}:${meio ? 1 : 0}`;
    const data = datas.get(chave) ?? { semana, meio, compromissos: [] };
    data.compromissos.push(c);
    datas.set(chave, data);
  };
  const ultima = ultimaSemanaDeLiga(modo, duracao);
  for (const liga of ligas) {
    const inicio = ultima - liga.rodadas.length + 1;
    liga.rodadas.forEach((_, r) => {
      marcar(inicio + r, false, { competicaoId: liga.id, rodada: r });
    });
  }
  for (const copa of copas) {
    copa.etapas.forEach((e, i) => {
      marcar(e.semana, e.meio, { competicaoId: copa.id, rodada: i });
    });
  }
  return [...datas.values()].sort((a, b) => a.semana - b.semana || Number(a.meio) - Number(b.meio));
};

/** Quantas divisões há em cada pirâmide do modo. */
export const divisoesDaPiramide = (modo: ModoFutebol, p: Piramide): number =>
  modo.tipo === 'classico' ? modo.divisoes : faixasDaPiramide(p).length;
