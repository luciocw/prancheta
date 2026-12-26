/** Um clube e os escopos em que ele procura rival, do mais perto (cidade) ao mais longe (país). */
export type Candidato = { id: string; escopos: readonly string[] };

export type Rivais = ReadonlyMap<string, ReadonlySet<string>>;

/**
 * Rivais de cada clube (doc 02, seção 7, Fase 17). Clubes da mesma cidade são todos rivais entre
 * si. Quem está sozinho na cidade forma par com o vizinho de força no estado, na região ou, em
 * último caso, no país. A lista vem do mais forte para o mais fraco.
 */
export const montarRivais = (candidatos: readonly Candidato[]): Rivais => {
  const rivais = new Map<string, Set<string>>(candidatos.map((c) => [c.id, new Set<string>()]));
  const ligar = (a: string, b: string): void => {
    rivais.get(a)?.add(b);
    rivais.get(b)?.add(a);
  };
  const semRival = (): Candidato[] => candidatos.filter((c) => rivais.get(c.id)?.size === 0);
  const niveis = Math.max(0, ...candidatos.map((c) => c.escopos.length));
  for (let n = 0; n < niveis; n++) {
    const grupos = new Map<string, string[]>();
    for (const c of semRival()) {
      const escopo = c.escopos[n];
      if (escopo !== undefined) grupos.set(escopo, [...(grupos.get(escopo) ?? []), c.id]);
    }
    for (const ids of grupos.values())
      ids.forEach((id, i) => {
        if (n === 0) for (const outro of ids.slice(i + 1)) ligar(id, outro);
        else if (i % 2 === 1) ligar(ids[i - 1] ?? id, id);
      });
  }
  // Sobrou um, com número ímpar: ele rivaliza com o último do mesmo país.
  for (const c of semRival()) {
    const pais = c.escopos.at(-1);
    const outro = candidatos.filter((x) => x.id !== c.id && x.escopos.at(-1) === pais).at(-1);
    if (outro !== undefined) ligar(c.id, outro.id);
  }
  return rivais;
};
