import { describe, expect, it } from 'vitest';
import {
  jogosProntos,
  prepararRodadaGridiron,
  segundoTempo,
} from '../../src/engine/gridiron/jogo/aoVivo';
import { virarTemporada } from '../../src/engine/gridiron/jogo/escolhas';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { lideres, premiosDaDivisao } from '../../src/engine/gridiron/jogo/premios';
import { lerSaveGridiron } from '../../src/engine/gridiron/jogo/save';
import {
  autoriasDaPartida,
  concluirSemana,
  meuTime,
  minhaDivisao,
  pularSemanasSemJogo,
} from '../../src/engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import { somarCreditos, type Numeros } from '../../src/engine/gridiron/numeros';

const novo = (semente: string): SaveGridiron =>
  novoJogoGridiron({
    nomeTecnico: 'T',
    timeId: timesDaCarreiraClassica()[1]?.id ?? '',
    semente,
  });
let fim = novo('numeros');
while (fim.fase === 'temporada') fim = concluirSemana(fim);
const d = minhaDivisao(fim);
if (d === undefined) throw new Error('sem divisão');
const soma = (s: SaveGridiron, e: keyof Numeros): number =>
  Object.values(s.numeros).reduce((x, n) => x + (n[e] ?? 0), 0);

describe('números dos jogadores', () => {
  it('fecham entre si: o que se lança é o que se recebe', () => {
    expect(soma(fim, 'passe')).toBe(soma(fim, 'recebido'));
    expect(soma(fim, 'interceptado')).toBe(soma(fim, 'interceptacoes'));
    expect(soma(fim, 'td')).toBeGreaterThan(soma(fim, 'tdPasse'));
  });

  it('as médias da Liga Nacional ficam perto das reais', () => {
    const nacional = fim.divisoes.find((x) => x.liga === 'US1');
    const jogos = (nacional?.resultados.length ?? 0) * 2;
    const ids = new Set(
      fim.times.filter((t) => t.liga === 'US1').flatMap((t) => t.elenco.map((j) => j.id)),
    );
    const media = (e: keyof Numeros): number =>
      Object.entries(fim.numeros).reduce((x, [id, n]) => x + (ids.has(id) ? (n[e] ?? 0) : 0), 0) /
      jogos;
    expect(media('passe')).toBeGreaterThan(195);
    expect(media('passe')).toBeLessThan(240);
    expect(media('corrida')).toBeGreaterThan(100);
    expect(media('corrida')).toBeLessThan(135);
    expect(media('sacks')).toBeGreaterThan(1.9);
    expect(media('sacks')).toBeLessThan(2.9);
  });

  it('a rodada ao vivo mostra os mesmos autores que ganham os números', () => {
    const save = pularSemanasSemJogo(novo('ao-vivo'));
    const r = segundoTempo(prepararRodadaGridiron(save), save.plano);
    const meu = r.jogos[r.meu ?? 0];
    const time = (id: string | undefined) => {
      const t = save.times.find((x) => x.id === id);
      if (t === undefined) throw new Error('sem time');
      return t;
    };
    const [casa, fora] = [time(meu?.jogo.casa), time(meu?.jogo.fora)];
    const esperado: Record<string, Numeros> = {};
    somarCreditos(esperado, autoriasDaPartida(save, casa, fora, meu?.eventos ?? []));
    const depois = concluirSemana(save, jogosProntos(r));
    for (const j of [...casa.elenco, ...fora.elenco])
      expect(depois.numeros[j.id]).toEqual(esperado[j.id]);
  });
});

describe('prêmios e carreira', () => {
  const p = premiosDaDivisao(fim, d);
  if (p === null) throw new Error('sem prêmios');

  it('a seleção é um time inteiro, sem repetir, e a revelação é jovem', () => {
    expect(new Set(p.selecao.map((h) => h.jogadorId)).size).toBe(24);
    const revelacao = fim.times
      .flatMap((t) => t.elenco)
      .find((j) => j.id === p.revelacao?.jogadorId);
    expect(revelacao?.idade).toBeLessThanOrEqual(23);
  });

  it('os líderes vêm em ordem e são da divisão', () => {
    const l = lideres(fim, d, 'passe');
    expect(l).toHaveLength(5);
    expect(l.every((x, i) => i === 0 || x.valor <= (l[i - 1]?.valor ?? 0))).toBe(true);
    expect(l.every((x) => x.time.liga === d.liga && x.time.divisao === d.divisao)).toBe(true);
  });

  it('a virada guarda a temporada na ficha do meu elenco e zera os números', () => {
    const meu = meuTime(fim)?.elenco ?? [];
    const s = virarTemporada(fim);
    expect(s.numeros).toEqual({});
    expect(s.premios).toEqual([p]);
    const ativos = new Set([...s.times.flatMap((t) => t.elenco), ...s.livres].map((j) => j.id));
    for (const j of meu) expect(s.carreiras[j.id]?.length).toBe(ativos.has(j.id) ? 1 : undefined);
    const lido = lerSaveGridiron(JSON.parse(JSON.stringify(s)));
    expect(lido.ok && lido.valor).toEqual(s);
  });
});
