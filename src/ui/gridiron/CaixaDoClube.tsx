import { useTranslation } from 'react-i18next';
import {
  caixaDeHoje,
  custoDaObra,
  estruturaDe,
  investir,
  podeInvestir,
  saldoDaSemana,
} from '../../engine/gridiron/jogo/caixa';
import { NIVEL_MAXIMO, SETORES } from '../../engine/gridiron/estrutura';
import { useGridiron } from '../../state/gridiron';
import comum from '../componentes/comum.module.css';
import estilos from './CaixaDoClube.module.css';
import { useMeuGridiron } from './contexto';
import { milhoes } from './nomes';
import quadro from './Quadro.module.css';

/** As últimas semanas de caixa e o total do ano. */
export const SemanasDeCaixa = () => {
  const { t } = useTranslation();
  const { save } = useMeuGridiron();
  const { extrato } = save;
  if (extrato.length === 0) return <p className={comum.suave}>{t('gridiron.caixa.semSemanas')}</p>;
  const total = extrato.reduce((s, x) => s + saldoDaSemana(x), 0);
  return (
    <>
      <table className={quadro.elenco}>
        <thead>
          <tr>
            <th scope="col">{t('gridiron.caixa.semana')}</th>
            <th scope="col" className={quadro.num}>
              {t('gridiron.caixa.cotas')}
            </th>
            <th scope="col" className={quadro.num}>
              {t('gridiron.caixa.bilheteria')}
            </th>
            <th scope="col" className={quadro.num}>
              {t('gridiron.caixa.gastos')}
            </th>
            <th scope="col" className={quadro.num}>
              {t('gridiron.caixa.saldo')}
            </th>
          </tr>
        </thead>
        <tbody>
          {extrato
            .slice(-4)
            .reverse()
            .map((x) => (
              <tr key={x.semana}>
                <td>{x.semana}</td>
                <td className={quadro.num}>{milhoes(x.cotas)}</td>
                <td className={quadro.num}>{x.bilheteria === 0 ? '–' : milhoes(x.bilheteria)}</td>
                <td className={quadro.num}>{milhoes(x.folha + x.operacional)}</td>
                <td className={quadro.num}>{milhoes(saldoDaSemana(x))}</td>
              </tr>
            ))}
        </tbody>
      </table>
      <p className={comum.suave}>
        {t(total < 0 ? 'gridiron.caixa.anoNegativo' : 'gridiron.caixa.ano', {
          valor: milhoes(Math.abs(total)),
        })}
      </p>
    </>
  );
};

/** Centro de treino, olheiros e estádio: um botão para cada próximo nível. */
export const Obras = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const estrutura = estruturaDe(save, time.id);
  return (
    <section className={comum.cartao}>
      <h2 className={comum.rotulo}>{t('gridiron.caixa.obras')}</h2>
      <p className={comum.suave}>
        {t('gridiron.caixa.explica', { valor: milhoes(caixaDeHoje(save)) })}
      </p>
      <ul className={estilos.obras}>
        {SETORES.map((setor) => {
          const custo = custoDaObra(save, setor);
          const nome = t(`gridiron.caixa.setor.${setor}.nome`);
          return (
            <li key={setor}>
              <div>
                <strong>{nome}</strong>{' '}
                <span className={comum.numero}>
                  {t('gridiron.caixa.nivel', { n: estrutura[setor], total: NIVEL_MAXIMO })}
                </span>
                <p className={comum.suave}>{t(`gridiron.caixa.setor.${setor}.efeito`)}</p>
              </div>
              {custo === null ? (
                <span className={comum.suave}>{t('gridiron.caixa.completo')}</span>
              ) : (
                <button
                  type="button"
                  className={comum.secundario}
                  disabled={!podeInvestir(save, setor)}
                  aria-label={t('gridiron.caixa.investirEm', { nome, valor: milhoes(custo) })}
                  onClick={() => {
                    definir(investir(save, setor));
                  }}
                >
                  {milhoes(custo)}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
