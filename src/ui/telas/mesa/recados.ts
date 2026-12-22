import { elencoDe, ultimosResultados } from '../../../engine/futebol/jogo/consultas';
import { frase } from '../../../i18n/frases';
import { useDicas } from '../../../state/dicas';
import type { MeuJogo } from '../../jogo/contexto';
import { dinheiro } from '../../jogo/dinheiro';

const AUXILIAR = ['boas_vindas', 'escalacao', 'adversario', 'jogar'] as const;

export type Recado = { texto: string; para: string; icone: string; aoTocar?: () => void };

/** Recados da semana: dica do auxiliar, convites, notícias, lesões e suspensões. */
export const useRecados = ({ save, clube, tecnico }: MeuJogo): Recado[] => {
  const vistas = useDicas((d) => d.vistas);
  const avancar = useDicas((d) => d.avancar);
  const semente = `${save.temporada}:${save.dataAtual}`;
  const recados: Recado[] = [];
  // Até o primeiro jogo, o auxiliar dá um recado por vez; tocar passa para o próximo.
  const primeiraSemana = save.temporada === 1 && ultimosResultados(save, clube.id).length === 0;
  const indiceDaDica = Math.min(vistas, AUXILIAR.length - 1);
  const dica = AUXILIAR[indiceDaDica];
  if (primeiraSemana && dica !== undefined) {
    recados.push({
      texto: frase(`auxiliar.${dica}`, semente, { time: clube.nome }),
      para: dica === 'jogar' ? '/rodada' : '/jogo',
      icone: '✎',
      aoTocar: () => {
        avancar(indiceDaDica + 1);
      },
    });
  }
  for (const c of save.convites.filter((x) => x.tecnicoId === tecnico.id)) {
    recados.push({
      texto: frase('recado.convite', `${semente}:${c.clubeId}`, {
        adversario: save.clubes[c.clubeId]?.nome ?? '',
      }),
      para: '/jogo/clube',
      icone: '✉',
    });
  }
  for (const n of save.noticias.filter((x) => x.tecnicoId === tecnico.id)) {
    const vars = Object.fromEntries(
      Object.entries(n.vars).map(([k, v]) => [
        k,
        k === 'valor' && typeof v === 'number' ? dinheiro(v) : v,
      ]),
    );
    recados.push({
      texto: frase(n.chave, `${semente}:${n.chave}`, vars),
      para: n.para,
      icone: n.chave === 'recado.proposta' || n.chave === 'recado.venda_forcada' ? '$' : '✎',
    });
  }
  for (const j of elencoDe(save, clube)) {
    if (j.situacao.tipo === 'lesionado') {
      recados.push({
        texto: frase('recado.lesao', j.id, { jogador: j.nome, semanas: j.situacao.semanas }),
        para: '/jogo',
        icone: '✚',
      });
    }
    if (j.situacao.tipo === 'suspenso') {
      recados.push({
        texto: frase('recado.suspensao', j.id, { jogador: j.nome }),
        para: '/jogo',
        icone: '▮',
      });
    }
  }
  return recados;
};
