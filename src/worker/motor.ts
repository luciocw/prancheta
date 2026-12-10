import { wrap, type Remote } from 'comlink';
import type { ApiDoMotor } from './motor.worker';

let instancia: Remote<ApiDoMotor> | null = null;

/** Ponte única para o motor no Web Worker. */
export const motor = (): Remote<ApiDoMotor> => {
  instancia ??= wrap<ApiDoMotor>(
    new Worker(new URL('./motor.worker.ts', import.meta.url), { type: 'module' }),
  );
  return instancia;
};
