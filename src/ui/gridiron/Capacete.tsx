import { CORES_UNIFORME, type CorUniforme } from '../../data/paleta';

type Props = {
  cores: readonly [CorUniforme, CorUniforme];
  tamanho?: number;
  /** Texto para o leitor de tela. Sem ele, o capacete é decorativo (o nome já está ao lado). */
  rotulo?: string;
};

/** Capacete gerado a partir das duas cores do time: casco na primeira, faixa e grade na segunda. */
export const Capacete = ({ cores, tamanho = 24, rotulo }: Props) => {
  const casco = CORES_UNIFORME[cores[0]];
  const detalhe = CORES_UNIFORME[cores[1]];
  return (
    <svg
      viewBox="0 0 100 80"
      width={tamanho}
      height={(tamanho * 80) / 100}
      role={rotulo === undefined ? undefined : 'img'}
      aria-label={rotulo}
      aria-hidden={rotulo === undefined ? true : undefined}
      style={{ flex: 'none' }}
    >
      <path
        d="M14 52 C10 24 32 6 56 6 C80 6 94 24 92 46 L92 58 L60 58 L54 70 L22 70 C16 66 14 60 14 52 Z"
        fill={casco}
        stroke="#1B1B1F"
        strokeWidth={3}
      />
      <path d="M50 7 C66 8 80 18 86 32" fill="none" stroke={detalhe} strokeWidth={7} />
      <circle cx={40} cy={44} r={6} fill="#1B1B1F" opacity={0.75} />
      <path
        d="M78 52 H98 M78 62 H96 M86 46 V70 M78 46 V70"
        fill="none"
        stroke={detalhe}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </svg>
  );
};
