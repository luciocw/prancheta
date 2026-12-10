import { useTranslation } from 'react-i18next';
import type { ClubeFutebol } from '../../../engine/futebol/jogo/tipos';
import { useNomeDaCompeticao } from '../../jogo/NomeDaCompeticao';
import { Link } from 'react-router';
import {
  elencoDe,
  forcaDoClube,
  objetivoDoClube,
  posicaoNaTabela,
  ligaDoClube,
  proximoJogo,
  tabelaDaLiga,
  ultimosResultados,
} from '../../../engine/futebol/jogo/consultas';
import { frase } from '../../../i18n/frases';
import { useDicas } from '../../../state/dicas';
import { Bolinhas } from '../../componentes/Bolinhas';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro } from '../../jogo/dinheiro';
import { manchete } from '../../jogo/manchete';
import estilos from './Escritorio.module.css';

const AUXILIAR = ['boas_vindas', 'escalacao', 'adversario', 'jogar'] as const;

type Recado = { texto: string; para: string; icone: string; aoTocar?: () => void };

/** A folha de rosto da semana, em formato de jornal (doc 06, Escritório). */
export const Escritorio = () => {
  const { t } = useTranslation();
  const meu = useMeuJogo();
  const vistas = useDicas((d) => d.vistas);
  const avancar = useDicas((d) => d.avancar);
  const { save, clube, liga, tecnico } = meu;
  const semente = `${save.temporada}:${save.dataAtual}`;
  const tabela = tabelaDaLiga(save, liga);
  const minhaPosicao = posicaoNaTabela(tabela, clube.id);
  const proximo = proximoJogo(save, clube.id);
  const nomeDaCompeticao = useNomeDaCompeticao();
  const adversario =
    proximo === null
      ? undefined
      : save.clubes[proximo.mandante === clube.id ? proximo.visitante : proximo.mandante];
  // O adversário de copa pode ser de outra divisão ou de outro país: posição na liga dele.
  const posicaoNaLiga = (c: ClubeFutebol): number => {
    const l = ligaDoClube(save, c);
    return l === undefined ? 0 : posicaoNaTabela(tabelaDaLiga(save, l), c.id);
  };
  const tecnicoAdversario =
    adversario === undefined ? undefined : save.tecnicos[adversario.tecnicoId];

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
        para: '/jogo/elenco',
        icone: '✚',
      });
    }
    if (j.situacao.tipo === 'suspenso') {
      recados.push({
        texto: frase('recado.suspensao', j.id, { jogador: j.nome }),
        para: '/jogo/elenco',
        icone: '▮',
      });
    }
  }

  const inicio = Math.max(0, Math.min(minhaPosicao - 3, tabela.length - 5));
  const vizinhos = tabela.slice(inicio, inicio + 5);

  return (
    <div className={estilos.jornal}>
      <section className={estilos.manchete} aria-labelledby="manchete">
        <p className={comum.rotulo}>{t('escritorio.manchete')}</p>
        <h2 id="manchete" className={estilos.titulo}>
          {manchete(meu, (pro, contra) => t('escritorio.placar', { pro, contra }))}
        </h2>
      </section>

      {proximo !== null && adversario !== undefined && (
        <section className={comum.cartao}>
          <p className={comum.rotulo}>
            {t('escritorio.proximoJogo')} ·{' '}
            {proximo.copa?.neutro === true
              ? t('escritorio.neutro')
              : proximo.mandante === clube.id
                ? t('escritorio.emCasa')
                : t('escritorio.fora')}
          </p>
          <p className={estilos.estilo}>
            {nomeDaCompeticao(save, proximo.competicaoId, proximo.rodada)}
          </p>
          <div className={estilos.confronto}>
            {[clube, adversario].map((c) => (
              <div key={c.id} className={estilos.lado}>
                <Escudo sigla={c.sigla} cores={c.cores} escudo={c.escudo} tamanho={40} />
                <strong>{c.nome}</strong>
                <span className={comum.numero}>
                  {t('escritorio.posicao', { n: posicaoNaLiga(c) })} ·{' '}
                  {t('escritorio.forca', { n: Math.round(forcaDoClube(save, c)) })}
                </span>
                <Bolinhas resultados={ultimosResultados(save, c.id)} />
              </div>
            ))}
          </div>
          {tecnicoAdversario !== undefined && (
            <p className={estilos.estilo}>
              {t('escritorio.tecnicoAdversario', { nome: tecnicoAdversario.nome })}{' '}
              <strong>
                {frase(`estilo_tecnico.${tecnicoAdversario.estilo.postura}`, '0')} ·{' '}
                {tecnicoAdversario.estilo.formacao}
              </strong>
            </p>
          )}
        </section>
      )}

      <section className={comum.cartao}>
        <p className={comum.rotulo}>{t('escritorio.recados')}</p>
        {recados.length === 0 ? (
          <p className={comum.suave}>{frase('recado.sem_recados', semente)}</p>
        ) : (
          <ul className={estilos.recados}>
            {recados.slice(0, 3).map((r) => (
              <li key={r.texto}>
                <Link to={r.para} className={estilos.recado} onClick={r.aoTocar}>
                  <span aria-hidden="true">{r.icone}</span>
                  <span>{r.texto}</span>
                  <span aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={comum.cartao}>
        <p className={comum.rotulo}>
          <Link to="/jogo/tabela">{t('escritorio.tabela')}</Link>
        </p>
        <ol className={estilos.miniTabela} start={inicio + 1}>
          {vizinhos.map((l) => {
            const c = save.clubes[l.clubeId];
            return (
              <li key={l.clubeId} className={l.clubeId === clube.id ? estilos.eu : undefined}>
                <span>{c?.nome}</span>
                <span className={comum.numero}>{l.pontos}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <p className={`${estilos.faixa} ${comum.suave}`}>
        {t(`objetivo.${objetivoDoClube(save, clube)}`)} ·{' '}
        {t('escritorio.saldo', { valor: dinheiro(clube.financas.saldo) })} ·{' '}
        {t('escritorio.confianca', { n: Math.round(clube.diretoria.confianca) })} ·{' '}
        {t('escritorio.tecnico', { nome: tecnico.nome })}
      </p>
    </div>
  );
};
