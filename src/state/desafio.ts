import { create } from 'zustand';

export const ESPORTES_DO_DESAFIO = ['futebol', 'gridiron'] as const;
export type EsporteDoDesafio = (typeof ESPORTES_DO_DESAFIO)[number];

/** Melhor nota do aparelho numa semana. */
export type NotaDoDesafio = {
  semana: string;
  esporte: EsporteDoDesafio;
  nota: number;
  clube: string;
};

type Guardado = { nome: string; notas: NotaDoDesafio[] };

const CHAVE = 'prancheta:desafio';
const VAZIO: Guardado = { nome: '', notas: [] };
/** Quantas notas antigas ficam na lista. */
const LIMITE = 12;

const campo = (dados: unknown, chave: string): unknown =>
  typeof dados === 'object' && dados !== null && chave in dados
    ? Reflect.get(dados, chave)
    : undefined;

/** Validação na borda: nota estranha some, o resto fica. */
export const lerNotas = (dados: unknown): Guardado => {
  const nome = campo(dados, 'nome');
  const lista = campo(dados, 'notas');
  const itens: unknown[] = Array.isArray(lista) ? lista : [];
  return {
    nome: typeof nome === 'string' ? nome : '',
    notas: itens.flatMap((x) => {
      const semana = campo(x, 'semana');
      const esporte = ESPORTES_DO_DESAFIO.find((e) => e === campo(x, 'esporte'));
      const nota = campo(x, 'nota');
      const clube = campo(x, 'clube');
      return typeof semana === 'string' &&
        esporte !== undefined &&
        typeof nota === 'number' &&
        typeof clube === 'string'
        ? [{ semana, esporte, nota, clube }]
        : [];
    }),
  };
};

/** Guarda a nota se for a melhor da semana; a lista vem da semana mais nova para a mais antiga. */
export const comNota = (notas: readonly NotaDoDesafio[], nova: NotaDoDesafio): NotaDoDesafio[] => {
  const mesma = (n: NotaDoDesafio): boolean =>
    n.semana === nova.semana && n.esporte === nova.esporte;
  const antes = notas.find(mesma);
  if (antes !== undefined && antes.nota >= nova.nota) return [...notas];
  return [nova, ...notas.filter((n) => !mesma(n))]
    .sort((a, b) => (a.semana < b.semana ? 1 : a.semana > b.semana ? -1 : 0))
    .slice(0, LIMITE);
};

const carregar = (): Guardado => {
  if (typeof localStorage === 'undefined') return VAZIO;
  try {
    const texto = localStorage.getItem(CHAVE);
    return texto === null ? VAZIO : lerNotas(JSON.parse(texto));
  } catch {
    return VAZIO;
  }
};

type EstadoDoDesafio = Guardado & {
  chamar: (nome: string) => void;
  registrar: (nota: NotaDoDesafio) => void;
  apagar: () => void;
};

export const useDesafio = create<EstadoDoDesafio>((set, get) => {
  const guardar = (novo: Guardado): void => {
    set(novo);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(novo));
    } catch {
      // Sem armazenamento (navegação privada): vale só nesta sessão.
    }
  };
  return {
    ...carregar(),
    chamar: (nome) => {
      guardar({ nome, notas: get().notas });
    },
    registrar: (nota) => {
      guardar({ nome: get().nome, notas: comNota(get().notas, nota) });
    },
    apagar: () => {
      guardar(VAZIO);
    },
  };
});
