import {
  objetivoDoClube,
  posicaoNaTabela,
  tabelaDaLiga,
  ultimosResultados,
} from '../../engine/futebol/jogo/consultas';
import { ehClassico } from '../../engine/futebol/rivais';
import type { ResumoDoJogo } from '../../engine/futebol/jogo/tipos';
import { frase } from '../../i18n/frases';
import type { MeuJogo } from './contexto';

const sequencia = (resultados: readonly string[], pare: (r: string) => boolean): number => {
  let n = 0;
  for (let i = resultados.length - 1; i >= 0 && !pare(resultados[i] ?? ''); i--) n++;
  return n;
};

/** Esteve atrás no placar em algum momento? */
const saiuAtras = (j: ResumoDoJogo, lado: 0 | 1): boolean => {
  const placar = [0, 0];
  for (const m of [...j.marcadores].sort((a, b) => a.minuto - b.minuto)) {
    placar[m.lado] = (placar[m.lado] ?? 0) + 1;
    if ((placar[lado] ?? 0) < (placar[lado === 0 ? 1 : 0] ?? 0)) return true;
  }
  return false;
};

/** Manchete do Escritório a partir do último jogo do técnico (banco de textos, seção manchete). */
export const manchete = (
  meu: MeuJogo,
  placarTexto: (pro: number, contra: number) => string,
): string => {
  const { save, clube, liga, tecnico } = meu;
  const ultimo = save.ultimosJogos[tecnico.id];
  const semente = `${save.temporada}:${save.dataAtual}`;
  if (ultimo === undefined)
    return frase(`diretoria.objetivo_${objetivoDoClube(save, clube)}`, semente);
  const lado: 0 | 1 = ultimo.mandante === clube.id ? 0 : 1;
  const pro = ultimo.gols[lado];
  const contra = ultimo.gols[lado === 0 ? 1 : 0];
  const adversario = save.clubes[lado === 0 ? ultimo.visitante : ultimo.mandante];
  const vars = {
    time: clube.nome,
    adversario: adversario?.nome ?? '',
    placar: placarTexto(pro, contra),
  };
  const resultados = ultimosResultados(save, clube.id, 30);
  const diferenca = pro - contra;
  if (diferenca >= 3) return frase('manchete.goleada_a_favor', semente, vars);
  if (diferenca <= -3) return frase('manchete.goleada_sofrida', semente, vars);
  const classico = adversario !== undefined && ehClassico(clube.id, adversario.id);
  if (classico && diferenca !== 0)
    return frase(`manchete.classico_${diferenca > 0 ? 'vitoria' : 'derrota'}`, semente, vars);
  if (diferenca > 0) {
    const invicto = sequencia(resultados, (r) => r === 'D');
    if (saiuAtras(ultimo, lado)) return frase('manchete.virada', semente, vars);
    if (adversario !== undefined && adversario.prestigio >= clube.prestigio + 6)
      return frase('manchete.zebra', semente, vars);
    if (posicaoNaTabela(tabelaDaLiga(save, liga), clube.id) === 1)
      return frase('manchete.lideranca', semente, vars);
    if (invicto >= 5)
      return frase('manchete.sequencia_boa', semente, { ...vars, semanas: invicto });
    return frase(lado === 1 ? 'manchete.vitoria_fora' : 'manchete.vitoria', semente, vars);
  }
  const semVencer = sequencia(resultados, (r) => r === 'V');
  if (semVencer >= 5)
    return frase('manchete.sequencia_ruim', semente, { ...vars, semanas: semVencer });
  return frase(diferenca === 0 ? 'manchete.empate' : 'manchete.derrota', semente, vars);
};
