import { useTranslation } from 'react-i18next';
import type { Desfecho } from '../../engine/futebol/jogo/consultas';
import estilos from './comum.module.css';

/** Últimos resultados: letra e cor, para a cor nunca ser o único sinal. */
export const Bolinhas = ({ resultados }: { resultados: readonly Desfecho[] }) => {
  const { t } = useTranslation();
  if (resultados.length === 0)
    return <span className={estilos.suave}>{t('escritorio.semJogos')}</span>;
  return (
    <span
      className={estilos.bolinhas}
      aria-label={resultados.map((r) => t(`resultado.${r}`)).join(', ')}
    >
      {resultados.map((r, i) => (
        <span key={i} className={`${estilos.bolinha} ${estilos[r] ?? ''}`} aria-hidden="true">
          {t(`resultado.letra${r}`)}
        </span>
      ))}
    </span>
  );
};

export const BarraDeCondicao = ({ condicao }: { condicao: number }) => {
  const { t } = useTranslation();
  const nivel = condicao >= 80 ? 'alto' : condicao >= 60 ? 'medio' : 'baixo';
  return (
    <span
      className={estilos.barra}
      data-nivel={nivel}
      role="img"
      aria-label={t('elenco.condicao', { valor: condicao })}
    >
      <span style={{ width: `${condicao}%` }} />
    </span>
  );
};
