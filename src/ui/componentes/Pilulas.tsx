import comum from './comum.module.css';
import estilos from './Pilulas.module.css';

export type Pilula<T extends string | number> = { valor: T; rotulo: string };

/** Filtro de escolha única em botões-pílula, numa linha que rola de lado se faltar espaço. */
export const Pilulas = <T extends string | number>({
  legenda,
  opcoes,
  valor,
  aoMudar,
}: {
  legenda: string;
  opcoes: readonly Pilula<T>[];
  valor: T;
  aoMudar: (v: T) => void;
}) => (
  <div className={estilos.linha} role="group" aria-label={legenda}>
    <span className={comum.rotulo}>{legenda}</span>
    {opcoes.map((o) => (
      <button
        key={o.valor}
        type="button"
        className={estilos.pilula}
        aria-pressed={valor === o.valor}
        onClick={() => {
          aoMudar(o.valor);
        }}
      >
        {o.rotulo}
      </button>
    ))}
  </div>
);
