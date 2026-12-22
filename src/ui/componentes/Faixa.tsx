import type { CorUniforme } from '../../data/paleta';
import { pintura } from '../jogo/pintura';
import estilos from './Faixa.module.css';

type Props = {
  time: { nome: string; cores: readonly [CorUniforme, CorUniforme] } | undefined;
  /** Mandante: nome encostado no placar, à direita. */
  direita?: boolean;
  tamanho?: 'pequena' | 'media' | 'grande';
};

/** O nome do time pintado nas cores do clube (doc 05, seção 6). */
export const Faixa = ({ time, direita = false, tamanho = 'media' }: Props) => {
  if (time === undefined) return null;
  return (
    <span
      className={[estilos.faixa, estilos[tamanho], direita ? estilos.direita : '']
        .filter(Boolean)
        .join(' ')}
      style={pintura(time.cores)}
      title={time.nome}
    >
      {time.nome}
    </span>
  );
};
