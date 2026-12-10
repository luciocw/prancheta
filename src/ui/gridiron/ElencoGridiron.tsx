import { useTranslation } from 'react-i18next';
import type { PosicaoGridiron } from '../../engine/gridiron/tipos';
import comum from '../componentes/comum.module.css';
import { useMeuGridiron } from './contexto';
import { ListaDoElenco } from './ListaDoElenco';

const UNIDADES = [
  { chave: 'gridiron.elenco.ataque', posicoes: ['QB', 'RB', 'WR', 'TE', 'OL'] },
  { chave: 'gridiron.elenco.defesa', posicoes: ['DL', 'LB', 'DB'] },
  { chave: 'gridiron.elenco.especiais', posicoes: ['K', 'P'] },
] as const satisfies readonly { chave: string; posicoes: readonly PosicaoGridiron[] }[];

/** Elenco do gridiron em três grupos; os titulares (em negrito) são escolhidos sozinhos. */
export const ElencoGridiron = () => {
  const { t } = useTranslation();
  const { time } = useMeuGridiron();
  return (
    <div>
      <p className={comum.suave}>{t('gridiron.elenco.explica')}</p>
      {UNIDADES.map((u) => {
        const posicoes: readonly PosicaoGridiron[] = u.posicoes;
        return (
          <section key={u.chave} aria-label={t(u.chave)}>
            <h2 className={comum.rotulo}>{t(u.chave)}</h2>
            <ListaDoElenco elenco={time.elenco.filter((j) => posicoes.includes(j.posicao))} />
          </section>
        );
      })}
    </div>
  );
};
