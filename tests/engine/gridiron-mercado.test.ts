import { describe, expect, it } from 'vitest';
import {
  aceitarTroca,
  contratarLivre,
  custoDaDispensa,
  dispensar,
  escalar,
  ganhoNaPosicao,
  melhorEscalacao,
  mercadoAberto,
  podeContratar,
  podeDispensar,
  podeRenovar,
  prazoDeTroca,
  perderLivre,
  propostasDeTroca,
  quemCobre,
  cobrir,
  rivaisPor,
  renovar,
  situacaoDoElenco,
  trocasAbertas,
  valorDeTroca,
} from '../../src/engine/gridiron/jogo/mercado';
import { folhaETeto } from '../../src/engine/gridiron/jogo/consultas';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { lerSaveGridiron } from '../../src/engine/gridiron/jogo/save';
import { concluirSemana, meuTime } from '../../src/engine/gridiron/jogo/semana';
import { virarTemporada } from '../../src/engine/gridiron/jogo/escolhas';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import type { TimeGridiron } from '../../src/engine/gridiron/tipos';
import { titulares } from '../../src/engine/gridiron/unidades';

const novo = (semente = 'mercado', i = 0): SaveGridiron => {
  const t = timesDaCarreiraClassica()[i];
  if (t === undefined) throw new Error('sem D3');
  return novoJogoGridiron({ nomeTecnico: 'T', timeId: t.id, semente });
};

const meu = (s: SaveGridiron): TimeGridiron => {
  const t = meuTime(s);
  if (t === undefined) throw new Error('sem time');
  return t;
};

const ate = (s: SaveGridiron, semana: number): SaveGridiron => {
  let save = s;
  while (save.semana < semana) save = concluirSemana(save);
  return save;
};

/** Um time com folga na folha, para testar as outras regras. */
const comDinheiro = (s: SaveGridiron): SaveGridiron => {
  const save = structuredClone(s);
  for (const t of save.times) t.caixa = 100;
  for (const j of meu(save).elenco) j.salario = 0.001;
  return save;
};

describe('agentes livres', () => {
  it('na estreia já há reforço que cabe na folha, e contratar põe o jogador no time', () => {
    const s = comDinheiro(novo());
    const alvo = [...s.livres]
      .filter((j) => !j.importado && rivaisPor(s, j).length === 0)
      .sort((a, b) => ganhoNaPosicao(meu(s), b) - ganhoNaPosicao(meu(s), a))[0];
    if (alvo === undefined) throw new Error('sem livre');
    expect(ganhoNaPosicao(meu(s), alvo)).toBeGreaterThan(0);
    const d = contratarLivre(s, alvo.id, 2);
    expect(d.livres.some((j) => j.id === alvo.id)).toBe(false);
    expect(titulares(meu(d).elenco).some((j) => j.id === alvo.id)).toBe(true);
    expect(meu(d).elenco.find((j) => j.id === alvo.id)?.contratoAte).toBe(2);
    // O save de antes não muda.
    expect(meu(s).elenco.some((j) => j.id === alvo.id)).toBe(false);
  });

  it('a folha, o tamanho do elenco e as vagas de importado barram a contratação', () => {
    const s = structuredClone(novo());
    const local = s.livres.find((j) => !j.importado);
    const importado = s.livres.find((j) => j.importado);
    if (local === undefined || importado === undefined) throw new Error('sem livres');
    s.multas = 50;
    expect(podeContratar(s, local.id, 1)).toMatchObject({ ok: false, motivo: 'folha' });
    expect(contratarLivre(s, local.id, 1)).toBe(s);
    let rico = comDinheiro(novo());
    expect(podeContratar(rico, importado.id, 1)).toMatchObject({ motivo: 'importados' });
    expect(podeContratar(rico, importado.id, 2).ok).toBe(false);
    for (const j of rico.livres.filter((x) => !x.importado).slice(0, 5))
      rico = contratarLivre(rico, j.id, 1, j.salario * 2);
    expect(meu(rico).elenco).toHaveLength(45);
    const outro = rico.livres.find((j) => !j.importado);
    expect(podeContratar(rico, outro?.id ?? '', 1)).toMatchObject({ motivo: 'elencoCheio' });
  });

  it('a cada semana os pedidos caem e a lista muda; no mata-mata o mercado fecha', () => {
    const s = novo();
    const d = ate(s, 4);
    const comuns = s.livres.flatMap((a) => {
      const b = d.livres.find((j) => j.id === a.id);
      return b === undefined ? [] : [[a.salario, b.salario] as const];
    });
    expect(comuns.length).toBeGreaterThan(5);
    expect(comuns.length).toBeLessThan(s.livres.length);
    for (const [antes, depois] of comuns) expect(depois).toBeLessThanOrEqual(antes);
    expect(mercadoAberto(s)).toBe(true);
    expect(mercadoAberto(ate(s, 10))).toBe(false);
  });
});

