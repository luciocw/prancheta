import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  campanhaDo,
  folhaETeto,
  pontosFortes,
  proximoAdversario,
  type Campanha,
} from '../../engine/gridiron/jogo/consultas';
import { titulares } from '../../engine/gridiron/unidades';
import { CartaoDeRecados, type Recado } from '../telas/inicio/Recados';
import estilos from '../telas/inicio/Inicio.module.css';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';
import { milhoes, useNomeDaLiga } from './nomes';

/** Início do gridiron: próximo jogo (com o plano), situação (abre o Clube) e recados. */
export const InicioGridiron = () => {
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
  const { plano } = save;

  const recados: Recado[] = [];
  const relatorio = save.relatorio;
  if (relatorio !== null && save.semana < 2)
    recados.push({
      texto: t('gridiron.quadro.relatorio', {
        calouros: relatorio.calouros.length,
        importados: relatorio.importados.length,
        aposentados: relatorio.aposentados.length,
      }),
      para: '/gridiron/elenco',
      icone: '✎',
      acao: t('inicio.ver'),
    });
  // Lesão de titular: o substituto entra sozinho, mas o técnico fica sabendo (doc 06, seção 3).
  for (const j of titulares(time.elenco).filter((x) => x.lesao > 0))
    recados.push({
      texto: t('gridiron.inicio.lesao', { nome: j.nome, posicao: j.posicao, n: j.lesao }),
      para: '/gridiron/elenco',
      icone: '✚',
      acao: t('inicio.ver'),
    });

  return (
    <div className={estilos.inicio}>
      <section className={estilos.cartao} aria-labelledby="inicio-proximo">
        <h3 id="inicio-proximo" className={estilos.topo}>
          <span>{t('gridiron.quadro.proximo')}</span>
          {proximo !== null && (
            <span>
              {proximo.neutro
                ? t('gridiron.quadro.neutro')
                : proximo.casa
                  ? t('gridiron.quadro.emCasa')
                  : t('gridiron.quadro.fora')}
              {proximo.mataMata && ` · ${t('gridiron.quadro.mataMata')}`}
            </span>
          )}
        </h3>
        {proximo !== null && dele !== null && fortes !== null ? (
          <>
            <div className={estilos.adversario}>
              <Capacete cores={proximo.time.cores} tamanho={48} />
              <div>
                <strong className={estilos.nome}>{proximo.time.nome}</strong>
                <p className={estilos.linha}>
                  {registro(dele)} · {t('gridiron.quadro.posicao', { n: dele.posicao })}
                </p>
              </div>
            </div>
            <p className={estilos.linha}>
              {t('gridiron.inicio.fortes', {
                ataque: t(`gridiron.quadro.forte.${fortes.ataque}`),
                defesa: t(`gridiron.quadro.defesaValor.${fortes.defesa}`),
              })}
            </p>
          </>
        ) : (
          <p className={estilos.linha}>{t('gridiron.quadro.semJogo')}</p>
        )}
        {/* O plano de jogo saiu da barra de abas e mora aqui, junto do adversário. */}
        <Link to="/gridiron/plano" className={estilos.acao}>
          <span>
            {t('gridiron.inicio.plano', {
              ataque: t(`gridiron.plano.opcao.${plano.ataque}`),
              defesa: t(`gridiron.plano.opcao.${plano.defesa}`),
            })}
          </span>
          <strong>{t('inicio.mudar')}</strong>
        </Link>
      </section>

      <Link to="/gridiron/clube" className={estilos.cartao}>
        <span className={estilos.topo}>
          <span>{t('inicio.situacao')}</span>
          <span className={estilos.mais}>{t('inicio.clube')}</span>
        </span>
        <p className={estilos.grande}>
          {registro(minha)} · {t('gridiron.quadro.posicao', { n: minha.posicao })}
        </p>
        <p className={estilos.linha}>
          {nomeDaLiga(time.liga, time.divisao)}
          {minha.grupo !== null && ` · ${minha.grupo}`} · {t('gridiron.ano', { n: save.ano })}
        </p>
        <p className={estilos.numeros}>
          <span>{t('gridiron.quadro.caixa', { valor: milhoes(time.caixa) })}</span>
          <span>
            {t(teto ? 'gridiron.quadro.folhaTeto' : 'gridiron.quadro.folha', {
              folha: milhoes(folha),
              limite: milhoes(limite),
            })}
          </span>
        </p>
      </Link>

      <CartaoDeRecados recados={recados} />
    </div>
  );
};
