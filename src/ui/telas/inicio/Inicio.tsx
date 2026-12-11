import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  ligaDoClube,
  objetivoDoClube,
  posicaoNaTabela,
  proximoJogo,
  tabelaDaLiga,
  ultimosResultados,
} from '../../../engine/futebol/jogo/consultas';
import { escalacaoValida } from '../../../engine/futebol/jogo/rodada';
import type { ClubeFutebol } from '../../../engine/futebol/jogo/tipos';
import { frase } from '../../../i18n/frases';
import { useDicas } from '../../../state/dicas';
import { Bolinhas } from '../../componentes/Bolinhas';
import { Escudo } from '../../componentes/Escudo';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro } from '../../jogo/dinheiro';
import { manchete } from '../../jogo/manchete';
import { useNomeDaCompeticao } from '../../jogo/NomeDaCompeticao';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
import { CartaoDeRecados, type Recado } from './Recados';
import estilos from './Inicio.module.css';

const AUXILIAR = ['boas_vindas', 'escalacao', 'adversario', 'jogar'] as const;

/** Início do futebol: a manchete e três cartões (próximo jogo, situação e recados). */
export const Inicio = () => {
  const { t } = useTranslation();
  const meu = useMeuJogo();
  const vistas = useDicas((d) => d.vistas);
  const avancarDica = useDicas((d) => d.avancar);
  const { save, clube, tecnico } = meu;
  const semente = `${save.temporada}:${save.dataAtual}`;
  const proximo = proximoJogo(save, clube.id);
  const nomeDaCompeticao = useNomeDaCompeticao();
  const nomeDaDivisao = useNomeDaDivisao();
  const adversario =
    proximo === null
      ? undefined
      : save.clubes[proximo.mandante === clube.id ? proximo.visitante : proximo.mandante];
  // O adversário de copa pode ser de outra divisão ou de outro país: posição na liga dele.
  const naLiga = (c: ClubeFutebol): { posicao: number; pontos: number; divisao: string } => {
    const l = ligaDoClube(save, c);
    if (l === undefined) return { posicao: 0, pontos: 0, divisao: '' };
    const tab = tabelaDaLiga(save, l);
    return {
      posicao: posicaoNaTabela(tab, c.id),
      pontos: tab.find((x) => x.clubeId === c.id)?.pontos ?? 0,
      divisao: nomeDaDivisao(l.piramide, l.divisao),
    };
  };
  const meuLugar = naLiga(clube);
  const lugarDele = adversario === undefined ? undefined : naLiga(adversario);
  const tecnicoDele = adversario === undefined ? undefined : save.tecnicos[adversario.tecnicoId];
  const escalacao = clube.escalacao;
  const pronta = escalacao !== null && escalacaoValida(save, clube, escalacao);

  const recados: Recado[] = [];
  // Até o primeiro jogo, o auxiliar dá um recado por vez; tocar passa para o próximo.
  const primeiraSemana = save.temporada === 1 && ultimosResultados(save, clube.id).length === 0;
  const indiceDaDica = Math.min(vistas, AUXILIAR.length - 1);
  const dica = AUXILIAR[indiceDaDica];
  if (primeiraSemana && dica !== undefined) {
    recados.push({
      texto: frase(`auxiliar.${dica}`, semente, { time: clube.nome }),
      para: dica === 'jogar' ? '/rodada' : dica === 'adversario' ? '/jogo' : '/jogo/elenco',
      icone: '✎',
      acao: t('inicio.ok'),
      aoTocar: () => {
        avancarDica(indiceDaDica + 1);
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
      acao: t('inicio.ver'),
    });
  }
  for (const n of save.noticias.filter((x) => x.tecnicoId === tecnico.id)) {
    const vars = Object.fromEntries(
      Object.entries(n.vars).map(([k, v]) => [
        k,
        k === 'valor' && typeof v === 'number' ? dinheiro(v) : v,
      ]),
    );
    const dinheiroEmJogo = n.chave === 'recado.proposta' || n.chave === 'recado.venda_forcada';
    recados.push({
      texto: frase(n.chave, `${semente}:${n.chave}`, vars),
      para: n.para,
      icone: dinheiroEmJogo ? '$' : '✎',
      acao: t('inicio.ver'),
    });
  }
  for (const id of clube.elenco) {
    const j = save.jogadores[id];
    if (j === undefined) continue;
    if (j.situacao.tipo === 'lesionado')
      recados.push({
        texto: frase('recado.lesao', j.id, { jogador: j.nome, semanas: j.situacao.semanas }),
        para: '/jogo/elenco',
        icone: '✚',
        acao: t('inicio.trocar'),
      });
    if (j.situacao.tipo === 'suspenso')
      recados.push({
        texto: frase('recado.suspensao', j.id, { jogador: j.nome }),
        para: '/jogo/elenco',
        icone: '▮',
        acao: t('inicio.trocar'),
      });
  }

  return (
    <div className={estilos.inicio}>
      <h2 className={estilos.manchete}>
        {manchete(meu, (pro, contra) => t('escritorio.placar', { pro, contra }))}
      </h2>

      <section className={estilos.cartao} aria-labelledby="inicio-proximo">
        <h3 id="inicio-proximo" className={estilos.topo}>
          <span>{t('escritorio.proximoJogo')}</span>
          {proximo !== null && (
            <span>
              {proximo.copa?.neutro === true
                ? t('escritorio.neutro')
                : proximo.mandante === clube.id
                  ? t('escritorio.emCasa')
                  : t('escritorio.fora')}
            </span>
          )}
        </h3>
        {proximo !== null && adversario !== undefined && lugarDele !== undefined ? (
          <>
            <div className={estilos.adversario}>
              <Escudo
                sigla={adversario.sigla}
                cores={adversario.cores}
                escudo={adversario.escudo}
                tamanho={44}
              />
              <div>
                <strong className={estilos.nome}>{adversario.nome}</strong>
                <p className={estilos.linha}>
                  {nomeDaCompeticao(save, proximo.competicaoId, proximo.rodada)}
                  {lugarDele.posicao > 0 &&
                    ` · ${t('escritorio.posicao', { n: lugarDele.posicao })} ${lugarDele.divisao}`}
                </p>
              </div>
            </div>
            {tecnicoDele !== undefined && (
              <p className={estilos.linha}>
                {t('inicio.estiloDele', {
                  estilo: frase(`estilo_tecnico.${tecnicoDele.estilo.postura}`, '0'),
                  formacao: tecnicoDele.estilo.formacao,
                })}
              </p>
            )}
            <Bolinhas resultados={ultimosResultados(save, adversario.id)} />
          </>
        ) : (
          <p className={estilos.linha}>{t('escritorio.semProximo')}</p>
        )}
        {pronta ? (
          <Link to="/jogo/elenco" className={estilos.acao}>
            <span>
              {t('inicio.suaEscalacao', {
                formacao: escalacao.formacao,
                postura: t(`postura.${escalacao.postura}`),
              })}
            </span>
            <strong>{t('inicio.mudar')}</strong>
          </Link>
        ) : (
          <Link to="/jogo/elenco" className={estilos.acao} role="alert">
            <span className={estilos.alerta}>{t('layout.escalacaoInvalida')}</span>
            <strong>{t('inicio.acertar')}</strong>
          </Link>
        )}
      </section>

      <Link to="/jogo/clube" className={estilos.cartao}>
        <span className={estilos.topo}>
          <span>{t('inicio.situacao')}</span>
          <span className={estilos.mais}>{t('inicio.clube')}</span>
        </span>
        <p className={estilos.grande}>
          {t('inicio.lugar', {
            posicao: meuLugar.posicao,
            pontos: meuLugar.pontos,
          })}
        </p>
        <p className={estilos.linha}>
          {meuLugar.divisao} · {t('layout.temporada', { n: save.temporada })}
        </p>
        <p className={estilos.numeros}>
          <span>{t('escritorio.saldo', { valor: dinheiro(clube.financas.saldo) })}</span>
          <span>{t('escritorio.confianca', { n: Math.round(clube.diretoria.confianca) })}</span>
        </p>
        <p className={estilos.linha}>
          {t(`objetivo.${objetivoDoClube(save, clube)}`)} ·{' '}
          {t('inicio.tecnico', { nome: tecnico.nome })}
        </p>
      </Link>

      <CartaoDeRecados recados={recados} />
    </div>
  );
};
