import { useTranslation } from 'react-i18next';
import { frase } from '../../i18n/frases';
import { useDicas, type Dica } from '../../state/dicas';
import comum from './comum.module.css';
import estilos from './DicaDoAuxiliar.module.css';

/** Uma dica curta do auxiliar no lugar certo, só na primeira temporada e até ser lida. */
export const DicaDoAuxiliar = ({ dica, temporada }: { dica: Dica; temporada: number }) => {
  const { t } = useTranslation();
  const lida = useDicas((d) => d.lidas.includes(dica));
  const ler = useDicas((d) => d.ler);
  if (lida || temporada !== 1) return null;
  return (
    <aside className={estilos.dica} aria-label={t('dica.rotulo')}>
      <p>
        <span aria-hidden="true">✎ </span>
        {frase(`auxiliar.${dica}`, '0')}
      </p>
      <button
        type="button"
        className={comum.secundario}
        onClick={() => {
          ler(dica);
        }}
      >
        {t('dica.entendi')}
      </button>
    </aside>
  );
};
