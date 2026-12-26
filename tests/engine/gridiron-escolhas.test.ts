import { describe, expect, it } from 'vitest';
import {
  historiaVazia,
  retrospectoVazio,
  somarTemporada,
  type Historia,
} from '../../src/engine/core/historia';
import { chaveDaDivisao } from '../../src/engine/gridiron/jogo/recordes';
import {
  comecarDraft,
  concluirEscolhas,
  daVez,
  escolherNoDraft,
  ESCOLHAS,
  iniciarEscolhas,
  trocarEscolhas,
  resumoDaEscolha,
} from '../../src/engine/gridiron/jogo/escolhas';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import {
  minhasEscolhas,
  ofertasDeEscolha,
  valorDaEscolha,
} from '../../src/engine/gridiron/jogo/trocaDeEscolhas';
import { lerSaveGridiron } from '../../src/engine/gridiron/jogo/save';
import {
  aceitarConvite,
  concluirSemana,
  encerrarTemporada,
  meuTime,
} from '../../src/engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import { definicaoDe } from '../../src/engine/gridiron/ligas';
import type { LigaGridiron } from '../../src/data/tipos';

/** Temporada encerrada, com o técnico no clube `ordem` da liga. */
const encerrada = (liga: LigaGridiron, divisao: number, semente: string): SaveGridiron => {
  const base = novoJogoGridiron({
    nomeTecnico: 'T',
    timeId: timesDaCarreiraClassica()[0]?.id ?? '',
    semente,
  });
  const time = base.times.filter((t) => t.liga === liga && t.divisao === divisao)[5];
  if (time === undefined) throw new Error('sem time');
  let s = novoJogoGridiron({ nomeTecnico: 'T', timeId: time.id, semente });
  for (let i = 0; i < 40 && s.fase === 'temporada'; i++) s = concluirSemana(s);
  s = encerrarTemporada(s);
  // O teste é sobre as escolhas: demitido, volta ao clube.
  return { ...s, tecnico: { ...s.tecnico, timeId: time.id, convites: [] } };
};
const time = (s: SaveGridiron) => {
  const t = meuTime(s);
  if (t === undefined) throw new Error('sem time');
  return t;
};
const escolha = (s: SaveGridiron) => {
  const e = s.entressafra?.escolha;
  if (e == null) throw new Error('sem escolha');
  return e;
};

const nacional = encerrada('US1', 1, 'draft');
const d3 = encerrada('BR', 3, 'peneira');

/** O livro de recordes que um save antigo consegue remontar. */
const historiaDe = (s: SaveGridiron): Historia =>
  somarTemporada(historiaVazia(), {
    campeoes: s.tecnico.titulos.map((x) => ({ competicao: chaveDaDivisao(x), clubeId: x.timeId })),
    marcas: [],
    placares: [],
  });

describe('draft pelo técnico', () => {
  it('são 7 escolhas, uma por rodada, e os calouros ficam no elenco com contrato de 4 anos', () => {
    let s = comecarDraft(iniciarEscolhas(nacional));
    const rodadas: number[] = [];
    const ids: string[] = [];
    for (let vez = daVez(s); vez !== null; vez = daVez(s)) {
      expect(vez.timeId).toBe(time(s).id);
      rodadas.push(vez.rodada);
      const alvo = escolha(s).candidatos[0];
      if (alvo === undefined) throw new Error('turma vazia');
      ids.push(alvo.jogador.id);
      s = escolherNoDraft(s, alvo.jogador.id);
    }
    expect(rodadas).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(escolha(s).candidatos).toHaveLength(ESCOLHAS.sobras);
    s = concluirEscolhas(s);
    expect(s.fase).toBe('temporada');
    expect(s.entressafra).toBeNull();
    expect(s.relatorio?.escolhidos).toHaveLength(7);
    for (const id of ids)
      expect(time(s).elenco.find((j) => j.id === id)?.contratoAte).toBe(s.ano + 3);
    for (const t of s.times.filter((x) => x.liga === 'US1')) expect(t.elenco).toHaveLength(53);
  });

  it('trocar escolhas: o outro clube nunca perde, e o número de escolhas fecha', () => {
    let s = iniciarEscolhas(nacional);
    const eu = time(s).id;
    const ofertas = ofertasDeEscolha(s);
    expect(new Set(ofertas.map((o) => o.tipo))).toEqual(new Set(['descer', 'subir']));
    const valor = (l: readonly number[]): number => l.reduce((x, i) => x + valorDaEscolha(i), 0);
    for (const o of ofertas) {
      expect(valor(o.dou)).toBeGreaterThanOrEqual(valor(o.recebo) * 1.05 - 1e-9);
      expect(o.dou.every((i) => escolha(s).donos[i] === eu)).toBe(true);
      expect(o.recebo.every((i) => escolha(s).donos[i] === o.timeId)).toBe(true);
    }
    const descer = ofertas.find((o) => o.tipo === 'descer');
    if (descer === undefined) throw new Error('sem oferta');
    s = trocarEscolhas(s, descer);
    expect(minhasEscolhas(s)).toHaveLength(8);
    expect(trocarEscolhas(s, descer)).toBe(s);
    expect(ofertasDeEscolha(s).some((o) => o.timeId === descer.timeId)).toBe(false);
    // Na minha vez, descer passa a vez e o draft corre até a próxima.
    s = comecarDraft(s);
    const naVez = ofertasDeEscolha(s).find((o) => o.tipo === 'descer');
    if (naVez !== undefined) s = trocarEscolhas(s, naVez);
    expect(daVez(s)?.timeId).toBe(eu);
    const quantas = minhasEscolhas(s).length;
    s = concluirEscolhas(s);
    expect(s.relatorio?.escolhidos).toHaveLength(quantas);
    for (const t of s.times.filter((x) => x.liga === 'US1')) expect(t.elenco).toHaveLength(53);
  });

  it('o auxiliar termina no meio, e ninguém repete nem escolhe fora da vez', () => {
    let s = comecarDraft(iniciarEscolhas(nacional));
    const primeiro = escolha(s).candidatos[3]?.jogador.id ?? '';
    s = escolherNoDraft(s, primeiro);
    expect(escolherNoDraft(s, primeiro)).toBe(s);
    s = concluirEscolhas(s);
    expect(s.relatorio?.escolhidos).toHaveLength(7);
    expect(time(s).elenco.some((j) => j.id === primeiro)).toBe(true);
    const todos = s.times.flatMap((t) => t.elenco.map((j) => j.id));
    expect(new Set(todos).size).toBe(todos.length);
  });

  it('o draft pela metade passa pelo save e continua igual', () => {
    let s = comecarDraft(iniciarEscolhas(nacional));
    s = escolherNoDraft(s, s.entressafra?.escolha?.candidatos[0]?.jogador.id ?? '');
    expect(s.relatorio?.escolhidos).toHaveLength(1);
    const lido = lerSaveGridiron(JSON.parse(JSON.stringify(s)));
    expect(lido.ok && lido.valor).toEqual(s);
    // E gravado na versão 4, antes das trocas de escolhas: os donos voltam a ser os da ordem.
    const v4: unknown = JSON.parse(JSON.stringify({ ...s, versao: 4 }), (k, v: unknown) =>
      ['donos', 'parceiros', 'historia', 'retrospecto', 'desafio'].includes(k) ? undefined : v,
    );
    const daQuatro = lerSaveGridiron(v4);
    // O livro de recordes também não existia: sobra o que os títulos do técnico contam.
    const semLivro = { historia: historiaDe(s), retrospecto: retrospectoVazio() };
    expect(daQuatro.ok && daQuatro.valor).toEqual({ ...s, ...semLivro });
    // O mesmo draft gravado na versão 3, antes dos números dos jogadores.
    const v3 = {
      ...s,
      versao: 3,
      numeros: undefined,
      carreiras: undefined,
      premios: undefined,
      extrato: undefined,
      estruturas: undefined,
      historia: undefined,
      retrospecto: undefined,
      desafio: undefined,
    };
    const antigo = lerSaveGridiron(JSON.parse(JSON.stringify(v3)));
    expect(antigo.ok && antigo.valor).toEqual({
      ...s,
      ...semLivro,
      numeros: {},
      carreiras: {},
      premios: [],
    });
  });
});

