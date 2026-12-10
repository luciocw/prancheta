import { clubeDoTecnico, ligaDoClube } from '../../engine/futebol/jogo/consultas';
import type {
  ClubeFutebol,
  CompeticaoLiga,
  SaveFutebol,
  TecnicoFutebol,
} from '../../engine/futebol/jogo/tipos';
import { useJogo } from '../../state/jogo';

export type MeuJogo = {
  save: SaveFutebol;
  tecnico: TecnicoFutebol;
  clube: ClubeFutebol;
  liga: CompeticaoLiga;
};

export const meuJogoDe = (save: SaveFutebol | null): MeuJogo | null => {
  if (save === null) return null;
  // O técnico com o aparelho na mão (vários técnicos se revezam no mesmo aparelho).
  const tecnico = save.tecnicos[save.vez];
  const clube = clubeDoTecnico(save, save.vez);
  if (tecnico === undefined || clube === undefined) return null;
  const liga = ligaDoClube(save, clube);
  if (liga === undefined) return null;
  return { save, tecnico, clube, liga };
};

/** Telas do jogo só aparecem dentro da Guarda, que garante o save carregado. */
export const useMeuJogo = (): MeuJogo => {
  const save = useJogo((s) => s.save);
  const meu = meuJogoDe(save);
  if (meu === null) throw new Error('Tela do jogo aberta sem jogo carregado.');
  return meu;
};

/** Para telas que funcionam também com o técnico da vez sem clube (convites, passe o aparelho). */
export const useSave = (): SaveFutebol => {
  const save = useJogo((s) => s.save);
  if (save === null) throw new Error('Tela do jogo aberta sem jogo carregado.');
  return save;
};
