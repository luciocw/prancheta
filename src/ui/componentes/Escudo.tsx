import { CORES_UNIFORME, type CorUniforme } from '../../data/paleta';
import estilos from './Escudo.module.css';

type Props = { sigla: string; cores: readonly [CorUniforme, CorUniforme]; tamanho?: number };

/** Escudo simples com as duas cores e a sigla. O escudo gerado completo chega na Fase 6. */
export const Escudo = ({ sigla, cores, tamanho = 28 }: Props) => (
  <span
    className={estilos.escudo}
    style={{
      width: tamanho,
      height: tamanho,
      background: `linear-gradient(90deg, ${CORES_UNIFORME[cores[0]]} 50%, ${CORES_UNIFORME[cores[1]]} 50%)`,
      fontSize: tamanho * 0.36,
    }}
    aria-hidden="true"
  >
    <span className={estilos.sigla}>{sigla}</span>
  </span>
);
