import { expose } from 'comlink';
import { temporadaDeDepuracao } from '../engine/futebol/depuracao';

/** O motor roda fora da thread principal, para a tela nunca travar (doc 06, seção 6). */
export const apiDoMotor = {
  temporadaDeDepuracao,
};

export type ApiDoMotor = typeof apiDoMotor;

expose(apiDoMotor);
