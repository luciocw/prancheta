import { useTranslation } from 'react-i18next';
import type { LigaGridiron } from '../../data/tipos';
import { dinheiro } from '../jogo/dinheiro';

/** Nome da divisão: "Grande Liga Brasileira D3", "Liga Alemã 2", "Liga Nacional". */
export const useNomeDaLiga = (): ((liga: LigaGridiron, divisao: number) => string) => {
  const { t } = useTranslation();
  return (liga, divisao) => {
    if (liga === 'BR') return t('gridiron.divisaoBR', { n: divisao });
    const nome = t(`gridiron.liga.${liga}`);
    return divisao > 1 ? t('gridiron.divisao', { liga: nome, n: divisao }) : nome;
  };
};

/** Valores do gridiron vêm em milhões por temporada. */
export const milhoes = (valor: number): string => dinheiro(valor * 1_000_000);
