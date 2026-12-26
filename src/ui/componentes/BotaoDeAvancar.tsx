import { useTranslation } from 'react-i18next';
import comum from './comum.module.css';

/** Botão que dispara uma conta demorada: enquanto ela roda, diz o que está acontecendo. */
export const BotaoDeAvancar = ({
  ocupado,
  aguarde,
  aoTocar,
  secundario = false,
  children,
}: {
  ocupado: boolean;
  aguarde: 'temporada' | 'semana' | 'escolhas';
  aoTocar: () => void;
  secundario?: boolean;
  children: string;
}) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={secundario ? comum.secundario : comum.principal}
      disabled={ocupado}
      aria-busy={ocupado}
      onClick={aoTocar}
    >
      {ocupado ? t(`aguarde.${aguarde}`) : children}
    </button>
  );
};
