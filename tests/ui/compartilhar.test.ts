import { describe, expect, it } from 'vitest';
import { PACOTE_VAZIO, pacoteVazio, type PacoteDeEdicoes } from '../../src/data/edicoes';
import { TIMES_GRIDIRON } from '../../src/data/gerado/gridiron-times';
import { TIMES_FUTEBOL } from '../../src/data/gerado/futebol-times';
import { validarPacote } from '../../src/state/persistencia';
import {
  codificarPacote,
  decodificarPacote,
  esporteDoCodigo,
  extrairCodigo,
} from '../../src/ui/jogo/compartilhar';

const todos: PacoteDeEdicoes = {
  ...PACOTE_VAZIO,
  times: Object.fromEntries(
    TIMES_FUTEBOL.map((t, i) => [
      t.id,
      {
        nome: `Time Número ${String(i)}`,
        sigla: 'TNÚ',
        cidade: 'São Tomé',
        cores: ['azul', 'branco'],
        formato: 'classico',
        padrao: 'liso',
      },
    ]),
  ),
};

describe('código de compartilhamento das edições', () => {
  it('ida e volta com todos os times, acentos inclusive, e cabe num link', async () => {
    const codigo = await codificarPacote(todos);
    expect(codigo.startsWith('P1.')).toBe(true);
    expect(codigo).toMatch(/^P1\.[A-Za-z0-9_-]+$/u);
    expect(codigo.length).toBeLessThan(16_000);
    const lido = validarPacote(await decodificarPacote(codigo));
    expect(lido.ok && lido.pacote).toEqual(todos);
  });

  it('acha o código dentro do link colado', async () => {
    const codigo = await codificarPacote(todos);
    expect(extrairCodigo(`https://exemplo/prancheta/#/editor?times=${codigo}`)).toBe(codigo);
    expect(extrairCodigo('nada aqui')).toBeNull();
  });

  it('o código do gridiron começa com G1 e volta como pacote do gridiron', async () => {
    const id = TIMES_GRIDIRON[0]?.id ?? '';
    const pacote: PacoteDeEdicoes = {
      ...pacoteVazio('gridiron'),
      times: {
        [id]: {
          nome: 'Capivaras do Norte',
          sigla: 'CAP',
          cidade: 'Manaus',
          cores: ['verde', 'ouro'],
          formato: 'redondo',
          padrao: 'liso',
        },
      },
    };
    const codigo = await codificarPacote(pacote);
    expect(codigo.startsWith('G1.')).toBe(true);
    expect(esporteDoCodigo(codigo)).toBe('gridiron');
    expect(extrairCodigo(`x#/editor?times=${codigo}`)).toBe(codigo);
    const lido = validarPacote(await decodificarPacote(codigo));
    expect(lido.ok && lido.pacote).toEqual(pacote);
  });

  it('código danificado não entra', async () => {
    expect(await decodificarPacote('P1.lixo!!')).toBeNull();
    expect(await decodificarPacote('X9.abc')).toBeNull();
    const codigo = await codificarPacote(todos);
    expect(await decodificarPacote(codigo.slice(0, 40))).toBeNull();
  });
});
