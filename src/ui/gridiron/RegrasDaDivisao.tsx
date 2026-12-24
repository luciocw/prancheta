import { useTranslation } from 'react-i18next';
import { ECONOMIA, temTeto } from '../../engine/gridiron/economia';
import type { DefinicaoDivisao } from '../../engine/gridiron/ligas';
import comum from '../componentes/comum.module.css';
import estilos from './Gestao.module.css';
import { chaveDasRegras } from './regras';

/** Como a divisão funciona: jogos, quem se classifica, quem sobe e cai, desempate e elenco. */
export const RegrasDaDivisao = ({ def, aberta }: { def: DefinicaoDivisao; aberta: boolean }) => {
  const { t } = useTranslation();
  const chave = chaveDasRegras(def.liga, def.divisao);
  return (
    <details className={estilos.regras} open={aberta}>
      <summary>{t('gridiron.regras.titulo')}</summary>
      <dl className={estilos.dados}>
        <dt>{t('gridiron.regras.temporada')}</dt>
        <dd>{t(`gridiron.regras.${chave}.temporada`)}</dd>
        <dt>{t('gridiron.tabela.playoffs')}</dt>
        <dd>{t(`gridiron.regras.${chave}.mataMata`)}</dd>
        <dt>{t('gridiron.regras.acesso')}</dt>
        <dd>{t(`gridiron.regras.${chave}.acesso`)}</dd>
        <dt>{t('gridiron.regras.desempate')}</dt>
        <dd>
          {t(
            def.formato.tipo === 'nacional'
              ? 'gridiron.regras.desempateNacional'
              : 'gridiron.regras.desempateSimples',
          )}
        </dd>
        <dt>{t('gridiron.regras.elenco')}</dt>
        <dd>
          {t(temTeto(def.liga) ? 'gridiron.regras.teto' : 'gridiron.regras.limite', {
            n: ECONOMIA.tetoSuave.toLocaleString('pt-BR'),
          })}{' '}
          {def.importados > 0
            ? t('gridiron.regras.importados', { count: def.importados })
            : t('gridiron.regras.semImportados')}
        </dd>
      </dl>
      <p className={comum.suave}>{t('gridiron.regras.carreira')}</p>
    </details>
  );
};
