/**
 * Lê os CSV e as listas de nomes de /data, valida e gera os arquivos tipados de src/data/gerado.
 * Uso: npm run dados
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { montarClassico, montarFutebol, montarGridiron } from './dados/montar';
import { montarNomes } from './dados/nomes';

const RAIZ = join(import.meta.dirname, '..');
const DADOS = join(RAIZ, 'data');
const SAIDA = join(RAIZ, 'src', 'data', 'gerado');

const ler = (arquivo: string): string => readFileSync(join(DADOS, arquivo), 'utf8');

const AVISO = '// Gerado por `npm run dados` a partir de /data. Não editar à mão.\n';

const escrever = (arquivo: string, importacao: string, corpo: string): void => {
  writeFileSync(join(SAIDA, arquivo), `${AVISO}${importacao}\n${corpo}\n`);
};

const json = (lista: readonly unknown[]): string =>
  `[\n${lista.map((item) => `  ${JSON.stringify(item)},`).join('\n')}\n]`;

const principal = (): void => {
  const futebol = montarFutebol(ler('futebol-times.csv'));
  const gridiron = montarGridiron(ler('futebol-americano-times.csv'));
  const classico = montarClassico(ler('futebol-classico.csv'), futebol);
  const nomes = montarNomes((arquivo) => ler(join('nomes', arquivo)));

  mkdirSync(SAIDA, { recursive: true });
  escrever(
    'futebol-times.ts',
    "import type { TimeFutebolDados } from '../tipos';",
    `export const TIMES_FUTEBOL: readonly TimeFutebolDados[] = ${json(futebol)};`,
  );
  escrever(
    'gridiron-times.ts',
    "import type { TimeGridironDados } from '../tipos';",
    `export const TIMES_GRIDIRON: readonly TimeGridironDados[] = ${json(gridiron)};`,
  );
  escrever(
    'classico.ts',
    "import type { ClubeClassicoDados } from '../tipos';",
    `export const CLUBES_CLASSICO: readonly ClubeClassicoDados[] = ${json(classico)};`,
  );
  escrever(
    'nomes.ts',
    "import type { ListaNomes, Nacionalidade } from '../tipos';",
    [
      `export const NOMES: Readonly<Record<Nacionalidade, ListaNomes>> = ${JSON.stringify(nomes.listas)};`,
      `export const APELIDOS_BR: readonly string[] = ${JSON.stringify(nomes.apelidos)};`,
      `export const BLOQUEADOS: readonly string[] = ${JSON.stringify(nomes.bloqueados)};`,
    ].join('\n'),
  );
  console.log(
    `Dados gerados: ${futebol.length} times de futebol, ${gridiron.length} do gridiron, ` +
      `${classico.length} do Modo Clássico, ${Object.keys(nomes.listas).length} listas de nomes.`,
  );
};

principal();
