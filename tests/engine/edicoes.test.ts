import { describe, expect, it } from 'vitest';
import {
  edicaoDe,
  errosDaEdicao,
  lerPacote,
  PACOTE_VAZIO,
  type PacoteDeEdicoes,
} from '../../src/data/edicoes';
import { TIMES_FUTEBOL } from '../../src/data/gerado/futebol-times';
import { novoJogo } from '../../src/engine/futebol/jogo/novo';
import { ATALHOS_PADRAO } from '../../src/state/atalhos';
import { lerPreferencias } from '../../src/state/preferencias';

const ids = { futebol: new Set(TIMES_FUTEBOL.map((t) => t.id)), gridiron: new Set<string>() };
const primeiro = TIMES_FUTEBOL[0];
const segundo = TIMES_FUTEBOL[1];

describe('editor de times', () => {
  if (primeiro === undefined || segundo === undefined) throw new Error('sem times');
  const pacote: PacoteDeEdicoes = {
    ...PACOTE_VAZIO,
    times: {
      [primeiro.id]: {
        nome: 'Unidos da Prancheta',
        sigla: 'UDP',
        cidade: 'Vila Tática',
        cores: ['roxo', 'ouro'],
        formato: 'losango',
        padrao: 'quartos',
      },
    },
  };

  it('as edições entram no novo jogo', () => {
    const s = novoJogo({
      semente: 1,
      tecnicos: [{ nome: 'A', inicio: { tipo: 'sorteio' } }],
      modo: { tipo: 'mundo', pais: 'BR' },
      duracao: 'curta',
      edicoes: pacote,
    });
    const c = s.clubes[primeiro.id];
    expect(c?.nome).toBe('Unidos da Prancheta');
    expect(c?.cores).toEqual(['roxo', 'ouro']);
    expect(c?.escudo).toEqual({ formato: 'losango', padrao: 'quartos' });
    expect(s.clubes[segundo.id]?.nome).toBe(segundo.nome);
  });

  it('o pacote exportado volta igual na importação', () => {
    const lido = lerPacote(JSON.parse(JSON.stringify(pacote)), ids);
    expect(lido).toEqual({ ok: true, pacote });
  });

  it('recusa pacote com cor fora da paleta ou formato estranho', () => {
    const ruim = {
      ...pacote,
      times: { [primeiro.id]: { ...pacote.times[primeiro.id], cores: ['roxo', 'dourado'] } },
    };
    expect(lerPacote(ruim, ids).ok).toBe(false);
    expect(lerPacote({ formato: 'outro' }, ids).ok).toBe(false);
    expect(lerPacote(null, ids).ok).toBe(false);
  });

  it('ignora times que não existem', () => {
    const lido = lerPacote(
      { ...pacote, times: { ...pacote.times, inventado: pacote.times[primeiro.id] } },
      ids,
    );
    expect(lido.ok && Object.keys(lido.pacote.times)).toEqual([primeiro.id]);
  });

  it('não deixa repetir o nome de outro time nem sigla inválida', () => {
    const e = { ...edicaoDe(primeiro), nome: segundo.nome, sigla: 'X' };
    expect(errosDaEdicao(primeiro.id, e, TIMES_FUTEBOL, PACOTE_VAZIO)).toEqual([
      'nomeRepetido',
      'sigla',
    ]);
    expect(errosDaEdicao(primeiro.id, edicaoDe(primeiro), TIMES_FUTEBOL, PACOTE_VAZIO)).toEqual([]);
  });
});

describe('preferências', () => {
  it('valores estranhos voltam ao padrão', () => {
    expect(lerPreferencias({ tema: 'roxo', som: 'sim', velocidade: 3 })).toEqual({
      tema: 'auto',
      som: false,
      velocidade: 4,
      menosMovimento: false,
      atalhos: ATALHOS_PADRAO,
    });
    expect(
      lerPreferencias({ tema: 'escuro', som: true, velocidade: 4, menosMovimento: true }),
    ).toEqual({
      tema: 'escuro',
      som: true,
      velocidade: 4,
      menosMovimento: true,
      atalhos: ATALHOS_PADRAO,
    });
  });
});
