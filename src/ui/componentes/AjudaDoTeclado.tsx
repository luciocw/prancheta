import { useTranslation } from 'react-i18next';
import comum from './comum.module.css';
import estilos from './AjudaDoTeclado.module.css';

export type Atalho = { tecla: string; texto: string };

/** Lista dos atalhos de teclado, aberta com "?" e fechada com Esc ou com o botão. */
export const AjudaDoTeclado = ({
  atalhos,
  aoFechar,
}: {
  atalhos: readonly Atalho[];
  aoFechar: () => void;
}) => {
  const { t } = useTranslation();
  return (
    <div className={estilos.fundo} role="dialog" aria-modal="true" aria-labelledby="ajuda-teclado">
      <div className={comum.cartao}>
        <h2 id="ajuda-teclado" className={comum.rotulo}>
          {t('teclado.titulo')}
        </h2>
        <dl className={estilos.lista}>
          {atalhos.map((a) => (
            <div key={a.tecla}>
              <dt>
                <kbd>{a.tecla}</kbd>
              </dt>
              <dd>{a.texto}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className={comum.secundario} onClick={aoFechar} autoFocus>
          {t('teclado.fechar')}
        </button>
      </div>
    </div>
  );
};
