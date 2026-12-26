import { describe, expect, it } from 'vitest';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import {
  aceitarConvite,
  concluirSemana,
  meuTime,
  pularSemanasSemJogo,
} from '../../src/engine/gridiron/jogo/semana';
import { virarTemporada } from '../../src/engine/gridiron/jogo/escolhas';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import { definicaoDe } from '../../src/engine/gridiron/ligas';
import { pacoteVazio } from '../../src/data/edicoes';
import {
  prepararRodadaGridiron,
  jogosProntos,
  resultadosDaRodada,
  segundoTempo,
} from '../../src/engine/gridiron/jogo/aoVivo';
import { ehSaveGridiron, lerSaveGridiron } from '../../src/engine/gridiron/jogo/save';

const jogarTemporada = (s: SaveGridiron): SaveGridiron => {
  let save = s;
  for (let i = 0; i < 40 && save.fase === 'temporada'; i++) save = concluirSemana(save);
  return save;
};

describe('carreira no gridiron', () => {
  it('começa na D3 do Brasil e recebe convite de outra liga depois de um título', () => {
    const primeiro = timesDaCarreiraClassica()[0];
    if (primeiro === undefined) throw new Error('sem D3');
    let save = novoJogoGridiron({ nomeTecnico: 'Teste', timeId: primeiro.id, semente: 'escada' });
    expect(meuTime(save)?.liga).toBe('BR');
    expect(meuTime(save)?.divisao).toBe(3);
    let convite = null;
    for (let ano = 0; ano < 12 && convite === null; ano++) {
      // Um técnico muito acima da média: o time do humano joga com Força alta.
      const meu = meuTime(save);
      if (meu !== undefined) for (const j of meu.elenco) j.forca = Math.max(j.forca, 66);
      save = jogarTemporada(save);
      expect(save.fase).toBe('fim');
      save = virarTemporada(save);
      convite = save.tecnico.convites.find((c) => c.motivo === 'titulo') ?? null;
    }
    expect(convite).not.toBeNull();
    if (convite === null) return;
    expect(save.tecnico.titulos.length).toBeGreaterThan(0);
    const destino = save.times.find((t) => t.id === convite.timeId);
    if (destino === undefined) throw new Error('convite sem time');
    expect(destino.liga).not.toBe('BR');
    const depois = aceitarConvite(save, destino.id);
    expect(meuTime(depois)?.id).toBe(destino.id);
    expect(definicaoDe(destino.liga, destino.divisao).degrau).toBeGreaterThan(2);
  });

  it('as edições do editor de times entram na carreira nova', () => {
    const t = timesDaCarreiraClassica()[0];
    if (t === undefined) throw new Error('sem D3');
    const save = novoJogoGridiron({
      nomeTecnico: 'E',
      timeId: t.id,
      semente: 'editado',
      edicoes: {
        ...pacoteVazio('gridiron'),
        times: {
          [t.id]: {
            nome: 'Capivaras do Norte',
            sigla: 'CAP',
            cidade: 'Manaus',
            cores: ['verde', 'ouro'],
            formato: 'redondo',
            padrao: 'liso',
          },
        },
      },
    });
    const meu = meuTime(save);
    expect(meu?.nome).toBe('Capivaras do Norte');
    expect(meu?.cores).toEqual(['verde', 'ouro']);
    expect(lerSaveGridiron(JSON.parse(JSON.stringify(save))).ok).toBe(true);
  });

  it('a temporada termina com todas as divisões fechadas e vira com tabela nova', () => {
    const t = timesDaCarreiraClassica()[3];
    if (t === undefined) throw new Error('sem D3');
    let save = jogarTemporada(
      novoJogoGridiron({ nomeTecnico: 'T', timeId: t.id, semente: 'virada' }),
    );
    expect(save.divisoes.every((d) => d.fim)).toBe(true);
    const nacional = save.divisoes.find((d) => d.liga === 'US1');
    expect(nacional?.fases).toHaveLength(4);
    save = virarTemporada(save);
    expect(save.ano).toBe(2);
    expect(save.semana).toBe(0);
    expect(save.tecnico.historico).toHaveLength(1);
    for (const time of save.times) {
      const def = definicaoDe(time.liga, time.divisao);
      expect(time.elenco.length).toBeGreaterThanOrEqual(time.liga === 'US1' ? 53 : 30);
      expect(time.elenco.filter((j) => j.importado).length).toBeLessThanOrEqual(def.importados + 2);
    }
  });

  it('técnico demitido só recebe convite do mesmo degrau ou abaixo, e nunca do clube que o demitiu', () => {
    const t = timesDaCarreiraClassica()[0];
    if (t === undefined) throw new Error('sem D3');
    let save = novoJogoGridiron({ nomeTecnico: 'D', timeId: t.id, semente: 'dem' });
    for (let ano = 0; ano < 6 && save.tecnico.timeId !== null; ano++) {
      const meu = meuTime(save);
      if (meu !== undefined) for (const j of meu.elenco) j.forca = 20;
      save = virarTemporada(jogarTemporada(save));
    }
    expect(save.tecnico.timeId).toBeNull();
    const degrauAntigo = definicaoDe(t.liga, t.divisao).degrau;
    for (const c of save.tecnico.convites) {
      expect(c.timeId).not.toBe(t.id);
      const destino = save.times.find((x) => x.id === c.timeId);
      if (destino === undefined) throw new Error('convite sem time');
      expect(definicaoDe(destino.liga, destino.divisao).degrau).toBeLessThanOrEqual(degrauAntigo);
    }
  });
});

