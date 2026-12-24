import { useTranslation } from 'react-i18next';
import { situacaoDoElenco } from '../../engine/gridiron/jogo/mercado';
import comum from '../componentes/comum.module.css';
import { useMeuGridiron } from './contexto';
import estilos from './Gestao.module.css';
import { milhoes } from './nomes';

/** Fixa no alto de Elenco e Mercado: espaço na folha, vagas no elenco e de importados. */
export const BarraDaFolha = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const s = situacaoDoElenco(save, time);
  return (
    <dl className={estilos.folha} aria-label={t('gridiron.gestao.barra')}>
      <div>
        <dt>{t('gridiron.gestao.espaco')}</dt>
        <dd className={`${comum.numero} ${s.espaco < 0 ? comum.aviso : ''}`}>
          {milhoes(s.espaco)}
        </dd>
      </div>
      <div>
        <dt>{t('gridiron.gestao.jogadores')}</dt>
        <dd className={comum.numero}>
          {t('gridiron.gestao.de', { n: s.elenco, total: s.maximo })}
        </dd>
      </div>
      <div>
        {s.vagasImportados > 0 && (
          <>
            <dt>{t('gridiron.gestao.importados')}</dt>
            <dd className={comum.numero}>
              {t('gridiron.gestao.de', { n: s.importados, total: s.vagasImportados })}
            </dd>
          </>
        )}
      </div>
    </dl>
  );
};
