import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import { situacaoNoInstante, totalDeInstantes } from '../../src/engine/futebol/partida';
import { chaveNoInstante, parciaisDaRodada, placarAte } from '../../src/engine/futebol/jogo/aoVivo';
import {
  clubeDoTecnico,
  proximoJogo,
  tabelaDaLiga,
  ultimosResultados,
} from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import {
  concluirRodada,
  jogarPartida,
  prepararRodada,
  simularDataInteira,
} from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import {
  desfechoDoClube,
  fimDasLigas,
  iniciarNovaTemporada,
} from '../../src/engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

const datasDaLiga = (save: SaveFutebol, id: string): number =>
  save.calendario.filter((d) => d.compromissos.some((c) => c.competicaoId === id)).length;

const jogarTemporada = (save: SaveFutebol): SaveFutebol => {
  let s = save;
  while (s.situacao === 'emAndamento') s = simularDataInteira(s);
  return s;
};

describe('jogo do futebol: uma temporada da Série D', () => {
  const inicial = novoJogo({
    semente: 7,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'completa',
  });

  it('sorteia um clube da Série D para o humano e cria as 19 ligas do mundo', () => {
    const clube = clubeDoTecnico(inicial, ID_HUMANO);
    expect(clube?.divisao).toBe(4);
    expect(clube?.escalacao?.titulares).toHaveLength(11);
    expect(Object.keys(inicial.competicoes)).toHaveLength(19);
    expect(Object.keys(inicial.clubes)).toHaveLength(292);
    expect(datasDaLiga(inicial, 'liga-br-4')).toBe(30);
    expect(datasDaLiga(inicial, 'liga-uy-1')).toBe(22);
    for (const c of Object.values(inicial.clubes))
      expect(c.elenco.length).toBeGreaterThanOrEqual(20);
  });

  it('a escolha livre põe o humano no clube pedido', () => {
    const s = novoJogo({
      semente: 1,
      tecnicos: [{ nome: 'X', inicio: { tipo: 'livre', clubeId: 'br-corcovado-fc' } }],
      modo: { tipo: 'mundo', pais: 'BR' },
      duracao: 'curta',
    });
    expect(clubeDoTecnico(s, ID_HUMANO)?.id).toBe('br-corcovado-fc');
    expect(datasDaLiga(s, 'liga-br-1')).toBe(15);
  });

  it('o próximo jogo e os últimos resultados acompanham a rodada', () => {
    const clube = clubeDoTecnico(inicial, ID_HUMANO);
    if (clube === undefined) throw new Error('sem clube');
    expect(proximoJogo(inicial, clube.id)?.rodada).toBe(0);
    const depois = simularDataInteira(inicial);
    expect(ultimosResultados(depois, clube.id)).toHaveLength(1);
    expect(proximoJogo(depois, clube.id)?.rodada).toBe(1);
    expect(depois.ultimosJogos[ID_HUMANO]).toBeDefined();
  });

  it('é determinístico: mesma semente, mesma temporada', () => {
    const a = simularDataInteira(simularDataInteira(inicial));
    const b = simularDataInteira(simularDataInteira(inicial));
    expect(a.competicoes).toEqual(b.competicoes);
  });

  it('a mudança do humano no intervalo vale só para o jogo dele', () => {
    const rodada = prepararRodada(inicial);
    const minha = rodada?.partidas.find((p) => p.humano !== null);
    if (rodada === null || minha === undefined || minha.humano === null)
      throw new Error('sem jogo do humano');
    const lado = minha.humano;
    const time = minha.times[lado];
    const antes = jogarPartida(minha);
    const depois = jogarPartida(minha, [
      { t: antes.duracao.primeiro, lado, escalacao: { ...time.escalacao, postura: 'ofensiva' } },
    ]);
    expect(depois.eventos.filter((e) => e.t < antes.duracao.primeiro)).toEqual(
      antes.eventos.filter((e) => e.t < antes.duracao.primeiro),
    );
    const s = concluirRodada(
      inicial,
      rodada.partidas.map((p) => ({
        partida: p,
        resultado: p === minha ? depois : jogarPartida(p),
      })),
    );
    expect(s.dataAtual).toBe(1);
  });

  it('joga a temporada inteira, termina com acesso ou permanência e vira a temporada', () => {
    const fim = jogarTemporada(inicial);
    expect(fim.situacao).toBe('fimDeTemporada');
    const ligas = fimDasLigas(fim);
    for (const f of ligas)
      for (const l of f.tabela) expect(l.jogos).toBe(2 * (f.liga.clubes.length - 1));
    const clube = clubeDoTecnico(fim, ID_HUMANO);
    if (clube === undefined) throw new Error('sem clube');
    const desfecho = desfechoDoClube(ligas, clube.id);
    expect(['acesso', 'meio', 'campeao']).toContain(desfecho);

    const nova = iniciarNovaTemporada(fim);
    expect(nova.temporada).toBe(2);
    expect(nova.situacao).toBe('emAndamento');
    expect(nova.historico.some((h) => h.tecnicoId === ID_HUMANO && h.temporada === 1)).toBe(true);
    // A ficha guarda a temporada de quem era do meu elenco e continua no jogo.
    for (const id of clube.elenco) {
      const antes = fim.jogadores[id];
      if (nova.jogadores[id] === undefined) expect(nova.carreiras[id]).toBeUndefined();
      else
        expect(nova.carreiras[id]).toEqual([
          {
            temporada: 1,
            clubeId: clube.id,
            jogos: antes?.jogos,
            gols: antes?.gols,
            forca: antes?.forca,
            titulo: ligas.some((f) => f.tabela[0]?.clubeId === clube.id),
          },
        ]);
    }
    const lido = lerSave(JSON.parse(JSON.stringify(nova)));
    expect(lido.ok && lido.valor.carreiras).toEqual(nova.carreiras);
    const divisaoNova = nova.clubes[clube.id]?.divisao;
    expect(divisaoNova).toBe(desfecho === 'meio' ? 4 : 3);
    for (const liga of Object.values(nova.competicoes)) {
      expect(liga.clubes).toHaveLength(fim.competicoes[liga.id]?.clubes.length ?? 0);
      expect(tabelaDaLiga(nova, liga).every((l) => l.jogos === 0)).toBe(true);
    }
  });

  it('o save passa por JSON e é lido de volta igual', () => {
    const s = simularDataInteira(inicial);
    const lido = lerSave(JSON.parse(JSON.stringify(s)));
    expect(lido.ok).toBe(true);
    if (lido.ok) expect(lido.valor).toEqual(s);
  });

  it('recusa um save corrompido com a explicação do campo', () => {
    const copia: unknown = JSON.parse(JSON.stringify({ ...inicial, temporada: 'dois' }));
    const lido = lerSave(copia);
    expect(lido.ok).toBe(false);
    if (!lido.ok) expect(lido.erro).toContain('save.temporada');
  });
});

