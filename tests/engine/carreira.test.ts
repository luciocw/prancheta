import { describe, expect, it } from 'vitest';
import {
  aceitarConvite,
  bonusDoTecnico,
  ordemDaData,
  reputacaoPedida,
} from '../../src/engine/futebol/carreira/carreira';
import { clubeDoTecnico } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { ClubeFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

const inicial = novoJogo({
  semente: 31,
  tecnicos: [{ nome: 'Ana', inicio: { tipo: 'sorteio' } }],
  pais: 'BR',
  duracao: 'completa',
});
const meu = (s: SaveFutebol): ClubeFutebol => {
  const c = clubeDoTecnico(s, ID_HUMANO);
  if (c === undefined) throw new Error('sem clube');
  return c;
};
const comClube = (s: SaveFutebol, c: ClubeFutebol): SaveFutebol => ({
  ...s,
  clubes: { ...s.clubes, [c.id]: c },
});
const avancar = (s: SaveFutebol, n: number): SaveFutebol => {
  let x = s;
  for (let k = 0; k < n; k++) x = simularDataInteira(x);
  return x;
};

describe('reputação e rendimento', () => {
  it('o bônus do técnico vai de −12% a +12%', () => {
    const c = meu(inicial);
    const humano = inicial.tecnicos[ID_HUMANO];
    if (humano === undefined) throw new Error('sem humano');
    const com = (rep: number): number =>
      bonusDoTecnico(
        {
          ...inicial,
          tecnicos: {
            ...inicial.tecnicos,
            [ID_HUMANO]: { ...humano, reputacao: rep },
          },
        },
        c,
      );
    const pedida = reputacaoPedida(c.prestigio);
    expect(com(pedida)).toBeCloseTo(1);
    expect(com(pedida + 15)).toBeCloseTo(1.06);
    expect(com(99)).toBeCloseTo(1.12);
    expect(com(0)).toBeGreaterThanOrEqual(0.88);
  });
});

describe('demissão e convites', () => {
  it('confiança em baixa por 3 rodadas depois da 8ª: demitido, recebe convites e aceita um', () => {
    const meio = avancar(inicial, 10);
    const c = meu(meio);
    const emCrise = comClube(meio, { ...c, diretoria: { confianca: 0, baixa: 5, jogos: 10 } });
    const depois = simularDataInteira(emCrise);
    expect(depois.tecnicos[ID_HUMANO]?.clubeId).toBeNull();
    expect(depois.tecnicos[ID_HUMANO]?.demissoes).toBe(1);
    expect(depois.carreira.at(-1)).toMatchObject({ tipo: 'demitidoPorResultado', clubeId: c.id });
    const antigo = depois.clubes[c.id];
    expect(depois.tecnicos[antigo?.tecnicoId ?? '']?.controle.tipo).toBe('ia');
    expect(depois.convites.length).toBeGreaterThan(0);

    // Sem clube, a rodada corre e os convites se renovam.
    const esperou = simularDataInteira(depois);
    expect(esperou.convites.length).toBeGreaterThan(0);

    const convite = esperou.convites[0];
    if (convite === undefined) throw new Error('sem convite');
    const novo = aceitarConvite(esperou, ID_HUMANO, convite.clubeId);
    expect(novo.tecnicos[ID_HUMANO]?.clubeId).toBe(convite.clubeId);
    expect(meu(novo).escalacao).not.toBeNull();
    expect(meu(novo).diretoria.confianca).toBe(50);
    expect(novo.convites.filter((x) => x.tecnicoId === ID_HUMANO)).toHaveLength(0);
    expect(novo.carreira.at(-1)?.tipo).toBe('contratado');
    // O técnico da IA que saiu fica sem clube; o jogo segue.
    const deposto = esperou.clubes[convite.clubeId]?.tecnicoId ?? '';
    expect(novo.tecnicos[deposto]?.clubeId).toBeNull();
    expect(simularDataInteira(novo).dataAtual).toBe(novo.dataAtual + 1);
  });

  it('12 semanas com o caixa no vermelho demitem', () => {
    const c = meu(inicial);
    const quebrado = comClube(inicial, {
      ...c,
      financas: { ...c.financas, saldo: -50_000_000, semanasNoVermelho: 11 },
    });
    // A primeira data fecha as semanas de pré-temporada também: basta uma.
    let s = quebrado;
    for (let k = 0; k < 3 && s.tecnicos[ID_HUMANO]?.clubeId !== null; k++)
      s = simularDataInteira(s);
    expect(s.tecnicos[ID_HUMANO]?.clubeId).toBeNull();
    expect(s.carreira.at(-1)?.tipo).toBe('demitidoPorCaixa');
  });
});

describe('virada da temporada', () => {
  it('histórico com desfecho e reputação, e cada clube com um técnico só', () => {
    let s = inicial;
    while (s.situacao === 'emAndamento') s = simularDataInteira(s);
    const nova = iniciarNovaTemporada(s);
    const h = nova.historico.find((x) => x.tecnicoId === ID_HUMANO);
    expect(h?.desfecho).toMatch(/campeao|acesso|meio|rebaixado/);
    expect(h?.reputacao).toBe(Math.round(h?.reputacao ?? -1));
    const ocupados = Object.values(nova.clubes).map((c) => c.tecnicoId);
    expect(new Set(ocupados).size).toBe(ocupados.length);
    for (const c of Object.values(nova.clubes)) {
      expect(nova.tecnicos[c.tecnicoId]?.clubeId).toBe(c.id);
      expect(c.diretoria.confianca).toBe(50);
    }
  });
});

describe('vários técnicos no mesmo aparelho', () => {
  const dois = novoJogo({
    semente: 8,
    tecnicos: [
      { nome: 'Ana', inicio: { tipo: 'sorteio' } },
      { nome: 'Bia', inicio: { tipo: 'sorteio' } },
    ],
    pais: 'BR',
    duracao: 'curta',
  });

  it('cada um num clube, e a ordem gira a cada rodada', () => {
    const a = dois.tecnicos['humano-1']?.clubeId;
    const b = dois.tecnicos['humano-2']?.clubeId;
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(a).not.toBe(b);
    expect(ordemDaData(dois)).toEqual(['humano-1', 'humano-2']);
    expect(ordemDaData(simularDataInteira(dois))).toEqual(['humano-2', 'humano-1']);
  });
});

describe('save: migração da versão 2 para a 3', () => {
  it('um save v2 ganha diretoria, demissões e a vez do técnico', () => {
    const sem = (o: object, chaves: string[]): Record<string, unknown> =>
      Object.fromEntries(Object.entries(o).filter(([k]) => !chaves.includes(k)));
    const v2 = {
      ...sem(inicial, ['convites', 'vez', 'carreira']),
      versao: 2,
      tecnicos: Object.fromEntries(
        Object.entries(inicial.tecnicos).map(([id, t]) => [id, sem(t, ['demissoes'])]),
      ),
      clubes: Object.fromEntries(
        Object.entries(inicial.clubes).map(([id, c]) => [id, sem(c, ['diretoria'])]),
      ),
      historico: [
        {
          temporada: 1,
          clubeId: meu(inicial).id,
          tecnicoId: ID_HUMANO,
          divisao: 4,
          posicao: 1,
          pontos: 60,
          campeaoDaDivisao: meu(inicial).id,
        },
      ],
    };
    const lido = lerSave(JSON.parse(JSON.stringify(v2)));
    expect(lido.ok).toBe(true);
    if (!lido.ok) return;
    expect(lido.valor.versao).toBe(3);
    expect(lido.valor.vez).toBe(ID_HUMANO);
    expect(meu(lido.valor).diretoria.confianca).toBe(50);
    expect(lido.valor.historico[0]?.desfecho).toBe('acesso');
    expect(simularDataInteira(lido.valor).dataAtual).toBe(1);
  });
});
