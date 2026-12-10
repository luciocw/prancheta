import { useTranslation } from 'react-i18next';
import type { Piramide } from '../../engine/futebol/jogo/tipos';

const DIVISOES_BR = {
  1: 'divisao.BR.1',
  2: 'divisao.BR.2',
  3: 'divisao.BR.3',
  4: 'divisao.BR.4',
} as const;

const ORDINAIS = {
  1: 'divisao.ordinal.1',
  2: 'divisao.ordinal.2',
  3: 'divisao.ordinal.3',
  4: 'divisao.ordinal.4',
  5: 'divisao.ordinal.5',
  6: 'divisao.ordinal.6',
  7: 'divisao.ordinal.7',
  8: 'divisao.ordinal.8',
} as const;

const ehDivisaoBR = (d: number): d is keyof typeof DIVISOES_BR => d >= 1 && d <= 4;
const ehOrdinal = (d: number): d is keyof typeof ORDINAIS => d >= 1 && d <= 8;

/** Nome da divisão: "Série D" no Brasil, "Primeira Divisão · Inglaterra" nos outros países. */
export const useNomeDaDivisao = (): ((piramide: Piramide, divisao: number) => string) => {
  const { t } = useTranslation();
  return (piramide, divisao) => {
    if (piramide === 'BR' && ehDivisaoBR(divisao)) return t(DIVISOES_BR[divisao]);
    const nome = ehOrdinal(divisao) ? t(ORDINAIS[divisao]) : t('divisao.generica', { n: divisao });
    return piramide === 'CLASSICO'
      ? nome
      : t('divisao.comPais', { divisao: nome, pais: t(`pais.${piramide}`) });
  };
};

export const NomeDaDivisao = ({ piramide, divisao }: { piramide: Piramide; divisao: number }) => {
  const nome = useNomeDaDivisao();
  return <>{nome(piramide, divisao)}</>;
};
