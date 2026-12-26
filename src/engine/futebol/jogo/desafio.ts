import { sementeDoDesafio } from '../../core/desafio';
import { fimDasLigas } from './temporada';
import { ID_HUMANO, novoJogo } from './novo';
import type { SaveFutebol } from './tipos';

/**
 * Desafio da semana no futebol (doc 02, seção 7): uma temporada rápida do Modo Clássico, com o
 * mesmo clube da última divisão e a mesma sorte para todos. Não usa as edições do aparelho.
 */
export const novoDesafio = (semana: string, nome: string): SaveFutebol =>
  novoJogo({
    semente: sementeDoDesafio(semana, 'futebol'),
    tecnicos: [{ nome, inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'classico', divisoes: 4, continental: false },
    duracao: 'curta',
    desafio: semana,
  });

/**
 * Nota do desafio: os pontos da liga, 10 para quem sobe e mais 10 para o campeão. Quem foi
 * demitido no caminho fica com zero. Antes do fim, não há nota.
 */
export const notaDoDesafio = (save: SaveFutebol): number | null => {
  const t = save.tecnicos[ID_HUMANO];
  if (t === undefined || (save.situacao === 'emAndamento' && t.demissoes === 0)) return null;
  if (t.demissoes > 0) return 0;
  const f = fimDasLigas(save).find((x) => x.liga.clubes.includes(t.clubeId ?? ''));
  const posicao = f?.tabela.findIndex((l) => l.clubeId === t.clubeId) ?? -1;
  const pontos = f?.tabela[posicao]?.pontos ?? 0;
  return pontos + (f?.sobem.includes(t.clubeId ?? '') === true ? 10 : 0) + (posicao === 0 ? 10 : 0);
};
