import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { melhorEscalacao } from '../../engine/gridiron/jogo/mercado';
import type { PosicaoGridiron } from '../../engine/gridiron/tipos';
import { useGridiron } from '../../state/gridiron';
import { DicaDoAuxiliar } from '../componentes/DicaDoAuxiliar';
import comum from '../componentes/comum.module.css';
import { BarraDaFolha } from './BarraDaFolha';
import { useMeuGridiron } from './contexto';
import { FichaGridiron } from './FichaGridiron';
import estilos from './Gestao.module.css';
import { ListaDoElenco } from './ListaDoElenco';

const UNIDADES = [
  { chave: 'gridiron.elenco.ataque', posicoes: ['QB', 'RB', 'WR', 'TE', 'OL'] },
  { chave: 'gridiron.elenco.defesa', posicoes: ['DL', 'LB', 'DB'] },
  { chave: 'gridiron.elenco.especiais', posicoes: ['K', 'P'] },
] as const satisfies readonly { chave: string; posicoes: readonly PosicaoGridiron[] }[];

/** Elenco em três grupos. Tocar num jogador abre a ficha: escalar, renovar, trocar, dispensar. */
export const ElencoGridiron = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const [aberto, setAberto] = useState<string | null>(null);
  const aMao = time.elenco.some((j) => j.escalacao !== 'auto');
  return (
    <div>
      <DicaDoAuxiliar dica="gridiron_elenco" temporada={save.ano} />
      {aberto !== null && (
        <FichaGridiron
          id={aberto}
          aoFechar={() => {
            setAberto(null);
          }}
        />
      )}
      <BarraDaFolha />
      <p className={comum.suave}>{t('gridiron.elenco.explica')}</p>
      <button
        type="button"
        className={`${comum.secundario} ${estilos.melhor}`}
        disabled={!aMao}
        onClick={() => {
          definir(melhorEscalacao(save));
        }}
      >
        {t('gridiron.elenco.melhor')}
      </button>
      {UNIDADES.map((u) => {
        const posicoes: readonly PosicaoGridiron[] = u.posicoes;
        return (
          <section key={u.chave} aria-label={t(u.chave)}>
            <h2 className={comum.rotulo}>{t(u.chave)}</h2>
            <ListaDoElenco
              elenco={time.elenco}
              temporada={save.ano}
              filtro={(j) => posicoes.includes(j.posicao)}
              aoTocar={setAberto}
            />
          </section>
        );
      })}
    </div>
  );
};