describe('peneira e dispensados', () => {
  it('ficam só os marcados, e nenhum deles é cortado pelo auxiliar', () => {
    const s = iniciarEscolhas(d3);
    expect(escolha(s).candidatos).toHaveLength(resumoDaEscolha(time(s)).total);
    const ids = escolha(s)
      .candidatos.slice(-3)
      .map((c) => c.jogador.id);
    const pronto = concluirEscolhas(s, ids);
    expect(pronto.relatorio?.calouros).toHaveLength(3);
    for (const id of ids) expect(time(pronto).elenco.some((j) => j.id === id)).toBe(true);
    expect(time(pronto).elenco.filter((j) => j.importado).length).toBeLessThanOrEqual(
      definicaoDe('BR', time(pronto).divisao).importados + 2,
    );
  });

  it('não leva mais que as vagas; pode ficar sem ninguém', () => {
    const s = iniciarEscolhas(d3);
    const todos = escolha(s).candidatos.map((c) => c.jogador.id);
    expect(concluirEscolhas(s, todos).relatorio?.calouros).toHaveLength(5);
    expect(concluirEscolhas(s, []).relatorio?.calouros).toHaveLength(0);
  });
});

describe('entressafra em duas partes', () => {
  it('com o auxiliar a temporada começa montada, com a tabela e o mercado abertos', () => {
    const s = concluirEscolhas(d3);
    expect(s.fase).toBe('temporada');
    expect(s.relatorio?.calouros).toHaveLength(5);
    expect(s.relatorio?.escolhidos).toHaveLength(0);
    expect(s.livres.length).toBeGreaterThan(20);
    expect(s.divisoes.every((d) => !d.fim && d.resultados.length === 0)).toBe(true);
  });

  it('quem aceita um convite escolhe para o clube novo', () => {
    const destino = d3.times.find((t) => t.liga === 'US1');
    if (destino === undefined) throw new Error('sem destino');
    const s = aceitarConvite(
      {
        ...d3,
        tecnico: { ...d3.tecnico, convites: [{ timeId: destino.id, motivo: 'reputacao' }] },
      },
      destino.id,
    );
    expect(s.fase).toBe('escolhas');
    expect(escolha(iniciarEscolhas(s)).tipo).toBe('draft');
    const pronto = concluirEscolhas(s);
    expect(pronto.tecnico.timeId).toBe(destino.id);
    expect(pronto.relatorio?.saida).toHaveLength(0);
  });

  it('um save da versão 2 abre sem escolhas pendentes', () => {
    const s = concluirEscolhas(d3);
    // undefined não passa pelo JSON: os campos somem, como num save antigo.
    const v2 = {
      ...s,
      versao: 2,
      entressafra: undefined,
      numeros: undefined,
      carreiras: undefined,
      premios: undefined,
      relatorio: { ...s.relatorio, escolhidos: undefined },
    };
    const lido = lerSaveGridiron(JSON.parse(JSON.stringify(v2)));
    expect(lido.ok && [lido.valor.versao, lido.valor.entressafra]).toEqual([6, null]);
  });
});
