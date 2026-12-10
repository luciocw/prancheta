import type { Rng } from '../core/rng';
import { PLANO_PADRAO, type PlanoDeJogo, type Unidades } from './tipos';

/** A IA segue a própria regra em 70% dos jogos (doc 04, seção 4, "Quanto vale o plano de jogo"). */
export const FIDELIDADE_IA = 0.7;

/**
 * Plano da IA: ataca pelo ponto forte do próprio elenco e fecha o ponto forte do adversário,
 * quando a diferença entre passe e corrida passa de 4.
 */
export const planoDaIA = (rng: Rng, meu: Unidades, dele: Unidades): PlanoDeJogo => {
  if (!rng.chance(FIDELIDADE_IA)) return PLANO_PADRAO;
  const d = meu.passe - meu.corrida;
  const e = dele.passe - dele.corrida;
  return {
    ...PLANO_PADRAO,
    ataque: d > 4 ? 'aereo' : d < -4 ? 'terrestre' : 'equilibrado',
    defesa: e > 4 ? 'fecharPasse' : e < -4 ? 'fecharCorrida' : 'equilibrada',
  };
};
