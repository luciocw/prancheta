import { useTranslation } from 'react-i18next';
import comum from './comum.module.css';
import estilos from './Escolha.module.css';

/** Botões de escolha única (segmentado), com legenda. */
export type Opcao<T extends string> = { valor: T; rotulo: string; emBreve?: boolean };

export const Escolha = <T extends string>({
  legenda,
  opcoes,
  valor,
  aoMudar,
}: {
  legenda: string;
  opcoes: readonly Opcao<T>[];
  valor: T;
  aoMudar: (v: T) => void;
}) => {
  const { t } = useTranslation();
  return (
    <fieldset className={estilos.grupo}>
      <legend className={comum.rotulo}>{legenda}</legend>
      <div className={estilos.opcoes}>
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            className={comum.secundario}
            aria-pressed={valor === o.valor}
            disabled={o.emBreve === true}
            onClick={() => {
              aoMudar(o.valor);
            }}
          >
            {o.rotulo}
            {o.emBreve === true && (
              <small className={estilos.emBreve}>{t('abertura.emBreve')}</small>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
};