describe('dispensa e renovação', () => {
  it('dispensar é de graça antes da primeira rodada e depois deixa parte do salário na folha', () => {
    const s = novo();
    const reserva = (x: SaveGridiron): string => {
      const j = meu(x).elenco.find((y) => podeDispensar(x, y.id).ok && !y.importado);
      if (j === undefined) throw new Error('ninguém a dispensar');
      return j.id;
    };
    expect(dispensar(s, reserva(s)).multas).toBe(0);
    const d = ate(s, 2);
    const id = reserva(d);
    const j = meu(d).elenco.find((x) => x.id === id);
    if (j === undefined) throw new Error('sem jogador');
    const antes = situacaoDoElenco(d, meu(d)).folha;
    const f = dispensar(d, id);
    expect(custoDaDispensa(d, j)).toBeCloseTo(j.salario / 2, 2);
    expect(situacaoDoElenco(f, meu(f)).folha).toBeCloseTo(antes - j.salario / 2, 2);
  });

  it('não deixa o time sem titulares na posição', () => {
    const s = novo();
    const k = meu(s).elenco.find((j) => j.posicao === 'K');
    expect(podeDispensar(s, k?.id ?? '')).toMatchObject({ ok: false, motivo: 'minimo' });
  });

  it('renova quem está no último ano, e ele fica na temporada seguinte', () => {
    let s = comDinheiro(novo());
    const j = meu(s).elenco.find((x) => !x.importado && x.contratoAte === 1 && x.idade < 27);
    if (j === undefined) throw new Error('ninguém em fim de contrato');
    s = renovar(s, j.id, 3);
    expect(meu(s).elenco.find((x) => x.id === j.id)?.contratoAte).toBe(4);
    expect(podeRenovar(s, j.id, 1).ok).toBe(false);
  });

  it('quem sai na entressafra pode voltar pelo mercado', () => {
    let s = novo();
    while (s.fase === 'temporada') s = concluirSemana(s);
    const antes = new Set(meu(s).elenco.map((j) => j.id));
    const d = virarTemporada(s);
    expect(d.relatorio?.demitido).toBe(false);
    expect(d.multas).toBe(0);
    expect(d.livres.some((j) => antes.has(j.id))).toBe(true);
    const ids = d.times.flatMap((t) => t.elenco.map((j) => j.id)).concat(d.livres.map((j) => j.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('trocas', () => {
  it('há propostas; o outro clube recebe mais valor do que dá e só troca uma vez', () => {
    const s = novo();
    const oferta = meu(s)
      .elenco.map((j) => ({ j, p: propostasDeTroca(s, j.id)[0] }))
      .find((x) => x.p !== undefined);
    const p = oferta?.p;
    if (oferta === undefined || p === undefined) throw new Error('sem proposta');
    expect(valorDeTroca(oferta.j)).toBeGreaterThan(valorDeTroca(p.recebe));
    const d = aceitarTroca(s, oferta.j.id, p.timeId, p.recebe.id);
    expect(meu(d).elenco.some((j) => j.id === p.recebe.id)).toBe(true);
    expect(d.times.find((t) => t.id === p.timeId)?.elenco.some((j) => j.id === oferta.j.id)).toBe(
      true,
    );
    for (const j of meu(d).elenco)
      expect(propostasDeTroca(d, j.id).some((x) => x.timeId === p.timeId)).toBe(false);
  });

  it('o prazo é a metade da temporada', () => {
    const s = novo();
    expect(prazoDeTroca(s, meu(s))).toBe(5);
    expect(trocasAbertas(ate(s, 4))).toBe(true);
    expect(trocasAbertas(ate(s, 5))).toBe(false);
  });
});

describe('escalação à mão', () => {
  it('fixa um reserva, põe um titular no banco e volta à melhor escalação', () => {
    const s = novo();
    const escalado = (x: SaveGridiron, id: string): boolean =>
      titulares(meu(x).elenco).some((j) => j.id === id);
    const wr = meu(s)
      .elenco.filter((j) => j.posicao === 'WR')
      .sort((a, b) => a.forca - b.forca);
    const [pior, , , , melhor] = wr;
    if (pior === undefined || melhor === undefined) throw new Error('poucos recebedores');
    const fixo = escalar(s, pior.id, 'titular');
    expect(escalado(s, pior.id)).toBe(false);
    expect(escalado(fixo, pior.id)).toBe(true);
    expect(titulares(meu(fixo).elenco)).toHaveLength(24);
    expect(escalado(escalar(s, melhor.id, 'reserva'), melhor.id)).toBe(false);
    expect(escalado(melhorEscalacao(fixo), pior.id)).toBe(false);
  });

  it('fixar mais gente que as vagas solta o mais fraco dos fixos', () => {
    let s = novo();
    const qbs = meu(s).elenco.filter((j) => j.posicao === 'QB');
    for (const q of qbs) s = escalar(s, q.id, 'titular');
    expect(
      meu(s).elenco.filter((j) => j.posicao === 'QB' && j.escalacao === 'titular'),
    ).toHaveLength(1);
    expect(titulares(meu(s).elenco).find((j) => j.posicao === 'QB')?.id).toBe(qbs.at(-1)?.id);
  });
});

/** Campos que a versão 1 não tinha. */
const NOVOS: ReadonlySet<string> = new Set([
  'escalacao',
  'jogos',
  'livres',
  'multas',
  'trocas',
  'entressafra',
  'escolhidos',
]);

describe('save da versão 1', () => {
  it('abre um save da versão 1, com escalação automática e agentes livres', () => {
    const atual = ate(novo(), 3);
    const antigo: unknown = JSON.parse(
      JSON.stringify({ ...atual, versao: 1 }, (chave, valor: unknown) =>
        NOVOS.has(chave) ? undefined : valor,
      ),
    );
    const lido = lerSaveGridiron(antigo);
    if (!lido.ok) throw new Error('não leu');
    expect(lido.valor.versao).toBe(5);
    expect(lido.valor.semana).toBe(3);
    expect(lido.valor.livres.length).toBeGreaterThan(20);
    expect(meu(lido.valor).elenco.every((j) => j.escalacao === 'auto')).toBe(true);
    expect(concluirSemana(lido.valor).semana).toBe(4);
    const volta = lerSaveGridiron(JSON.parse(JSON.stringify(lido.valor)));
    expect(volta).toEqual({ ok: true, valor: lido.valor });
  });
});

describe('disputa por agentes livres', () => {
  const s = comDinheiro(novo());
  const disputado = s.livres
    .map((j) => ({ j, rivais: rivaisPor(s, j) }))
    .find(({ j, rivais }) => quemCobre(rivais, j.salario, j.salario) !== null);
  if (disputado === undefined) throw new Error('ninguém disputado');
  const { j, rivais } = disputado;

  it('os rivais são os mesmos a semana inteira, e só há disputa por quem seria titular', () => {
    expect(rivaisPor(s, j)).toEqual(rivais);
    expect(s.livres.filter((x) => x.importado).flatMap((x) => rivaisPor(s, x))).toEqual([]);
  });

  it('pelo preço pedido ele não assina; cobrindo até o fim, assina, em poucos lances', () => {
    expect(contratarLivre(s, j.id, 1)).toBe(s);
    let oferta = j.salario;
    let lances = 0;
    for (let r = quemCobre(rivais, j.salario, oferta); r !== null; lances++) {
      oferta = cobrir(j.salario, r.lance);
      r = quemCobre(rivais, j.salario, oferta);
    }
    expect(lances).toBeLessThanOrEqual(5);
    expect(oferta).toBeLessThanOrEqual(j.salario * 1.5);
    const d = contratarLivre(s, j.id, 1, oferta);
    expect(meu(d).elenco.find((x) => x.id === j.id)?.salario).toBeCloseTo(oferta, 2);
  });

  it('a disputa sempre acaba, também por jogador barato, em que o lance é arredondado', () => {
    for (let mil = 1; mil <= 400; mil++) {
      const salario = mil / 1000 + 0.0004;
      const rival = [{ timeId: 'x', limite: Math.round(salario * 1.4 * 1000) / 1000 }];
      let oferta = salario;
      let lances = 0;
      for (let r = quemCobre(rival, salario, oferta); r !== null && lances < 20; lances++) {
        expect(r.lance).toBeGreaterThan(oferta);
        oferta = cobrir(salario, r.lance);
        r = quemCobre(rival, salario, oferta);
      }
      expect(lances).toBeLessThanOrEqual(5);
    }
  });

  it('quem desiste vê o jogador assinar com o rival', () => {
    const r = quemCobre(rivais, j.salario, j.salario);
    if (r === null) throw new Error('sem rival');
    const d = perderLivre(s, j.id, r.timeId, r.lance);
    const antes = s.times.find((t) => t.id === r.timeId)?.elenco.length;
    const clube = d.times.find((t) => t.id === r.timeId);
    expect(clube?.elenco).toHaveLength(antes ?? 0);
    expect(clube?.elenco.find((x) => x.id === j.id)?.salario).toBe(r.lance);
    expect(d.livres.some((x) => x.id === j.id)).toBe(false);
  });
});

describe('estreia', () => {
  it('o clube do técnico sempre começa com espaço na folha', () => {
    for (const t of timesDaCarreiraClassica()) {
      const s = novoJogoGridiron({ nomeTecnico: 'T', timeId: t.id, semente: 'e0' });
      const { folha, limite } = folhaETeto(s, meu(s));
      expect(folha).toBeLessThanOrEqual(limite * 0.95);
      expect(folha).toBeGreaterThan(limite * 0.7);
      expect(meu(s).elenco.every((j) => j.salario > 0)).toBe(true);
    }
  });
});
