import { useEffect, useState } from 'react';
import { chaveNoInstante } from '../../../engine/futebol/jogo/aoVivo';
import {
  jogarPartida,
  prepararRodada,
  type PartidaJogada,
  type PartidaPreparada,
} from '../../../engine/futebol/jogo/rodada';
import type { SaveFutebol } from '../../../engine/futebol/jogo/tipos';
import { totalDeInstantes, type Mudanca } from '../../../engine/futebol/partida';

export const VELOCIDADES = [1, 2, 4] as const;
export type Velocidade = (typeof VELOCIDADES)[number];

/** 1× leva cerca de 70 segundos por jogo (doc 06, Rodada ao vivo). */
const SEGUNDOS_EM_1X = 70;

export type Rodada = {
  jogadas: PartidaJogada[];
  minha: PartidaJogada;
  mudancas: Mudanca[];
};

export const prepararAoVivo = (save: SaveFutebol): Rodada | null => {
  const preparada = prepararRodada(save);
  if (preparada === null) return null;
  const jogadas = preparada.partidas.map((partida) => ({
    partida,
    resultado: jogarPartida(partida),
  }));
  const minha = jogadas.find((j) => j.partida.humano !== null);
  if (minha === undefined) return null;
  return { jogadas, minha, mudancas: [] };
};

/** Refaz o jogo do técnico com as mudanças pedidas. O que já passou não muda. */
export const comMudanca = (r: Rodada, m: Mudanca): Rodada => {
  const mudancas = [...r.mudancas.filter((x) => x.t !== m.t), m];
  const partida: PartidaPreparada = r.minha.partida;
  const minha = { partida, resultado: jogarPartida(partida, mudancas) };
  return { mudancas, minha, jogadas: r.jogadas.map((j) => (j.partida === partida ? minha : j)) };
};

export type Parada = 'rodando' | 'intervalo' | 'pausa' | 'fim';

/**
 * O relógio da rodada: avança um lance por vez na velocidade escolhida, para no intervalo e
 * no fim. O efeito só cuida do temporizador; nada de buscar dados.
 */
export const useRelogio = (rodada: Rodada) => {
  const total = totalDeInstantes(rodada.minha.resultado.duracao);
  const intervalo = rodada.minha.resultado.duracao.primeiro;
  const [t, setT] = useState(0);
  const [velocidade, setVelocidade] = useState<Velocidade>(1);
  const [parada, setParada] = useState<Parada>('rodando');
  const [passouIntervalo, setPassouIntervalo] = useState(false);
  const msPorLance = (SEGUNDOS_EM_1X * 1000) / total / velocidade;

  useEffect(() => {
    if (parada !== 'rodando') return;
    const id = window.setTimeout(() => {
      const proximo = t + 1;
      setT(proximo);
      if (proximo >= total) setParada('fim');
      else if (proximo === intervalo && !passouIntervalo) setParada('intervalo');
    }, msPorLance);
    return () => {
      window.clearTimeout(id);
    };
  }, [t, parada, msPorLance, total, intervalo, passouIntervalo]);

  /** Pular vai até a próxima parada: o intervalo ou o fim. */
  const pular = (): void => {
    if (t < intervalo && !passouIntervalo) {
      setT(intervalo);
      setParada('intervalo');
      return;
    }
    setT(total);
    setParada('fim');
  };

  const continuar = (): void => {
    if (parada === 'intervalo') setPassouIntervalo(true);
    if (t >= total) return;
    setParada('rodando');
  };

  const pausar = (): void => {
    if (parada === 'rodando') setParada('pausa');
  };

  return {
    t,
    total,
    chave: chaveNoInstante(t, rodada.minha.resultado),
    velocidade,
    setVelocidade,
    parada,
    pular,
    continuar,
    pausar,
    msPorLance,
  };
};
