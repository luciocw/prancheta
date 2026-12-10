import { useTranslation } from 'react-i18next';
import comum from '../../componentes/comum.module.css';

/** Mercado chega na Fase 3 (gestão). */
export const Mercado = () => {
  const { t } = useTranslation();
  return (
    <section className={comum.cartao}>
      <h2 className={comum.titulo}>{t('abas.mercado')}</h2>
      <p className={comum.suave}>{t('mercado.emBreve')}</p>
    </section>
  );
};
