import { useEffect, useState } from 'react';
import { chaveNoInstante } from '../../../engine/futebol/jogo/aoVivo';
import {
  jogarPartida,
  prepararRodada,
  type PartidaJogada,
} from '../../../engine/futebol/jogo/rodada';
import { ordemDaData } from '../../../engine/futebol/carreira/carreira';
import type { SaveFutebol } from '../../../engine/futebol/jogo/tipos';
import type { Lado } from '../../../engine/futebol/partida';
import { totalDeInstantes, type Mudanca } from '../../../engine/futebol/partida';
import { usePreferencias } from '../../../state/preferencias';

export const VELOCIDADES = [1, 2, 4] as const;
export type Velocidade = (typeof VELOCIDADES)[number];

/** 1× leva cerca de 70 segundos por jogo (doc 06, Rodada ao vivo). */
const SEGUNDOS_EM_1X = 70;

/** Um técnico humano na rodada: o jogo dele (índice em `jogadas`) e o lado em que está. */
export type VezNaRodada = { tecnicoId: string; jogada: number; lado: Lado };

export type Rodada = {
  jogadas: PartidaJogada[];
  /** Jogo em destaque no alto da tela: o do primeiro técnico da fila. */
  minha: PartidaJogada;
  /** Técnicos humanos com jogo nesta data, na ordem da fila. */
  vezes: VezNaRodada[];
  /** Mudanças pedidas em cada jogo (índice em `jogadas`). */
  mudancas: Record<number, Mudanca[]>;
};

export const prepararAoVivo = (save: SaveFutebol): Rodada | null => {
  const preparada = prepararRodada(save);
  if (preparada === null) return null;
  const jogadas = preparada.partidas.map((partida) => ({
    partida,
    resultado: jogarPartida(partida),
  }));
  const vezes: VezNaRodada[] = [];
  for (const tecnicoId of ordemDaData(save)) {
    const clubeId = save.tecnicos[tecnicoId]?.clubeId;
    if (clubeId === null || clubeId === undefined) continue;
    const jogada = jogadas.findIndex(
      (j) => j.partida.mandante === clubeId || j.partida.visitante === clubeId,
    );
    if (jogada < 0) continue;
    vezes.push({
      tecnicoId,
      jogada,
      lado: jogadas[jogada]?.partida.mandante === clubeId ? 0 : 1,
    });
  }
  const minha = jogadas[vezes[0]?.jogada ?? -1];
  if (minha === undefined) return null;
  return { jogadas, minha, vezes, mudancas: {} };
};

/** Refaz um jogo com as mudanças pedidas por um técnico. O que já passou não muda. */
export const comMudanca = (r: Rodada, jogada: number, m: Mudanca): Rodada => {
  const alvo = r.jogadas[jogada];
  if (alvo === undefined) return r;
  const lista = [
    ...(r.mudancas[jogada] ?? []).filter((x) => !(x.t === m.t && x.lado === m.lado)),
    m,
  ];
  const nova = { partida: alvo.partida, resultado: jogarPartida(alvo.partida, lista) };
  const jogadas = r.jogadas.map((j, i) => (i === jogada ? nova : j));
  return {
    ...r,
    jogadas,
    minha: r.minha === alvo ? nova : r.minha,
    mudancas: { ...r.mudancas, [jogada]: lista },
  };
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
  const padrao = usePreferencias((p) => p.velocidade);
  const [velocidade, setVelocidade] = useState<Velocidade>(padrao);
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