describe('jogadores entre as rodadas', () => {
  const inicial = novoJogo({
    semente: 11,
    tecnicos: [{ nome: 'Y', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'completa',
  });

  it('quem joga cansa, cartões se acumulam e há lesões e suspensões ao longo da temporada', () => {
    let s = inicial;
    let lesionados = 0;
    let suspensos = 0;
    let condicaoTitulares = 0;
    let contagem = 0;
    while (s.situacao === 'emAndamento') {
      const rodada = prepararRodada(s);
      if (rodada === null) break;
      for (const p of rodada.partidas) {
        for (const time of p.times) {
          for (const t of time.escalacao.titulares) {
            condicaoTitulares += s.jogadores[t.jogadorId]?.condicao ?? 0;
            contagem++;
          }
        }
      }
      s = simularDataInteira(s);
      const todos = Object.values(s.jogadores);
      lesionados += todos.filter((j) => j.situacao.tipo === 'lesionado').length;
      suspensos += todos.filter((j) => j.situacao.tipo === 'suspenso').length;
    }
    const media = condicaoTitulares / contagem;
    expect(media).toBeGreaterThan(80);
    expect(media).toBeLessThan(95);
    expect(lesionados).toBeGreaterThan(0);
    expect(suspensos).toBeGreaterThan(0);
    expect(Object.values(s.jogadores).some((j) => j.amarelos >= 3)).toBe(true);
    const nova = iniciarNovaTemporada(s);
    // A Supercopa pode já ter sido jogada sozinha; quem não jogou começa zerado.
    const parados = Object.values(nova.jogadores).filter((j) => j.jogos === 0);
    expect(parados.length).toBeGreaterThan(5000);
    expect(parados.every((j) => j.amarelos === 0 && j.condicao === 100)).toBe(true);
  });

  it('a foto do intervalo mostra 11 em campo, o banco e nenhuma troca do humano', () => {
    const rodada = prepararRodada(inicial);
    const minha = rodada?.partidas.find((p) => p.humano !== null);
    if (minha === undefined || minha.humano === null) throw new Error('sem jogo do humano');
    const r = jogarPartida(minha);
    const foto = situacaoNoInstante(
      minha.times,
      { mando: true, mataMata: false },
      new Rng(minha.semente),
      [],
      r.duracao.primeiro,
    );
    const lado = foto?.[minha.humano];
    expect(lado).toBeDefined();
    const expulsos = r.eventos.filter(
      (e) => e.tipo === 'vermelho' && e.lado === minha.humano && e.t < r.duracao.primeiro,
    ).length;
    expect(lado?.emCampo).toHaveLength(11 - expulsos);
    expect(lado?.banco.every((id) => !lado.emCampo.some((c) => c.jogadorId === id))).toBe(true);
  });
});

describe('rodada ao vivo', () => {
  const inicial = novoJogo({
    semente: 5,
    tecnicos: [{ nome: 'Z', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'completa',
  });
  const rodada = prepararRodada(inicial);
  if (rodada === null) throw new Error('sem rodada');
  const jogadas = rodada.partidas.map((partida) => ({ partida, resultado: jogarPartida(partida) }));
  const principal = jogadas.find((j) => j.partida.humano !== null);
  if (principal === undefined) throw new Error('sem jogo do humano');

  it('no começo o placar é 0 a 0 e no fim é o placar final', () => {
    for (const j of jogadas) {
      expect(placarAte(j.resultado, chaveNoInstante(0, principal.resultado))).toEqual([0, 0]);
      const fim = chaveNoInstante(
        totalDeInstantes(principal.resultado.duracao),
        principal.resultado,
      );
      expect(placarAte(j.resultado, fim)).toEqual(j.resultado.gols);
    }
  });

  it('o placar parcial nunca diminui com o relógio', () => {
    const total = totalDeInstantes(principal.resultado.duracao);
    for (const j of jogadas) {
      let soma = 0;
      for (let t = 0; t <= total; t++) {
        const [a, b] = placarAte(j.resultado, chaveNoInstante(t, principal.resultado));
        expect(a + b).toBeGreaterThanOrEqual(soma);
        soma = a + b;
      }
    }
  });

  it('a classificação ao vivo usa os placares parciais da divisão', () => {
    const parciais = parciaisDaRodada(
      jogadas,
      Number.POSITIVE_INFINITY,
      principal.partida.competicaoId,
    );
    expect(parciais).toHaveLength(8);
    const liga = inicial.competicoes[principal.partida.competicaoId];
    if (liga === undefined) throw new Error('sem liga');
    expect(tabelaDaLiga(inicial, liga, parciais).every((l) => l.jogos === 1)).toBe(true);
  });
});
