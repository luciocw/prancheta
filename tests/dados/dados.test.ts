import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lerCsv } from '../../scripts/dados/csv';
import { montarClassico, montarFutebol, montarGridiron } from '../../scripts/dados/montar';
import { candidatasSigla, gerarSiglas } from '../../scripts/dados/sigla';
import { escudoDoNome } from '../../src/data/escudo';

const ler = (arquivo: string): string =>
  readFileSync(join(import.meta.dirname, '../../data', arquivo), 'utf8');

describe('lerCsv', () => {
  it('recusa cabeçalho diferente', () => {
    expect(() => lerCsv('x.csv', 'a;b\n1;2', ['a', 'c'])).toThrow(/cabeçalho/);
  });
  it('recusa linha com número errado de colunas', () => {
    expect(() => lerCsv('x.csv', 'a;b\n1;2;3', ['a', 'b'])).toThrow(/x.csv:2/);
  });
  it('ignora linhas em branco', () => {
    expect(lerCsv('x.csv', 'a;b\n1;2\n\n', ['a', 'b'])).toHaveLength(1);
  });
});

describe('siglas', () => {
  it('usa as primeiras consoantes', () => {
    expect(candidatasSigla('Corcovado FC')[0]).toBe('CRC');
  });
  it('não repete dentro do conjunto', () => {
    const siglas = gerarSiglas(['Corcovado FC', 'Corcovado EC', 'Corcovado SC']);
    expect(new Set(siglas.values()).size).toBe(3);
  });
});

describe('dados reais de /data', () => {
  const futebol = montarFutebol(ler('futebol-times.csv'));
  const gridiron = montarGridiron(ler('futebol-americano-times.csv'));

  it('tem 292 times de futebol com siglas e ids únicos', () => {
    expect(futebol).toHaveLength(292);
    expect(new Set(futebol.map((t) => t.sigla)).size).toBe(292);
    expect(new Set(futebol.map((t) => t.id)).size).toBe(292);
  });

  it('tem 152 times de gridiron', () => {
    expect(gridiron).toHaveLength(152);
    expect(gridiron.filter((t) => t.liga === 'US1')).toHaveLength(32);
  });

  it('monta as 8 divisões do Modo Clássico', () => {
    expect(montarClassico(ler('futebol-classico.csv'), futebol)).toHaveLength(160);
  });

  it('recusa cor fora da paleta', () => {
    const csv = ler('futebol-times.csv').replace('vermelho;preto', 'vermelho;fucsia');
    expect(() => montarFutebol(csv)).toThrow(/fora da paleta/);
  });

  it('recusa divisão com contagem errada', () => {
    const linhas = ler('futebol-times.csv').split('\n');
    const semUm = [linhas[0], ...linhas.slice(2)].join('\n');
    expect(() => montarFutebol(semUm)).toThrow(/esperava 16/);
  });

  it('o escudo é sempre o mesmo para o mesmo nome', () => {
    expect(escudoDoNome('Corcovado FC')).toEqual(escudoDoNome('Corcovado FC'));
  });
});
