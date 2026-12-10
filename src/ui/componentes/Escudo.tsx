import { useId } from 'react';
import { CORES_UNIFORME, type CorUniforme, type PadraoEscudo } from '../../data/paleta';
import type { Escudo as DadosDoEscudo } from '../../data/tipos';
import estilos from './Escudo.module.css';

type Props = {
  sigla: string;
  cores: readonly [CorUniforme, CorUniforme];
  escudo: DadosDoEscudo;
  tamanho?: number;
  /** Texto para o leitor de tela. Sem ele, o escudo é decorativo (o nome já está ao lado). */
  rotulo?: string;
};

/** Contornos num quadro de 100 × 100 (doc 05, seção 6). */
const FORMAS: Record<DadosDoEscudo['formato'], string> = {
  redondo: 'M50 4 A46 46 0 1 1 49.99 4 Z',
  classico: 'M8 8 H92 V48 C92 72 74 86 50 96 C26 86 8 72 8 48 Z',
  suico: 'M8 10 L50 4 L92 10 V58 C92 78 72 88 50 96 C28 88 8 78 8 58 Z',
  losango: 'M50 3 L95 50 L50 97 L5 50 Z',
  hexagono: 'M50 3 L91 26 V74 L50 97 L9 74 V26 Z',
  flamula: 'M10 6 H90 V38 L50 97 L10 38 Z',
};

const Padrao = ({ padrao, cor, forma }: { padrao: PadraoEscudo; cor: string; forma: string }) => {
  switch (padrao) {
    case 'liso':
      return null;
    case 'listrasVerticais':
      return (
        <>
          {[17, 44, 71].map((x) => (
            <rect key={x} x={x} y={0} width={12} height={100} fill={cor} />
          ))}
        </>
      );
    case 'listrasHorizontais':
      return (
        <>
          {[17, 44, 71].map((y) => (
            <rect key={y} x={0} y={y} width={100} height={12} fill={cor} />
          ))}
        </>
      );
    case 'faixaDiagonal':
      return <polygon points="0,78 78,0 100,0 100,22 22,100 0,100" fill={cor} />;
    case 'metades':
      return <rect x={50} y={0} width={50} height={100} fill={cor} />;
    case 'quartos':
      return (
        <>
          <rect x={50} y={0} width={50} height={50} fill={cor} />
          <rect x={0} y={50} width={50} height={50} fill={cor} />
        </>
      );
    case 'faixaCentral':
      return <rect x={36} y={0} width={28} height={100} fill={cor} />;
    case 'bordaGrossa':
      return <path d={forma} fill="none" stroke={cor} strokeWidth={18} />;
  }
};

/** Luminância relativa (WCAG) de uma cor #rrggbb. */
const luminancia = (hex: string): number => {
  const canal = (i: number): number => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
};

/**
 * Escudo gerado: formato, padrão e duas cores da paleta, com a sigla no miolo (doc 05, seção 6).
 * Usa as cores dos uniformes, que não mudam com o tema.
 */
export const Escudo = ({ sigla, cores, escudo, tamanho = 28, rotulo }: Props) => {
  const id = useId();
  const cor1 = CORES_UNIFORME[cores[0]];
  const cor2 = CORES_UNIFORME[cores[1]];
  const forma = FORMAS[escudo.formato];
  const claro = CORES_UNIFORME.branco;
  const escuro = CORES_UNIFORME.preto;
  // A sigla fica sobre a cor 1 com contorno da cor 1: legível em qualquer padrão.
  const texto = luminancia(cor1) > 0.3 ? escuro : claro;
  const acessivel =
    rotulo === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': rotulo };
  return (
    <svg
      className={estilos.escudo}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 100 100"
      {...acessivel}
    >
      <defs>
        <clipPath id={`${id}-forma`}>
          <path d={forma} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-forma)`}>
        <rect width={100} height={100} fill={cor1} />
        <Padrao padrao={escudo.padrao} cor={cor2} forma={forma} />
      </g>
      <path d={forma} fill="none" stroke={escuro} strokeWidth={4} strokeLinejoin="round" />
      <text
        className={estilos.sigla}
        x={50}
        y={escudo.formato === 'flamula' ? 46 : 60}
        textAnchor="middle"
        fontSize={sigla.length > 3 ? 24 : 30}
        fill={texto}
        stroke={cor1}
        strokeWidth={6}
        paintOrder="stroke"
        strokeLinejoin="round"
      >
        {sigla}
      </text>
    </svg>
  );
};
