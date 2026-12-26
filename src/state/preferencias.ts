import { create } from 'zustand';
import { ATALHOS_PADRAO, lerAtalhos, type Atalhos } from './atalhos';

export const TEMAS = ['auto', 'claro', 'escuro'] as const;
export type Tema = (typeof TEMAS)[number];

export const VELOCIDADES_PADRAO = [1, 2, 4] as const;
export type VelocidadePadrao = (typeof VELOCIDADES_PADRAO)[number];

export type Preferencias = {
  tema: Tema;
  /** Desligado por padrão (doc 05, seção 9). */
  som: boolean;
  velocidade: VelocidadePadrao;
  /** Desliga piscadas e viradas de placar, além da preferência do sistema. */
  menosMovimento: boolean;
  /** A letra de cada atalho de teclado. */
  atalhos: Atalhos;
};

const PADRAO: Preferencias = {
  tema: 'auto',
  som: false,
  velocidade: 4,
  menosMovimento: false,
  atalhos: ATALHOS_PADRAO,
};
const CHAVE = 'prancheta:preferencias';

const ehTema = (x: unknown): x is Tema => TEMAS.some((t) => t === x);
const ehVelocidade = (x: unknown): x is VelocidadePadrao => VELOCIDADES_PADRAO.some((v) => v === x);

/** Validação na borda: o que vier estranho do armazenamento volta ao padrão. */
export const lerPreferencias = (dados: unknown): Preferencias => {
  if (typeof dados !== 'object' || dados === null) return PADRAO;
  const campo = (k: string): unknown => (k in dados ? Reflect.get(dados, k) : undefined);
  const tema = campo('tema');
  const som = campo('som');
  const velocidade = campo('velocidade');
  const menos = campo('menosMovimento');
  return {
    tema: ehTema(tema) ? tema : PADRAO.tema,
    som: typeof som === 'boolean' ? som : PADRAO.som,
    velocidade: ehVelocidade(velocidade) ? velocidade : PADRAO.velocidade,
    menosMovimento: typeof menos === 'boolean' ? menos : PADRAO.menosMovimento,
    atalhos: lerAtalhos(campo('atalhos')),
  };
};

const carregar = (): Preferencias => {
  if (typeof localStorage === 'undefined') return PADRAO;
  try {
    const texto = localStorage.getItem(CHAVE);
    return texto === null ? PADRAO : lerPreferencias(JSON.parse(texto));
  } catch {
    return PADRAO;
  }
};

/** Tema e movimento ficam como atributos na raiz do documento; o CSS faz o resto. */
const aplicar = (p: Preferencias): void => {
  if (typeof document === 'undefined') return;
  const raiz = document.documentElement;
  if (p.tema === 'auto') delete raiz.dataset.tema;
  else raiz.dataset.tema = p.tema;
  if (p.menosMovimento) raiz.dataset.movimento = 'reduzido';
  else delete raiz.dataset.movimento;
};

type EstadoDasPreferencias = Preferencias & {
  mudar: (parcial: Partial<Preferencias>) => void;
};

export const usePreferencias = create<EstadoDasPreferencias>((set, get) => {
  const iniciais = carregar();
  aplicar(iniciais);
  return {
    ...iniciais,
    mudar: (parcial) => {
      const atual = get();
      const novas: Preferencias = {
        tema: parcial.tema ?? atual.tema,
        som: parcial.som ?? atual.som,
        velocidade: parcial.velocidade ?? atual.velocidade,
        menosMovimento: parcial.menosMovimento ?? atual.menosMovimento,
        atalhos: parcial.atalhos ?? atual.atalhos,
      };
      set(novas);
      aplicar(novas);
      try {
        localStorage.setItem(CHAVE, JSON.stringify(novas));
      } catch {
        // Sem armazenamento (navegação privada): vale só nesta sessão.
      }
    },
  };
});

/** Para quem precisa saber fora do React (o som da rodada). */
export const movimentoReduzido = (): boolean =>
  usePreferencias.getState().menosMovimento ||
  (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
