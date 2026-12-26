const DIA = 86_400_000;

/**
 * Semana do desafio (ISO, em UTC: vira na madrugada de segunda e é a mesma no mundo todo), como
 * "2026-S52". Fica fora do motor, que não lê relógio.
 */
export const semanaDoDesafio = (instante: number): string => {
  const d = new Date(instante);
  const hoje = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  // A semana ISO pertence ao ano da sua quinta-feira.
  const quinta = hoje + (3 - ((d.getUTCDay() + 6) % 7)) * DIA;
  const ano = new Date(quinta).getUTCFullYear();
  const semana = Math.floor((quinta - Date.UTC(ano, 0, 1)) / DIA / 7) + 1;
  return `${String(ano)}-S${String(semana).padStart(2, '0')}`;
};
