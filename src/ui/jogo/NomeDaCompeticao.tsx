import { useTranslation } from 'react-i18next';
import type { CompeticaoCopa, FaseDeCopa, SaveFutebol } from '../../engine/futebol/jogo/tipos';
import { useNomeDaDivisao } from './NomeDaDivisao';

/** Nome da fase pelo número de clubes: final, semifinal, quartas, oitavas ou "3ª fase". */
export const useNomeDaFase = (): ((fase: FaseDeCopa, indice: number) => string) => {
  const { t } = useTranslation();
  return (fase, indice) => {
    if (fase.preliminar) return t('copa.fase.preliminar');
    if (fase.clubes === 2) return t('copa.fase.final');
    if (fase.clubes === 4) return t('copa.fase.semifinal');
    if (fase.clubes === 8) return t('copa.fase.quartas');
    if (fase.clubes === 16) return t('copa.fase.oitavas');
    return t('copa.fase.enesima', { n: indice + 1 });
  };
};

export const useNomeDaCopa = (): ((copa: CompeticaoCopa) => string) => {
  const { t } = useTranslation();
  return (copa) => {
    const nome = t(`copa.nome.${copa.copa}`);
    return copa.pais === null
      ? nome
      : t('copa.comPais', { copa: nome, pais: t(`pais.${copa.pais}`) });
  };
};

/** Nome da competição e da etapa: "Série B · Rodada 3" ou "Copa Nacional · Brasil · Quartas de final (ida)". */
export const useNomeDaCompeticao = (): ((
  save: SaveFutebol,
  competicaoId: string,
  rodada: number,
) => string) => {
  const { t } = useTranslation();
  const nomeDaDivisao = useNomeDaDivisao();
  const nomeDaCopa = useNomeDaCopa();
  const nomeDaFase = useNomeDaFase();
  return (save, competicaoId, rodada) => {
    const liga = save.competicoes[competicaoId];
    if (liga !== undefined)
      return `${nomeDaDivisao(liga.piramide, liga.divisao)} · ${t('rodada.rodada', { n: rodada + 1 })}`;
    const copa = save.copas[competicaoId];
    if (copa === undefined) return '';
    const etapa = copa.etapas[rodada];
    if (etapa === undefined) return nomeDaCopa(copa);
    if (etapa.tipo === 'grupo')
      return `${nomeDaCopa(copa)} · ${t('copa.fase.grupos')} · ${t('rodada.rodada', { n: etapa.rodada + 1 })}`;
    const fase = copa.fases[etapa.fase];
    if (fase === undefined) return nomeDaCopa(copa);
    const nomeFase = nomeDaFase(fase, etapa.fase);
    const jogo = fase.idaEVolta ? ` (${etapa.jogo === 0 ? t('copa.ida') : t('copa.volta')})` : '';
    return `${nomeDaCopa(copa)} · ${nomeFase}${jogo}`;
  };
};
