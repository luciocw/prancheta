import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ehClassico } from '../../engine/gridiron/rivais';
import { useGridiron } from '../../state/gridiron';
import { SETORES } from '../../engine/gridiron/estrutura';
import { caixaDeHoje, podeInvestir } from '../../engine/gridiron/jogo/caixa';
import {
  campanhaDo,
  folhaETeto,
  forcaDoTime,
  pontosFortes,
  proximoAdversario,
  type Campanha,
} from '../../engine/gridiron/jogo/consultas';
import { ganhoNaPosicao, podeContratar, podeRenovar } from '../../engine/gridiron/jogo/mercado';
import { titulares } from '../../engine/gridiron/unidades';
import { DicaDoAuxiliar } from '../componentes/DicaDoAuxiliar';
import comum from '../componentes/comum.module.css';
import estilos from './Quadro.module.css';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';
import gestao from './Gestao.module.css';
import { ListaDoElenco } from './ListaDoElenco';
import { chaveDasRegras } from './regras';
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
  const verNovas = useGridiron((s) => s.verNovas);
  const novas = useGridiron((s) => s.novas);
  const relatorio = save.relatorio;
  // O substituto entra sozinho, mas o técnico fica sabendo (doc 06, seção 3).
  const seSaudaveis = new Set(
    titulares(time.elenco.map((j) => ({ ...j, lesao: 0 }))).map((j) => j.id),
  );
  const lesionados = time.elenco.filter((j) => j.lesao > 0 && seSaudaveis.has(j.id));

  // Só o que cabe na folha e melhora o time: o resto está no Mercado.
  const reforcos = save.livres.filter(
    (j) => ganhoNaPosicao(time, j) > 0 && podeContratar(save, j.id, 1).ok,
  ).length;
  const obra = SETORES.some((x) => podeInvestir(save, x));
  const vencendo = titulares(time.elenco).filter((j) => podeRenovar(save, j.id, 1).ok).length;

  return (
    <div className={estilos.jornal}>
      <DicaDoAuxiliar dica="gridiron_inicio" temporada={save.ano} />
      {save.desafio !== null && (
        <p className={comum.rotulo}>{t('desafio.naMesa.gridiron', { semana: save.desafio })}</p>
      )}
      {novas.length > 0 && (
        <ul className={`${estilos.recados} ${gestao.recados}`}>
          <li>
            <Link to="/gridiron/historia" onClick={verNovas}>
              ★{' '}
              {t('recordes.nova', {
                nomes: novas.map((c) => t(`conquistas.gridiron.${c}.nome`)).join(', '),
              })}{' '}
              ›
            </Link>
          </li>
        </ul>
      )}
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
          <p>{t(`gridiron.regras.${chaveDasRegras(time.liga, time.divisao)}.meta`)}</p>
          <Link to="/gridiron/tabela">{t('gridiron.regras.titulo')} ›</Link>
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
              {ehClassico(time.id, proximo.time.id) && ` · ${t('mesa.classico')}`}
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
        <span>{t('gridiron.quadro.caixa', { valor: milhoes(caixaDeHoje(save)) })}</span>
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

      {(lesionados.length > 0 || reforcos > 0 || vencendo > 0 || obra) && (
        <ul className={`${estilos.recados} ${gestao.recados}`}>
          {reforcos > 0 && (
            <li>
              <Link to="/gridiron/mercado">
                {t('gridiron.quadro.reforcos', { count: reforcos })} ›
              </Link>
            </li>
          )}
          {vencendo > 0 && (
            <li>
              <Link to="/gridiron/elenco">
                {t('gridiron.quadro.vencendo', { count: vencendo })} ›
              </Link>
            </li>
          )}
          {obra && (
            <li>
              <Link to="/gridiron/clube">{t('gridiron.quadro.obra')} ›</Link>
            </li>
          )}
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
        <ListaDoElenco elenco={time.elenco} temporada={save.ano} />
      </section>
    </div>
  );
};
