import { useTranslation } from 'react-i18next';
import comum from '../componentes/comum.module.css';

/** Aba Mercado do gridiron, ainda sem negócios: o auxiliar cuida do elenco na entressafra. */
export const MercadoGridiron = () => {
  const { t } = useTranslation();
  return (
    <div className={comum.pilha}>
      <h2 className={comum.rotulo}>{t('abas.mercado')}</h2>
      <p>{t('gridiron.mercado.emBreve')}</p>
      <p className={comum.suave}>{t('gridiron.clube.automatico')}</p>
    </div>
  );
};
