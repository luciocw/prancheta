import { useTranslation } from 'react-i18next';
import type { PaisFutebol } from '../../data/tipos';

const DIVISOES_BR = {
  1: 'divisao.BR.1',
  2: 'divisao.BR.2',
  3: 'divisao.BR.3',
  4: 'divisao.BR.4',
} as const;

const ehDivisaoBR = (d: number): d is keyof typeof DIVISOES_BR =>
  d === 1 || d === 2 || d === 3 || d === 4;

/** Nome da divisão no país ("Série D"); outros países chegam na Fase 5. */
export const useNomeDaDivisao = (): ((pais: PaisFutebol, divisao: number) => string) => {
  const { t } = useTranslation();
  return (pais, divisao) =>
    pais === 'BR' && ehDivisaoBR(divisao)
      ? t(DIVISOES_BR[divisao])
      : t('divisao.generica', { n: divisao });
};

export const NomeDaDivisao = ({ pais, divisao }: { pais: PaisFutebol; divisao: number }) => {
  const nome = useNomeDaDivisao();
  return <>{nome(pais, divisao)}</>;
};
