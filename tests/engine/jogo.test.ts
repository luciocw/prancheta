import { describe, expect, it } from 'vitest';
import { clubeDoTecnico, proximoJogo, tabelaDaLiga, ultimosResultados } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { concluirRodada, jogarPartida, prepararRodada, simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import { desfechoDoClube, fimDasLigas, iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

const jogarTemporada = (save: SaveFutebol): SaveFutebol => {
  let s = save;
  while (s.situacao === 'emAndamento') s = simularDataInteira(s);
  return s;
};

describe('jogo do futebol: uma temporada da Série D', () => {
  const inicial = novoJogo({ semente: 7, nomeTecnico: 'Lucio', pais: 'BR', inicio: { tipo: 'sorteio' }, duracao: 'completa' });

  it('sorteia um clube da Série D para o humano e cria 4 ligas com 30 rodadas', () => {
    const clube = clubeDoTecnico(inicial, ID_HUMANO);
    expect(clube?.divisao).toBe(4);
    expect(clube?.escalacao?.titulares).toHaveLength(11);
    expect(Object.keys(inicial.competicoes)).toHaveLength(4);
    expect(inicial.calendario).toHaveLength(30);
    expect(Object.keys(inicial.jogadores)).toHaveLength(64 * 22);
  });

  it('a escolha livre põe o humano no clube pedido', () => {
    const s = novoJogo({ semente: 1, nomeTecnico: 'X', pais: 'BR', inicio: { tipo: 'livre', clubeId: 'br-corcovado-fc' }, duracao: 'curta' });
    expect(clubeDoTecnico(s, ID_HUMANO)?.id).toBe('br-corcovado-fc');
    expect(s.calendario).toHaveLength(15);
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
    if (rodada === null || minha === undefined || minha.humano === null) throw new Error('sem jogo do humano');
    const lado = minha.humano;
    const time = minha.times[lado];
    const antes = jogarPartida(minha);
    const depois = jogarPartida(minha, [{ t: antes.duracao.primeiro, lado, escalacao: { ...time.escalacao, postura: 'ofensiva' } }]);
    expect(depois.eventos.filter((e) => e.t < antes.duracao.primeiro)).toEqual(antes.eventos.filter((e) => e.t < antes.duracao.primeiro));
    const s = concluirRodada(inicial, rodada.partidas.map((p) => ({ partida: p, resultado: p === minha ? depois : jogarPartida(p) })));
    expect(s.dataAtual).toBe(1);
  });

  it('joga a temporada inteira, termina com acesso ou permanência e vira a temporada', () => {
    const fim = jogarTemporada(inicial);
    expect(fim.situacao).toBe('fimDeTemporada');
    const ligas = fimDasLigas(fim);
    for (const f of ligas) for (const l of f.tabela) expect(l.jogos).toBe(30);
    const clube = clubeDoTecnico(fim, ID_HUMANO);
    if (clube === undefined) throw new Error('sem clube');
    const desfecho = desfechoDoClube(ligas, clube.id);
    expect(['acesso', 'meio', 'campeao']).toContain(desfecho);

    const nova = iniciarNovaTemporada(fim);
    expect(nova.temporada).toBe(2);
    expect(nova.situacao).toBe('emAndamento');
    expect(nova.historico.some((h) => h.tecnicoId === ID_HUMANO && h.temporada === 1)).toBe(true);
    const divisaoNova = nova.clubes[clube.id]?.divisao;
    expect(divisaoNova).toBe(desfecho === 'meio' ? 4 : 3);
    for (const liga of Object.values(nova.competicoes)) {
      expect(liga.clubes).toHaveLength(16);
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
