import { useTranslation } from 'react-i18next';
import type { ClubeFutebol } from '../../../engine/futebol/jogo/tipos';
import { useNomeDaCompeticao } from '../../jogo/NomeDaCompeticao';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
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

const ORDEM = { G: 0, D: 1, M: 2, A: 3 } as const;

/** Quadro geral da semana: meu clube, o próximo adversário, dinheiro, recados e o elenco numa lista só. */
export const Escritorio = () => {
  const { t } = useTranslation();
  const meu = useMeuJogo();
  const vistas = useDicas((d) => d.vistas);
  const avancar = useDicas((d) => d.avancar);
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
  const elenco = elencoDe(save, clube).sort(
    (a, b) => ORDEM[a.posicao] - ORDEM[b.posicao] || b.forca - a.forca,
  );
  const folha = elenco.reduce((soma, j) => soma + j.salario, 0);
  const meuLugar = naLiga(clube);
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
  for (const j of elenco) {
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

  const lugarDele = adversario === undefined ? undefined : naLiga(adversario);

  return (
    <div className={estilos.jornal}>
      <section className={estilos.manchete} aria-labelledby="manchete">
        <p className={comum.rotulo}>{t('escritorio.manchete')}</p>
        <h2 id="manchete" className={estilos.titulo}>
          {manchete(meu, (pro, contra) => t('escritorio.placar', { pro, contra }))}
        </h2>
      </section>

      <div className={estilos.painel}>
        <section className={comum.cartao} aria-label={clube.nome}>
          <div className={estilos.cabeca}>
            <Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} tamanho={36} />
            <div>
              <strong>{clube.nome}</strong>
              <p className={comum.suave}>{meuLugar.divisao}</p>
            </div>
          </div>
          <dl className={estilos.dados}>
            <dt>{t('escritorio.colocacao')}</dt>
            <dd className={comum.numero}>
              {t('escritorio.posicao', { n: meuLugar.posicao })} ·{' '}
              {t('escritorio.pontos', { n: meuLugar.pontos })}
            </dd>
            <dt>{t('escritorio.estadio')}</dt>
            <dd className={comum.numero}>
              {t('escritorio.lugares', { n: clube.financas.capacidade.toLocaleString('pt-BR') })}
            </dd>
            <dt>{t('escritorio.forcaRotulo')}</dt>
            <dd className={comum.numero}>{Math.round(forcaDoClube(save, clube))}</dd>
            <dt>{t('escritorio.tecnicoRotulo')}</dt>
            <dd>{tecnico.nome}</dd>
          </dl>
          <Bolinhas resultados={ultimosResultados(save, clube.id)} />
        </section>

        {proximo !== null && adversario !== undefined && lugarDele !== undefined ? (
          <section className={comum.cartao} aria-label={t('escritorio.proximoJogo')}>
            <p className={comum.rotulo}>
              {t('escritorio.proximoJogo')} ·{' '}
              {proximo.copa?.neutro === true
                ? t('escritorio.neutro')
                : proximo.mandante === clube.id
                  ? t('escritorio.emCasa')
                  : t('escritorio.fora')}
            </p>
            <div className={estilos.cabeca}>
              <Escudo
                sigla={adversario.sigla}
                cores={adversario.cores}
                escudo={adversario.escudo}
                tamanho={36}
              />
              <div>
                <strong>{adversario.nome}</strong>
                <p className={comum.suave}>
                  {nomeDaCompeticao(save, proximo.competicaoId, proximo.rodada)}
                </p>
              </div>
            </div>
            <dl className={estilos.dados}>
              <dt>{t('escritorio.colocacao')}</dt>
              <dd className={comum.numero}>
                {t('escritorio.posicao', { n: lugarDele.posicao })} ·{' '}
                {t('escritorio.pontos', { n: lugarDele.pontos })}
              </dd>
              <dt>{t('escritorio.divisao')}</dt>
              <dd>{lugarDele.divisao}</dd>
              <dt>{t('escritorio.forcaRotulo')}</dt>
              <dd className={comum.numero}>{Math.round(forcaDoClube(save, adversario))}</dd>
              {tecnicoAdversario !== undefined && (
                <>
                  <dt>{t('escritorio.tecnicoRotulo')}</dt>
                  <dd>
                    {tecnicoAdversario.nome} ·{' '}
                    {frase(`estilo_tecnico.${tecnicoAdversario.estilo.postura}`, '0')}{' '}
                    {tecnicoAdversario.estilo.formacao}
                  </dd>
                </>
              )}
            </dl>
            <Bolinhas resultados={ultimosResultados(save, adversario.id)} />
          </section>
        ) : (
          <section className={comum.cartao}>
            <p className={comum.suave}>{t('escritorio.semProximo')}</p>
          </section>
        )}
      </div>

      <p className={`${estilos.faixa} ${comum.numero}`}>
        <span>{t('escritorio.saldo', { valor: dinheiro(clube.financas.saldo) })}</span>
        <span>{t('escritorio.folha', { valor: dinheiro(folha) })}</span>
        <span>{t('escritorio.confianca', { n: Math.round(clube.diretoria.confianca) })}</span>
        <span>{t(`objetivo.${objetivoDoClube(save, clube)}`)}</span>
      </p>

      {recados.length > 0 && (
        <section aria-label={t('escritorio.recados')}>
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
        </section>
      )}

      <section aria-labelledby="quadro-elenco">
        <h2 id="quadro-elenco" className={comum.rotulo}>
          <Link to="/jogo/elenco">{t('escritorio.elenco', { n: elenco.length })}</Link>
        </h2>
        <table className={estilos.elenco}>
          <thead>
            <tr>
              <th scope="col">{t('escritorio.colPos')}</th>
              <th scope="col">{t('escritorio.colNome')}</th>
              <th scope="col">{t('escritorio.colNac')}</th>
              <th scope="col" className={estilos.num}>
                {t('escritorio.colForca')}
              </th>
              <th scope="col" className={estilos.num}>
                {t('escritorio.colSalario')}
              </th>
              <th scope="col" className={estilos.num}>
                {t('escritorio.colGols')}
              </th>
            </tr>
          </thead>
          <tbody>
            {elenco.map((j) => (
              <tr key={j.id}>
                <td>{t(`posicao.${j.posicao}`)}</td>
                <td>
                  <Link to={`/jogo/jogador/${j.id}`}>{j.nome}</Link>
                  {j.situacao.tipo === 'lesionado' && <span className={comum.aviso}> ✚</span>}
                  {j.situacao.tipo === 'suspenso' && <span className={comum.aviso}> ▮</span>}
                </td>
                <td>{j.nacionalidade}</td>
                <td className={estilos.num}>{j.forca}</td>
                <td className={estilos.num}>{dinheiro(j.salario)}</td>
                <td className={estilos.num}>{j.gols}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
