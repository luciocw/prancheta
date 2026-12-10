import { usePreferencias } from '../state/preferencias';

/**
 * Os quatro sons da rodada (doc 05, seção 9), sintetizados na hora com a Web Audio API:
 * nada de arquivo para baixar, e funciona offline.
 */
export type Som = 'apitoInicial' | 'golNosso' | 'golContra' | 'apitoFinal';

let contexto: AudioContext | null = null;

const audio = (): AudioContext | null => {
  if (typeof AudioContext === 'undefined') return null;
  contexto ??= new AudioContext();
  if (contexto.state === 'suspended') void contexto.resume();
  return contexto;
};

/** Apito: tom agudo com trinado rápido. */
const apito = (ctx: AudioContext, inicio: number, duracao: number): void => {
  const osc = ctx.createOscillator();
  const trinado = ctx.createOscillator();
  const profundidade = ctx.createGain();
  const volume = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 2900;
  trinado.frequency.value = 38;
  profundidade.gain.value = 140;
  trinado.connect(profundidade).connect(osc.frequency);
  volume.gain.setValueAtTime(0, inicio);
  volume.gain.linearRampToValueAtTime(0.12, inicio + 0.02);
  volume.gain.setValueAtTime(0.12, inicio + duracao - 0.04);
  volume.gain.linearRampToValueAtTime(0, inicio + duracao);
  osc.connect(volume).connect(ctx.destination);
  osc.start(inicio);
  trinado.start(inicio);
  osc.stop(inicio + duracao);
  trinado.stop(inicio + duracao);
};

/** Ruído filtrado: torcida (aberto e crescente) ou murmúrio (grave e curto). */
const multidao = (ctx: AudioContext, duracao: number, grave: boolean): void => {
  const amostras = Math.floor(ctx.sampleRate * duracao);
  const buffer = ctx.createBuffer(1, amostras, ctx.sampleRate);
  const dados = buffer.getChannelData(0);
  // Ruído determinístico (gerador congruente): o som sai igual toda vez.
  let x = 12345;
  for (let i = 0; i < amostras; i++) {
    x = (x * 1103515245 + 12345) % 2147483648;
    dados[i] = (x / 1073741824 - 1) * 0.6;
  }
  const fonte = ctx.createBufferSource();
  fonte.buffer = buffer;
  const filtro = ctx.createBiquadFilter();
  filtro.type = grave ? 'lowpass' : 'bandpass';
  filtro.frequency.value = grave ? 420 : 1100;
  filtro.Q.value = grave ? 0.7 : 0.5;
  const volume = ctx.createGain();
  const t = ctx.currentTime;
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(grave ? 0.18 : 0.3, t + duracao * (grave ? 0.3 : 0.25));
  volume.gain.linearRampToValueAtTime(0, t + duracao);
  fonte.connect(filtro).connect(volume).connect(ctx.destination);
  fonte.start(t);
};

export const tocar = (som: Som): void => {
  if (!usePreferencias.getState().som) return;
  const ctx = audio();
  if (ctx === null) return;
  const t = ctx.currentTime;
  switch (som) {
    case 'apitoInicial':
      apito(ctx, t, 0.5);
      return;
    case 'golNosso':
      multidao(ctx, 1.8, false);
      return;
    case 'golContra':
      multidao(ctx, 1.1, true);
      return;
    case 'apitoFinal':
      apito(ctx, t, 0.25);
      apito(ctx, t + 0.35, 0.25);
      apito(ctx, t + 0.7, 0.7);
      return;
  }
};
