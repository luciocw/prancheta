import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { lerSave } from '../engine/futebol/jogo/save';
import type { SaveFutebol } from '../engine/futebol/jogo/tipos';

export const ESPACOS = ['auto', 'espaco-1', 'espaco-2', 'espaco-3'] as const;
export type Espaco = (typeof ESPACOS)[number];

export type ResumoDoSave = {
  espaco: Espaco;
  salvoEm: number;
  tecnico: string;
  clube: string;
  temporada: number;
  semana: number;
};

type Registro = { espaco: Espaco; salvoEm: number; resumo: ResumoDoSave; dados: unknown };

interface Banco extends DBSchema {
  saves: { key: Espaco; value: Registro };
}

let conexao: Promise<IDBPDatabase<Banco>> | null = null;

/** Sem IndexedDB (navegação privada antiga, testes), o jogo roda sem salvar. */
const banco = (): Promise<IDBPDatabase<Banco>> | null => {
  if (typeof indexedDB === 'undefined') return null;
  conexao ??= openDB<Banco>('prancheta', 1, {
    upgrade: (db) => {
      db.createObjectStore('saves', { keyPath: 'espaco' });
    },
  });
  return conexao;
};

const resumir = (espaco: Espaco, save: SaveFutebol, salvoEm: number): ResumoDoSave => {
  const humano = Object.values(save.tecnicos).find((t) => t.controle.tipo === 'humano');
  const clube =
    humano?.clubeId === null || humano === undefined ? undefined : save.clubes[humano.clubeId];
  return {
    espaco,
    salvoEm,
    tecnico: humano?.nome ?? '',
    clube: clube?.nome ?? '',
    temporada: save.temporada,
    semana: save.dataAtual + 1,
  };
};

export const salvarJogo = async (espaco: Espaco, save: SaveFutebol): Promise<void> => {
  const db = banco();
  if (db === null) return;
  const salvoEm = Date.now();
  await (
    await db
  ).put('saves', { espaco, salvoEm, resumo: resumir(espaco, save, salvoEm), dados: save });
};

export type Leitura =
  { tipo: 'vazio' } | { tipo: 'ok'; save: SaveFutebol } | { tipo: 'invalido'; erro: string };

/** Lê e valida um save. Dado corrompido nunca entra no jogo. */
export const lerJogo = async (espaco: Espaco): Promise<Leitura> => {
  const db = banco();
  if (db === null) return { tipo: 'vazio' };
  const registro = await (await db).get('saves', espaco);
  if (registro === undefined) return { tipo: 'vazio' };
  const lido = lerSave(registro.dados);
  return lido.ok ? { tipo: 'ok', save: lido.valor } : { tipo: 'invalido', erro: lido.erro };
};

export const listarSaves = async (): Promise<ResumoDoSave[]> => {
  const db = banco();
  if (db === null) return [];
  const registros = await (await db).getAll('saves');
  return registros
    .map((r) => r.resumo)
    .sort((a, b) => ESPACOS.indexOf(a.espaco) - ESPACOS.indexOf(b.espaco));
};

export const apagarJogo = async (espaco: Espaco): Promise<void> => {
  const db = banco();
  if (db === null) return;
  await (await db).delete('saves', espaco);
};
