/** Os atalhos que o jogador pode trocar (Opções). Os fixos são 1, 2, 4, Espaço, Enter, Esc e "?". */
export const ACOES_DO_MENU = [
  'mesa',
  'elenco',
  'plano',
  'tabela',
  'mercado',
  'clube',
  'jogar',
  'opcoes',
] as const;
export const ACOES_DA_RODADA = ['pular', 'tempo'] as const;

type AcaoDoMenu = (typeof ACOES_DO_MENU)[number];
type AcaoDaRodada = (typeof ACOES_DA_RODADA)[number];
export type AcaoDeAtalho = AcaoDoMenu | AcaoDaRodada;
export type Atalhos = Readonly<Record<AcaoDeAtalho, string>>;

export const ATALHOS_PADRAO: Atalhos = {
  mesa: 'q',
  elenco: 'e',
  plano: 'p',
  tabela: 't',
  mercado: 'm',
  clube: 'c',
  jogar: 'j',
  opcoes: 'o',
  pular: 'p',
  tempo: 't',
};

export const LETRAS: readonly string[] = Array.from('abcdefghijklmnopqrstuvwxyz');

/** O menu e a rodada nunca estão na tela juntos: a mesma letra pode servir aos dois. */
const GRUPOS: readonly (readonly AcaoDeAtalho[])[] = [ACOES_DO_MENU, ACOES_DA_RODADA];

const semRepetir = (a: Atalhos): boolean =>
  GRUPOS.every((g) => new Set(g.map((acao) => a[acao])).size === g.length);

/** Validação na borda: letra estranha volta ao padrão, e letra repetida desfaz tudo. */
export const lerAtalhos = (dados: unknown): Atalhos => {
  if (typeof dados !== 'object' || dados === null) return ATALHOS_PADRAO;
  const lidos = { ...ATALHOS_PADRAO };
  for (const acao of GRUPOS.flat()) {
    const v: unknown = Reflect.get(dados, acao);
    if (typeof v === 'string' && LETRAS.includes(v)) lidos[acao] = v;
  }
  return semRepetir(lidos) ? lidos : ATALHOS_PADRAO;
};

/** Troca a letra de uma ação. Se outra do mesmo grupo já a usa, as duas trocam entre si. */
export const trocarTecla = (atalhos: Atalhos, acao: AcaoDeAtalho, letra: string): Atalhos => {
  const grupo = GRUPOS.find((g) => g.includes(acao)) ?? [];
  const dona = grupo.find((a) => a !== acao && atalhos[a] === letra);
  const novos = { ...atalhos, [acao]: letra };
  return dona === undefined ? novos : { ...novos, [dona]: atalhos[acao] };
};
