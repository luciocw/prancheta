import { useTranslation } from 'react-i18next';
import { caixaDeHoje } from '../../engine/gridiron/jogo/caixa';
import { campanhaDo, folhaETeto } from '../../engine/gridiron/jogo/consultas';
import { DIVISOES_GRIDIRON } from '../../engine/gridiron/ligas';
import { Link } from 'react-router';
import { BotaoDeImagem } from '../componentes/BotaoDeImagem';
import { Capacete } from './Capacete';
import { DicaDoAuxiliar } from '../componentes/DicaDoAuxiliar';
import comum from '../componentes/comum.module.css';
import estilos from './Quadro.module.css';
import { Obras, SemanasDeCaixa } from './CaixaDoClube';
import { useMeuGridiron } from './contexto';
import proprio from './Gridiron.module.css';
import { milhoes, useNomeDaLiga } from './nomes';

/** Clube: finanças com o teto ou limite da liga, a escada da carreira e o histórico. */
export const ClubeGridiron = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const nomeDaLiga = useNomeDaLiga();
  const { folha, limite, teto } = folhaETeto(save, time);
  const porId = new Map(save.times.map((x) => [x.id, x]));
  // Degraus de cima para baixo: Liga Nacional no alto, a D3 brasileira embaixo.
  const degraus = [...DIVISOES_GRIDIRON].sort((a, b) => b.degrau - a.degrau);
  return (
    <div className={estilos.jornal}>
      <DicaDoAuxiliar dica="gridiron_clube" temporada={save.ano} />
      <section className={comum.cartao}>
        <h2 className={comum.rotulo}>{t('gridiron.clube.financas')}</h2>
        <dl className={estilos.dados}>
          <dt>{t('gridiron.clube.caixa')}</dt>
          <dd className={comum.numero}>{milhoes(caixaDeHoje(save))}</dd>
          <dt>{t('gridiron.clube.folha')}</dt>
          <dd className={comum.numero}>{milhoes(folha)}</dd>
          <dt>{t(teto ? 'gridiron.clube.teto' : 'gridiron.clube.limite')}</dt>
          <dd className={comum.numero}>{milhoes(limite)}</dd>
          <dt>{t('gridiron.clube.espaco')}</dt>
          <dd className={`${comum.numero} ${limite - folha < 0 ? comum.aviso : ''}`}>
            {milhoes(limite - folha)}
          </dd>
          <dt>{t('gridiron.clube.prestigio')}</dt>
          <dd className={comum.numero}>{Math.round(time.prestigio)}</dd>
        </dl>
        <SemanasDeCaixa />
        <p className={comum.suave}>{t('gridiron.clube.automatico')}</p>
      </section>

      <Obras />

      <section className={comum.cartao}>
        <h2 className={comum.rotulo}>{t('gridiron.clube.escada')}</h2>
        <ol className={proprio.escada}>
          {degraus.map((d) => {
            const aqui = d.liga === time.liga && d.divisao === time.divisao;
            return (
              <li
                key={`${d.liga}-${String(d.divisao)}`}
                className={aqui ? `${proprio.degrau} ${proprio.degrauAtual}` : proprio.degrau}
              >
                <span>{nomeDaLiga(d.liga, d.divisao)}</span>
                {aqui && <span>{t('gridiron.clube.aqui')}</span>}
              </li>
            );
          })}
        </ol>
      </section>

      <section className={comum.cartao}>
        <h2 className={comum.rotulo}>{t('gridiron.clube.historico')}</h2>
        <p>{t('gridiron.clube.titulos', { n: save.tecnico.titulos.length })}</p>
        <div className={comum.acoes}>
          <Link to="/gridiron/historia" className={comum.secundario}>
            {t('recordes.titulo')}
          </Link>
          <BotaoDeImagem
            escudo={<Capacete cores={time.cores} />}
            cartao={{
              titulo: t('imagem.carreira', { nome: save.tecnico.nome }),
              nome: time.nome,
              cores: time.cores,
              linhas: [
                t('imagem.agora', {
                  divisao: nomeDaLiga(time.liga, time.divisao),
                  posicao: campanhaDo(save, time).posicao,
                }),
                ...[...save.tecnico.titulos].reverse().map((x) =>
                  t('imagem.campeao', {
                    divisao: nomeDaLiga(x.liga, x.divisao),
                    ano: x.ano,
                    time: porId.get(x.timeId)?.nome ?? '',
                  }),
                ),
              ],
              numeros: [
                {
                  rotulo: t('imagem.temporadas'),
                  valor: String(save.tecnico.historico.length + 1),
                },
                { rotulo: t('imagem.vitorias'), valor: String(save.retrospecto.vitorias) },
                { rotulo: t('imagem.titulos'), valor: String(save.tecnico.titulos.length) },
                { rotulo: t('imagem.reputacao'), valor: String(Math.round(time.reputacao)) },
              ],
            }}
          />
        </div>
        {save.tecnico.historico.length === 0 ? (
          <p className={comum.suave}>{t('gridiron.clube.semHistorico')}</p>
        ) : (
          <ul className={proprio.lista}>
            {[...save.tecnico.historico].reverse().map((h) => (
              <li key={`${String(h.ano)}-${h.timeId}`}>
                {t('gridiron.clube.linhaHistorico', {
                  ano: h.ano,
                  time: porId.get(h.timeId)?.nome ?? '',
                  divisao: nomeDaLiga(h.liga, h.divisao),
                  posicao: h.posicao,
                })}
                {h.titulo && ' ★'}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
