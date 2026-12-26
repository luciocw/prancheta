import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { TIMES_FUTEBOL } from '../data/gerado/futebol-times';
import {
  lerPacote,
  pacoteVazio,
  type EsporteDasEdicoes,
  type PacoteDeEdicoes,
} from '../data/edicoes';
import { TIMES_GRIDIRON } from '../data/gerado/gridiron-times';
import { lerSave } from '../engine/futebol/jogo/save';
import type { SaveFutebol } from '../engine/futebol/jogo/tipos';
import { lerSaveGridiron } from '../engine/gridiron/jogo/save';
import type { SaveGridiron } from '../engine/gridiron/jogo/tipos';

export const ESPACOS = ['auto', 'espaco-1', 'espaco-2', 'espaco-3'] as const;
/** O desafio da semana tem espaço próprio: começar um nunca apaga a carreira. */
export type Espaco = (typeof ESPACOS)[number] | 'desafio';

/** Onde cada save é salvo sozinho. */
const espacoAutomatico = (save: { desafio: string | null }): 'auto' | 'desafio' =>
  save.desafio === null ? 'auto' : 'desafio';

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
  /** Pacote do editor de times, guardado cru e validado na leitura. */
  edicoes: { key: EsporteDasEdicoes; value: { esporte: EsporteDasEdicoes; dados: unknown } };
  /** Carreira e desafio do gridiron, validados na leitura. */
  gridiron: {
    key: 'auto' | 'desafio';
    value: { espaco: 'auto' | 'desafio'; salvoEm: number; dados: unknown };
  };
}

let conexao: Promise<IDBPDatabase<Banco>> | null = null;

/** Sem IndexedDB (navegação privada antiga, testes), o jogo roda sem salvar. */
const banco = (): Promise<IDBPDatabase<Banco>> | null => {
  if (typeof indexedDB === 'undefined') return null;
  conexao ??= openDB<Banco>('prancheta', 3, {
    upgrade: (db, versaoAntiga) => {
      if (versaoAntiga < 1) db.createObjectStore('saves', { keyPath: 'espaco' });
      if (versaoAntiga < 2) db.createObjectStore('edicoes', { keyPath: 'esporte' });
      if (versaoAntiga < 3) db.createObjectStore('gridiron', { keyPath: 'espaco' });
    },
    // Outra aba com versão nova do jogo pediu para atualizar o banco: esta solta a conexão.
    blocking: () => {
      const velha = conexao;
      conexao = null;
      void velha?.then((db) => {
        db.close();
      });
    },
  }).catch((erro: unknown) => {
    // Uma abertura que falhou não fica guardada: a próxima leitura tenta de novo.
    conexao = null;
    throw erro;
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

const ordem = (espaco: Espaco): number => ESPACOS.findIndex((e) => e === espaco);

export const listarSaves = async (): Promise<ResumoDoSave[]> => {
  const db = banco();
  if (db === null) return [];
  const registros = await (await db).getAll('saves');
  return registros
    .map((r) => r.resumo)
    .filter((r) => r.espaco !== 'desafio')
    .sort((a, b) => ordem(a.espaco) - ordem(b.espaco));
};

export const apagarJogo = async (espaco: Espaco): Promise<void> => {
  const db = banco();
  if (db === null) return;
  await (await db).delete('saves', espaco);
};

/** O save cru, para exportar em arquivo. */
export const dadosDoJogo = async (espaco: Espaco): Promise<unknown> => {
  const db = banco();
  if (db === null) return null;
  return (await (await db).get('saves', espaco))?.dados ?? null;
};

/** Salva sozinho a cada passo do jogo, no espaço da carreira ou no do desafio. */
export const salvarAutomatico = (save: SaveFutebol): Promise<void> =>
  salvarJogo(espacoAutomatico(save), save);

/** Importa um save de arquivo: só entra se passar pela validação (e pelas migrações). */
export const importarJogo = async (dados: unknown): Promise<boolean> => {
  const lido = lerSave(dados);
  if (!lido.ok) return false;
  await salvarAutomatico(lido.valor);
  return true;
};

const IDS_DOS_TIMES: Readonly<Record<EsporteDasEdicoes, ReadonlySet<string>>> = {
  futebol: new Set(TIMES_FUTEBOL.map((t) => t.id)),
  gridiron: new Set(TIMES_GRIDIRON.map((t) => t.id)),
};

export const lerEdicoes = async (esporte: EsporteDasEdicoes): Promise<PacoteDeEdicoes> => {
  const db = banco();
  if (db === null) return pacoteVazio(esporte);
  const registro = await (await db).get('edicoes', esporte);
  if (registro === undefined) return pacoteVazio(esporte);
  const lido = lerPacote(registro.dados, IDS_DOS_TIMES);
  return lido.ok && lido.pacote.esporte === esporte ? lido.pacote : pacoteVazio(esporte);
};

export const salvarEdicoes = async (pacote: PacoteDeEdicoes): Promise<void> => {
  const db = banco();
  if (db === null) return;
  await (await db).put('edicoes', { esporte: pacote.esporte, dados: pacote });
};

/** Validação na borda de um pacote vindo de arquivo ou de link; o esporte vem no próprio pacote. */
export const validarPacote = (dados: unknown) => lerPacote(dados, IDS_DOS_TIMES);

/** Apaga saves e edições (Opções, "Apagar dados"). */
export const apagarTudo = async (): Promise<void> => {
  const db = banco();
  if (db === null) return;
  const d = await db;
  await d.clear('saves');
  await d.clear('edicoes');
  await d.clear('gridiron');
};

export const salvarGridiron = async (save: SaveGridiron): Promise<void> => {
  const db = banco();
  if (db === null) return;
  await (
    await db
  ).put('gridiron', { espaco: espacoAutomatico(save), salvoEm: Date.now(), dados: save });
};

export type LeituraGridiron =
  { tipo: 'vazio' } | { tipo: 'ok'; save: SaveGridiron } | { tipo: 'invalido'; erro: string };

/** Lê e valida a carreira (ou o desafio) do gridiron. */
export const lerGridiron = async (
  espaco: 'auto' | 'desafio' = 'auto',
): Promise<LeituraGridiron> => {
  const db = banco();
  if (db === null) return { tipo: 'vazio' };
  const registro = await (await db).get('gridiron', espaco);
  if (registro === undefined) return { tipo: 'vazio' };
  const lido = lerSaveGridiron(registro.dados);
  return lido.ok ? { tipo: 'ok', save: lido.valor } : { tipo: 'invalido', erro: lido.erro };
};

export const dadosDoGridiron = async (): Promise<unknown> => {
  const db = banco();
  if (db === null) return null;
  return (await (await db).get('gridiron', 'auto'))?.dados ?? null;
};

export const importarGridiron = async (dados: unknown): Promise<boolean> => {
  const lido = lerSaveGridiron(dados);
  if (!lido.ok) return false;
  await salvarGridiron(lido.valor);
  return true;
};
