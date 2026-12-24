import { useTranslation } from 'react-i18next';
import type { Permissao } from '../../engine/gridiron/jogo/mercado';
import { milhoes } from './nomes';

/** Por que o botão está desligado, em uma frase; null quando pode. */
export const useRecusa = (): ((p: Permissao) => string | null) => {
  const { t } = useTranslation();
  return (p) =>
    p.ok
      ? null
      : p.motivo === 'folha'
        ? t('gridiron.gestao.recusa.folha', { falta: milhoes(p.falta) })
        : t(`gridiron.gestao.recusa.${p.motivo}`);
};
