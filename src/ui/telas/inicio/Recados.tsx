import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import estilos from './Inicio.module.css';

/** Um recado com ação: o texto, o que fazer ("ver", "trocar") e a tela que resolve. */
export type Recado = {
  texto: string;
  para: string;
  icone: string;
  acao: string;
  aoTocar?: () => void;
};

/** Até três recados, só quando há (lesão, proposta, convite, dica do auxiliar). */
export const CartaoDeRecados = ({ recados }: { recados: readonly Recado[] }) => {
  const { t } = useTranslation();
  if (recados.length === 0) return null;
  return (
    <section className={`${estilos.cartao} ${estilos.largo}`} aria-labelledby="inicio-recados">
      <h3 id="inicio-recados" className={estilos.topo}>
        {t('escritorio.recados')}
      </h3>
      <ul className={estilos.recados}>
        {recados.slice(0, 3).map((r) => (
          <li key={r.texto}>
            <Link to={r.para} className={estilos.recado} onClick={r.aoTocar}>
              <span aria-hidden="true">{r.icone}</span>
              <span>{r.texto}</span>
              <strong>{r.acao} ›</strong>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
