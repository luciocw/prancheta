import estilos from './LinhasDeCampo.module.css';

/** Linhas de campo em giz, a 10% (doc 05, seção 11: tela de abertura). */
export const LinhasDeCampo = () => (
  <svg
    className={estilos.linhas}
    viewBox="0 0 390 844"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="24" y="24" width="342" height="796" />
      <line x1="24" y1="422" x2="366" y2="422" />
      <circle cx="195" cy="422" r="58" />
      <rect x="95" y="24" width="200" height="110" />
      <rect x="145" y="24" width="100" height="40" />
      <rect x="95" y="710" width="200" height="110" />
      <rect x="145" y="780" width="100" height="40" />
      <path d="M150 134 A58 58 0 0 0 240 134" />
      <path d="M150 710 A58 58 0 0 1 240 710" />
    </g>
  </svg>
);
