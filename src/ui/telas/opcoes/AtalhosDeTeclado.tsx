import { useTranslation } from 'react-i18next';
import {
  ACOES_DA_RODADA,
  ACOES_DO_MENU,
  ATALHOS_PADRAO,
  LETRAS,
  trocarTecla,
  type AcaoDeAtalho,
} from '../../../state/atalhos';
import { usePreferencias } from '../../../state/preferencias';
import comum from '../../componentes/comum.module.css';
import estilos from './Opcoes.module.css';

const GRUPOS: readonly { chave: 'menu' | 'rodada'; acoes: readonly AcaoDeAtalho[] }[] = [
  { chave: 'menu', acoes: ACOES_DO_MENU },
  { chave: 'rodada', acoes: ACOES_DA_RODADA },
];

/** A letra de cada atalho. Só aparece no desktop, onde as letras valem. */
export const AtalhosDeTeclado = () => {
  const { t } = useTranslation();
  const atalhos = usePreferencias((p) => p.atalhos);
  const mudar = usePreferencias((p) => p.mudar);
  return (
    <section
      className={`${comum.cartao} ${estilos.secao} ${estilos.atalhos}`}
      aria-labelledby="opcoes-atalhos"
    >
      <h2 id="opcoes-atalhos" className={comum.rotulo}>
        {t('teclado.titulo')}
      </h2>
      <p className={comum.suave}>{t('teclado.explica')}</p>
      {GRUPOS.map((g) => (
        <fieldset key={g.chave} className={estilos.teclas}>
          <legend className={comum.rotulo}>{t(`teclado.grupo.${g.chave}`)}</legend>
          {g.acoes.map((acao) => (
            <label key={acao}>
              <span>{t(`teclado.acao.${acao}`)}</span>
              <select
                className={comum.secundario}
                value={atalhos[acao]}
                onChange={(e) => {
                  mudar({ atalhos: trocarTecla(atalhos, acao, e.target.value) });
                }}
              >
                {LETRAS.map((l) => (
                  <option key={l} value={l}>
                    {l.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </fieldset>
      ))}
      <button
        type="button"
        className={comum.secundario}
        onClick={() => {
          mudar({ atalhos: ATALHOS_PADRAO });
        }}
      >
        {t('teclado.padrao')}
      </button>
    </section>
  );
};
