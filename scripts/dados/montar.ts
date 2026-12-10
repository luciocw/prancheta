import { ehCorUniforme, type CorUniforme } from '../../src/data/paleta';
import { escudoDoNome } from '../../src/data/escudo';
import {
  LIGAS_GRIDIRON,
  PAISES_FUTEBOL,
  type ClubeClassicoDados,
  type LigaGridiron,
  type PaisFutebol,
  type TimeFutebolDados,
  type TimeGridironDados,
} from '../../src/data/tipos';
import { ErroDados, campo, inteiro, lerCsv, type LinhaCsv } from './csv';
import { gerarSiglas, idDoNome } from './sigla';

const ehPais = (v: string): v is PaisFutebol => PAISES_FUTEBOL.some((p) => p === v);
const ehLiga = (v: string): v is LigaGridiron => LIGAS_GRIDIRON.some((l) => l === v);

const cores = (arquivo: string, linha: LinhaCsv): readonly [CorUniforme, CorUniforme] => {
  const c1 = campo(arquivo, linha, 'cor1');
  const c2 = campo(arquivo, linha, 'cor2');
  if (!ehCorUniforme(c1)) throw new ErroDados(arquivo, `cor fora da paleta: "${c1}"`, linha.numero);
  if (!ehCorUniforme(c2)) throw new ErroDados(arquivo, `cor fora da paleta: "${c2}"`, linha.numero);
  if (c1 === c2) throw new ErroDados(arquivo, `as duas cores são iguais: "${c1}"`, linha.numero);
  return [c1, c2];
};

const nomesUnicos = (arquivo: string, linhas: readonly LinhaCsv[]): void => {
  const vistos = new Map<string, number>();
  for (const l of linhas) {
    const nome = campo(arquivo, l, 'nome');
    const anterior = vistos.get(nome.toLowerCase());
    if (anterior !== undefined) {
      throw new ErroDados(
        arquivo,
        `nome repetido "${nome}" (também na linha ${anterior})`,
        l.numero,
      );
    }
    vistos.set(nome.toLowerCase(), l.numero);
  }
};

/** Times por divisão em cada país (doc 03, seção 1; doc 09, seção 3). */
export const DIVISOES_FUTEBOL: Record<PaisFutebol, readonly number[]> = {
  BR: [16, 16, 16, 16],
  EN: [16, 16],
  ES: [16, 16],
  IT: [16, 16],
  DE: [16, 16],
  PT: [16, 16],
  AR: [16, 16],
  UY: [12],
  CL: [12],
  CO: [12],
};

/** Times por divisão em cada liga do gridiron (doc 04, seção 2; doc 09, seção 3). */
export const DIVISOES_GRIDIRON: Record<LigaGridiron, readonly number[]> = {
  US1: [32],
  US2: [8],
  MX: [10],
  DE: [14, 16],
  AT: [8, 8],
  BR: [16, 16, 24],
};

/** Grupos esperados por liga e divisão, com o número de times de cada um. */
export const GRUPOS_GRIDIRON: Partial<Record<string, Record<string, number>>> = {
  'US1-1': {
    'Americana Leste': 4,
    'Americana Norte': 4,
    'Americana Sul': 4,
    'Americana Oeste': 4,
    'Nacional Leste': 4,
    'Nacional Norte': 4,
    'Nacional Sul': 4,
    'Nacional Oeste': 4,
  },
  'DE-1': { Norte: 7, Sul: 7 },
  'DE-2': { Norte: 8, Sul: 8 },
  'BR-1': { Norte: 8, Sul: 8 },
  'BR-2': { Norte: 8, Sul: 8 },
  'BR-3': { Sul: 6, Sudeste: 6, Nordeste: 6, 'Centro-Norte': 6 },
};

const conferirContagem = (
  arquivo: string,
  chave: string,
  esperado: readonly number[],
  contagem: Map<string, number>,
): void => {
  esperado.forEach((n, i) => {
    const achado = contagem.get(`${chave}-${i + 1}`) ?? 0;
    if (achado !== n) {
      throw new ErroDados(
        arquivo,
        `${chave} divisão ${i + 1}: esperava ${n} times e achou ${achado}`,
      );
    }
  });
};

export const montarFutebol = (conteudo: string): TimeFutebolDados[] => {
  const arquivo = 'futebol-times.csv';
  const linhas = lerCsv(arquivo, conteudo, [
    'pais',
    'divisao',
    'nome',
    'cidade',
    'regiao',
    'cor1',
    'cor2',
  ]);
  nomesUnicos(arquivo, linhas);
  const siglas = gerarSiglas(linhas.map((l) => campo(arquivo, l, 'nome')));
  const contagem = new Map<string, number>();
  const times = linhas.map((l): TimeFutebolDados => {
    const pais = campo(arquivo, l, 'pais');
    if (!ehPais(pais)) throw new ErroDados(arquivo, `país desconhecido "${pais}"`, l.numero);
    const divisao = inteiro(arquivo, l, 'divisao');
    if (divisao > DIVISOES_FUTEBOL[pais].length) {
      throw new ErroDados(arquivo, `${pais} não tem divisão ${divisao}`, l.numero);
    }
    const chave = `${pais}-${divisao}`;
    const ordem = (contagem.get(chave) ?? 0) + 1;
    contagem.set(chave, ordem);
    const nome = campo(arquivo, l, 'nome');
    return {
      id: idDoNome(pais.toLowerCase(), nome),
      pais,
      divisao,
      ordem,
      nome,
      sigla: siglas.get(nome) ?? 'XXX',
      cidade: campo(arquivo, l, 'cidade'),
      regiao: campo(arquivo, l, 'regiao'),
      cores: cores(arquivo, l),
      escudo: escudoDoNome(nome),
    };
  });
  for (const pais of PAISES_FUTEBOL)
    conferirContagem(arquivo, pais, DIVISOES_FUTEBOL[pais], contagem);
  return times;
};

