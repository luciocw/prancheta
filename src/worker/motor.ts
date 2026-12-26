import { wrap, type Remote } from 'comlink';
import type { ApiDoMotor } from './motor.worker';
import { tarefas } from './tarefas';

type Motor = {
  api: Remote<ApiDoMotor>;
  /** Só termina se o worker não abrir: sem isto, quem espera a resposta esperaria para sempre. */
  quebrou: Promise<never>;
};

let instancia: Motor | null = null;
let semWorker = false;

const abrir = (): Motor => {
  if (instancia !== null) return instancia;
  const worker = new Worker(new URL('./motor.worker.ts', import.meta.url), { type: 'module' });
  const quebrou = new Promise<never>((_, recusar) => {
    worker.addEventListener('error', () => {
      recusar(new Error('worker'));
    });
  });
  // Quem espera trata a recusa; sem ninguém esperando, ela não vira erro solto.
  quebrou.catch(() => undefined);
  instancia = { api: wrap<ApiDoMotor>(worker), quebrou };
  return instancia;
};

/** Ponte única para o motor no Web Worker. */
export const motor = (): Remote<ApiDoMotor> => abrir().api;

/**
 * Faz a conta no worker. Se o aparelho não abrir o worker, faz aqui mesmo: a tela para um
 * instante, mas o jogo segue.
 */
export const calcular = async <T>(
  noWorker: (api: Remote<ApiDoMotor>) => Promise<T>,
  aqui: (t: typeof tarefas) => T,
): Promise<T> => {
  if (semWorker) return aqui(tarefas);
  try {
    const m = abrir();
    return await Promise.race([noWorker(m.api), m.quebrou]);
  } catch {
    semWorker = true;
    return aqui(tarefas);
  }
};