describe('save do gridiron', () => {
  it('passa por JSON e volta igual; dado corrompido não entra', () => {
    const primeiro = timesDaCarreiraClassica()[0];
    if (primeiro === undefined) throw new Error('sem D3');
    const save = concluirSemana(
      novoJogoGridiron({ nomeTecnico: 'Teste', timeId: primeiro.id, semente: 'save' }),
    );
    const cru: unknown = JSON.parse(JSON.stringify(save));
    const lido = lerSaveGridiron(cru);
    expect(lido.ok).toBe(true);
    if (lido.ok) expect(lido.valor).toEqual(save);
    expect(ehSaveGridiron(cru)).toBe(true);
    const ruim: unknown = JSON.parse(JSON.stringify({ ...save, times: [{ id: 1 }] }));
    expect(lerSaveGridiron(ruim).ok).toBe(false);
    expect(lerSaveGridiron({ formato: 'prancheta-gridiron', versao: 9 }).ok).toBe(false);
  });
});

describe('rodada ao vivo do gridiron', () => {
  it('sem mudança no intervalo, o jogo do técnico termina e a semana fecha com os placares', () => {
    const primeiro = timesDaCarreiraClassica()[0];
    if (primeiro === undefined) throw new Error('sem D3');
    const save = pularSemanasSemJogo(
      novoJogoGridiron({ nomeTecnico: 'Teste', timeId: primeiro.id, semente: 'ao-vivo' }),
    );
    const r = prepararRodadaGridiron(save);
    expect(r.meu).not.toBeNull();
    const fim = segundoTempo(r, save.plano);
    const outra = segundoTempo(prepararRodadaGridiron(save), save.plano);
    expect(resultadosDaRodada(fim)).toEqual(resultadosDaRodada(outra));
    const meu = fim.jogos[fim.meu ?? 0];
    expect(meu?.eventos.at(-1)?.segundo).toBeGreaterThan(3000);
    const depois = concluirSemana(save, jogosProntos(fim));
    const d = depois.divisoes.find((x) => x.liga === 'BR' && x.divisao === 3);
    expect(d?.resultados.slice(-fim.jogos.length)).toEqual(resultadosDaRodada(fim));
  });
});