export const montarGridiron = (conteudo: string): TimeGridironDados[] => {
  const arquivo = 'futebol-americano-times.csv';
  const linhas = lerCsv(arquivo, conteudo, [
    'liga',
    'divisao',
    'grupo',
    'nome',
    'cidade',
    'cor1',
    'cor2',
  ]);
  nomesUnicos(arquivo, linhas);
  const siglas = gerarSiglas(linhas.map((l) => campo(arquivo, l, 'nome')));
  const contagem = new Map<string, number>();
  const porGrupo = new Map<string, number>();
  const times = linhas.map((l): TimeGridironDados => {
    const liga = campo(arquivo, l, 'liga');
    if (!ehLiga(liga)) throw new ErroDados(arquivo, `liga desconhecida "${liga}"`, l.numero);
    const divisao = inteiro(arquivo, l, 'divisao');
    if (divisao > DIVISOES_GRIDIRON[liga].length) {
      throw new ErroDados(arquivo, `${liga} não tem divisão ${divisao}`, l.numero);
    }
    const chave = `${liga}-${divisao}`;
    contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
    const grupoTexto = l.campos.grupo ?? '';
    const grupos = GRUPOS_GRIDIRON[chave];
    if (grupos === undefined && grupoTexto !== '') {
      throw new ErroDados(
        arquivo,
        `${chave} não tem grupos, mas a linha traz "${grupoTexto}"`,
        l.numero,
      );
    }
    if (grupos !== undefined && grupos[grupoTexto] === undefined) {
      throw new ErroDados(arquivo, `grupo "${grupoTexto}" não existe em ${chave}`, l.numero);
    }
    const chaveGrupo = `${chave}-${grupoTexto}`;
    const ordem = (porGrupo.get(chaveGrupo) ?? 0) + 1;
    porGrupo.set(chaveGrupo, ordem);
    const nome = campo(arquivo, l, 'nome');
    return {
      id: idDoNome(`gr-${liga.toLowerCase()}`, nome),
      liga,
      divisao,
      grupo: grupoTexto === '' ? null : grupoTexto,
      ordem,
      nome,
      sigla: siglas.get(nome) ?? 'XXX',
      cidade: campo(arquivo, l, 'cidade'),
      cores: cores(arquivo, l),
      escudo: escudoDoNome(nome),
    };
  });
  for (const liga of LIGAS_GRIDIRON)
    conferirContagem(arquivo, liga, DIVISOES_GRIDIRON[liga], contagem);
  for (const [chave, grupos] of Object.entries(GRUPOS_GRIDIRON)) {
    for (const [grupo, n] of Object.entries(grupos ?? {})) {
      const achado = porGrupo.get(`${chave}-${grupo}`) ?? 0;
      if (achado !== n) {
        throw new ErroDados(
          arquivo,
          `${chave} grupo ${grupo}: esperava ${n} times e achou ${achado}`,
        );
      }
    }
  }
  return times;
};

export const montarClassico = (
  conteudo: string,
  futebol: readonly TimeFutebolDados[],
): ClubeClassicoDados[] => {
  const arquivo = 'futebol-classico.csv';
  const linhas = lerCsv(arquivo, conteudo, [
    'divisao',
    'ordem',
    'nome',
    'cidade',
    'pais',
    'cor1',
    'cor2',
  ]);
  nomesUnicos(arquivo, linhas);
  const porNome = new Map(futebol.map((t) => [`${t.pais}|${t.nome}`, t]));
  const contagem = new Map<number, number>();
  const clubes = linhas.map((l): ClubeClassicoDados => {
    const divisao = inteiro(arquivo, l, 'divisao');
    const ordem = inteiro(arquivo, l, 'ordem');
    const esperada = (contagem.get(divisao) ?? 0) + 1;
    if (ordem !== esperada) {
      throw new ErroDados(
        arquivo,
        `ordem ${ordem} fora de sequência (esperava ${esperada})`,
        l.numero,
      );
    }
    contagem.set(divisao, esperada);
    const nome = campo(arquivo, l, 'nome');
    const pais = campo(arquivo, l, 'pais');
    const time = porNome.get(`${pais}|${nome}`);
    if (time === undefined) {
      throw new ErroDados(arquivo, `"${nome}" (${pais}) não existe em futebol-times.csv`, l.numero);
    }
    const [c1, c2] = cores(arquivo, l);
    if (
      time.cidade !== campo(arquivo, l, 'cidade') ||
      time.cores[0] !== c1 ||
      time.cores[1] !== c2
    ) {
      throw new ErroDados(
        arquivo,
        `"${nome}" difere de futebol-times.csv (cidade ou cores)`,
        l.numero,
      );
    }
    return { divisao, ordem, timeId: time.id };
  });
  for (let d = 1; d <= 8; d++) {
    if ((contagem.get(d) ?? 0) !== 20) {
      throw new ErroDados(
        arquivo,
        `divisão ${d}: esperava 20 clubes e achou ${contagem.get(d) ?? 0}`,
      );
    }
  }
  return clubes;
};
