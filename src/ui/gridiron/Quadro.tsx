import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  campanhaDo,
  folhaETeto,
  forcaDoTime,
  pontosFortes,
  proximoAdversario,
  type Campanha,
} from '../../engine/gridiron/jogo/consultas';
import { titulares } from '../../engine/gridiron/unidades';
import comum from '../componentes/comum.module.css';
import estilos from './Quadro.module.css';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';
import { ListaDoElenco } from './ListaDoElenco';
import { milhoes, useNomeDaLiga } from './nomes';

/** Quadro geral da semana no gridiron: meu time, o próximo adversário, dinheiro e elenco. */
export const Quadro = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const nomeDaLiga = useNomeDaLiga();
  const minha = campanhaDo(save, time);
  const proximo = proximoAdversario(save);
  const dele = proximo === null ? null : campanhaDo(save, proximo.time);
  const fortes = proximo === null ? null : pontosFortes(proximo.time);
  const { folha, limite, teto } = folhaETeto(save, time);
  const registro = (c: Campanha): string =>
    c.empates > 0
      ? t('gridiron.quadro.registroEmpate', { v: c.vitorias, d: c.derrotas, e: c.empates })
      : t('gridiron.quadro.registro', { v: c.vitorias, d: c.derrotas });
  const relatorio = save.relatorio;
  // O substituto entra sozinho, mas o técnico fica sabendo (doc 06, seção 3).
  const lesionados = titulares(time.elenco).filter((j) => j.lesao > 0);

  return (
    <div className={estilos.jornal}>
      <div className={estilos.painel}>
        <section className={comum.cartao} aria-label={time.nome}>
          <div className={estilos.cabeca}>
            <Capacete cores={time.cores} tamanho={40} />
            <div>
              <strong>{time.nome}</strong>
              <p className={comum.suave}>{nomeDaLiga(time.liga, time.divisao)}</p>
            </div>
          </div>
          <dl className={estilos.dados}>
            <dt>{t('gridiron.quadro.campanha')}</dt>
            <dd className={comum.numero}>
              {registro(minha)} · {t('gridiron.quadro.posicao', { n: minha.posicao })}
              {minha.grupo !== null && ` · ${minha.grupo}`}
            </dd>
            <dt>{t('gridiron.quadro.forca')}</dt>
            <dd className={comum.numero}>{forcaDoTime(time)}</dd>
            <dt>{t('gridiron.quadro.reputacao')}</dt>
            <dd className={comum.numero}>{Math.round(time.reputacao)}</dd>
            <dt>{t('gridiron.quadro.tecnico')}</dt>
            <dd>{save.tecnico.nome}</dd>
          </dl>
        </section>

        {proximo !== null && dele !== null && fortes !== null ? (
          <section className={comum.cartao} aria-label={t('gridiron.quadro.proximo')}>
            <p className={comum.rotulo}>
              {t('gridiron.quadro.proximo')} ·{' '}
              {proximo.neutro
                ? t('gridiron.quadro.neutro')
                : proximo.casa
                  ? t('gridiron.quadro.emCasa')
                  : t('gridiron.quadro.fora')}
              {proximo.mataMata && ` · ${t('gridiron.quadro.mataMata')}`}
            </p>
            <div className={estilos.cabeca}>
              <Capacete cores={proximo.time.cores} tamanho={40} />
              <div>
                <strong>{proximo.time.nome}</strong>
                <p className={comum.suave}>{proximo.time.cidade}</p>
              </div>
            </div>
            <dl className={estilos.dados}>
              <dt>{t('gridiron.quadro.campanha')}</dt>
              <dd className={comum.numero}>
                {registro(dele)} · {t('gridiron.quadro.posicao', { n: dele.posicao })}
              </dd>
              <dt>{t('gridiron.quadro.forca')}</dt>
              <dd className={comum.numero}>{forcaDoTime(proximo.time)}</dd>
              <dt>{t('gridiron.quadro.ataqueForte')}</dt>
              <dd>{t(`gridiron.quadro.forte.${fortes.ataque}`)}</dd>
              <dt>{t('gridiron.quadro.defesaForte')}</dt>
              <dd>{t(`gridiron.quadro.defesaValor.${fortes.defesa}`)}</dd>
            </dl>
            <Link to="/gridiron/plano">{t('gridiron.plano.titulo')} ›</Link>
          </section>
        ) : (
          <section className={comum.cartao}>
            <p className={comum.suave}>{t('gridiron.quadro.semJogo')}</p>
          </section>
        )}
      </div>

      <p className={`${estilos.faixa} ${comum.numero}`}>
        <span>{t('gridiron.quadro.caixa', { valor: milhoes(time.caixa) })}</span>
        <span>
          {t(teto ? 'gridiron.quadro.folhaTeto' : 'gridiron.quadro.folha', {
            folha: milhoes(folha),
            limite: milhoes(limite),
          })}
        </span>
      </p>

      {relatorio !== null && save.semana < 2 && (
        <p className={comum.suave}>
          {t('gridiron.quadro.relatorio', {
            calouros: relatorio.calouros.length,
            importados: relatorio.importados.length,
            aposentados: relatorio.aposentados.length,
          })}
        </p>
      )}

      {lesionados.length > 0 && (
        <ul className={estilos.recados}>
          {lesionados.map((j) => (
            <li key={j.id}>
              {t('gridiron.quadro.lesao', { nome: j.nome, posicao: j.posicao, count: j.lesao })}
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="quadro-elenco-g">
        <h2 id="quadro-elenco-g" className={comum.rotulo}>
          <Link to="/gridiron/elenco">
            {t('gridiron.quadro.elenco', { n: time.elenco.length })}
          </Link>
        </h2>
        <ListaDoElenco elenco={time.elenco} />
      </section>
    </div>
  );
};
