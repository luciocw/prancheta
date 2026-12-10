import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { definirEscalacao } from '../../../engine/futebol/jogo/acoes';
import { elencoDe } from '../../../engine/futebol/jogo/consultas';
import { escalacaoValida } from '../../../engine/futebol/jogo/rodada';
import {
  disponivel,
  grupoNaEscalacao,
  MAX_BANCO,
  melhorEscalacao,
  reorganizarFormacao,
  trocarNaEscalacao,
} from '../../../engine/futebol/escalacao';
import {
  FORMACOES,
  POSTURAS,
  type Escalacao,
  type Formacao,
  type JogadorFutebol,
} from '../../../engine/futebol/tipos';
import { useJogo } from '../../../state/jogo';
import { BarraDeCondicao } from '../../componentes/Bolinhas';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { CampoEmMiniatura } from './CampoEmMiniatura';
import estilos from './Elenco.module.css';

const ehFormacao = (v: string): v is Formacao => FORMACOES.some((f) => f === v);

const ORDEM = { G: 0, D: 1, M: 2, A: 3 } as const;

/** Escalação e tática: formação, postura e o elenco em lista enxuta, uma linha por jogador (o campo fica recolhido). */
export const Elenco = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const elenco = elencoDe(save, clube);
  const escalacao = clube.escalacao ?? melhorEscalacao(elenco, '4-4-2', 'equilibrada');
  const porId = new Map(elenco.map((j) => [j.id, j]));

  const mudar = (e: Escalacao): void => {
    definir(definirEscalacao(save, clube.id, e));
  };

  const tocar = (id: string): void => {
    if (selecionado === null) {
      setSelecionado(id);
      return;
    }
    const nova = trocarNaEscalacao(escalacao, selecionado, id);
    // Mandar alguém de "fora" para o banco cheio não cabe: a troca só vale entre os dois.
    if (nova.banco.length <= MAX_BANCO) mudar(nova);
    setSelecionado(null);
  };

  const escalados = escalacao.titulares.map((x) => x.jogadorId);
  const indisponiveis = escalados
    .map((id) => porId.get(id))
    .filter((j): j is JogadorFutebol => j !== undefined && !disponivel(j));
  const valida = escalacaoValida(save, clube, escalacao);
  const fora = elenco
    .filter((j) => grupoNaEscalacao(escalacao, j.id) === 'fora')
    .sort((a, b) => ORDEM[a.posicao] - ORDEM[b.posicao] || b.forca - a.forca);

  const linha = (j: JogadorFutebol, lugar?: string) => (
    <li key={j.id} className={estilos.linha}>
      <button
        type="button"
        className={estilos.jogador}
        aria-pressed={selecionado === j.id}
        onClick={() => {
          tocar(j.id);
        }}
      >
        <span className={estilos.posicao}>{lugar ?? t(`posicao.${j.posicao}`)}</span>
        <span className={estilos.nome}>
          {j.nome}
          {lugar !== undefined && lugar !== t(`posicao.${j.posicao}`) && (
            <small className={comum.suave}>
              {' '}
              {t('elenco.foraDePosicao', { posicao: t(`posicao.${j.posicao}`) })}
            </small>
          )}
          <small className={estilos.situacao}>
            {j.situacao.tipo === 'lesionado' && (
              <span className={comum.aviso}>
                ✚ {t('elenco.lesionado', { n: j.situacao.semanas })}
              </span>
            )}
            {j.situacao.tipo === 'suspenso' && (
              <span className={comum.aviso}>▮ {t('elenco.suspenso')}</span>
            )}
            {j.amarelos % 3 === 2 && <span>{t('elenco.pendurado')}</span>}
          </small>
        </span>
        <span className={estilos.idade}>{t('elenco.idade', { n: j.idade })}</span>
        <span className={estilos.forca}>{j.forca}</span>
        <BarraDeCondicao condicao={j.condicao} />
      </button>
      <Link
        to={`/jogo/jogador/${j.id}`}
        className={estilos.abrirFicha}
        aria-label={t('ficha.abrir', { nome: j.nome })}
      >
        {j.aVenda !== null ? '$' : '›'}
      </Link>
    </li>
  );

  return (
    <div className={estilos.tela}>
      <div className={estilos.controles}>
        <label className={estilos.formacao}>
          <span className={comum.rotulo}>{t('elenco.formacao')}</span>
          <select
            value={escalacao.formacao}
            onChange={(e) => {
              const v = e.target.value;
              if (ehFormacao(v)) mudar(reorganizarFormacao(elenco, escalacao, v));
            }}
          >
            {FORMACOES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <div role="group" aria-label={t('elenco.postura')} className={estilos.posturas}>
          {POSTURAS.map((p) => (
            <button
              key={p}
              type="button"
              className={comum.secundario}
              aria-pressed={escalacao.postura === p}
              onClick={() => {
                mudar({ ...escalacao, postura: p });
              }}
            >
              {t(`postura.${p}`)}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={comum.secundario}
          onClick={() => {
            mudar(melhorEscalacao(elenco, escalacao.formacao, escalacao.postura));
            setSelecionado(null);
          }}
        >
          {t('botao.melhorEscalacao')}
        </button>
      </div>

      {!valida && (
        <p role="alert" className={comum.aviso}>
          {indisponiveis.length > 0
            ? t('elenco.avisoIndisponiveis', { nomes: indisponiveis.map((j) => j.nome).join(', ') })
            : t('elenco.avisoIncompleta')}
        </p>
      )}

      <p className={comum.suave}>
        {selecionado === null ? t('elenco.dicaTroca') : t('elenco.dicaTrocaSegundo')}
      </p>

      <section>
        <h2 className={comum.rotulo}>{t('elenco.titulares')}</h2>
        <ul className={estilos.lista}>
          {escalacao.titulares.map((x) => {
            const j = porId.get(x.jogadorId);
            return j === undefined ? null : linha(j, t(`posicao.${x.lugar}`));
          })}
        </ul>
        <h2 className={comum.rotulo}>
          {t('elenco.banco', { n: escalacao.banco.length, max: MAX_BANCO })}
        </h2>
        <ul className={estilos.lista}>
          {escalacao.banco.map((id) => {
            const j = porId.get(id);
            return j === undefined ? null : linha(j);
          })}
        </ul>
        <h2 className={comum.rotulo}>{t('elenco.fora')}</h2>
        {fora.length === 0 ? (
          <p className={comum.suave}>{t('elenco.ninguemFora')}</p>
        ) : (
          <ul className={estilos.lista}>{fora.map((j) => linha(j))}</ul>
        )}
      </section>

      <details className={estilos.verCampo}>
        <summary className={comum.rotulo}>{t('elenco.verCampo')}</summary>
        <CampoEmMiniatura
          escalacao={escalacao}
          jogadores={porId}
          selecionado={selecionado}
          aoTocar={tocar}
        />
      </details>
    </div>
  );
};
