import { expose } from 'comlink';
import { temporadaDeDepuracao } from '../engine/futebol/depuracao';
import { tarefas } from './tarefas';

/** O motor roda fora da thread principal, para a tela nunca travar (doc 06, seção 6). */
export const apiDoMotor = {
  temporadaDeDepuracao,
  ...tarefas,
};

export type ApiDoMotor = typeof apiDoMotor;

expose(apiDoMotor);
