import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { lideres } from '../../engine/gridiron/jogo/premios';
import type {
  EstadoDivisao,
  PremiosDaDivisao,
  SaveGridiron,
} from '../../engine/gridiron/jogo/tipos';
import { ESTATISTICAS, type Numeros } from '../../engine/gridiron/numeros';
import comum from '../componentes/comum.module.css';
import { Capacete } from './Capacete';
import gestao from './Gestao.module.css';
import estilos from './Numeros.module.css';
import quadro from './Quadro.module.css';

/** "3.120 jardas de passe · 24 TDs de passe": só o que o jogador tem. */
export const useTextoDosNumeros = (): ((n: Numeros) => string) => {
  const { t } = useTranslation();
  return (n) =>
    ESTATISTICAS.flatMap((e) => {
      const v = n[e];
      return v === undefined || v === 0
        ? []
        : [t(`gridiron.numeros.linha.${e}`, { count: v, n: v.toLocaleString('pt-BR') })];
    }).join(' · ');
};

const LISTAS = ESTATISTICAS.filter((e) => e !== 'interceptado' && e !== 'tdPasse');

/** Os cinco primeiros da divisão em cada estatística. */
export const LideresDaDivisao = ({
  save,
  d,
  destaque,
}: {
  save: SaveGridiron;
  d: EstadoDivisao;
  destaque: string | null;
}) => {
  const { t } = useTranslation();
  if (d.resultados.length === 0)
    return <p className={comum.suave}>{t('gridiron.numeros.semJogos')}</p>;
  return (
    <div className={estilos.listas}>
      {LISTAS.map((e) => (
        <section key={e} aria-label={t(`gridiron.numeros.nome.${e}`)}>
          <h3 className={comum.rotulo}>{t(`gridiron.numeros.nome.${e}`)}</h3>
          <table className={quadro.elenco}>
            <tbody>
              {lideres(save, d, e).map(({ jogador: j, time, valor }) => (
                <tr key={j.id} className={time.id === destaque ? estilos.meu : undefined}>
                  <td>{j.posicao}</td>
                  <td>
                    <span className={estilos.lider}>
                      <Capacete cores={time.cores} tamanho={18} />
                      <span>
                        {j.nome} <span className={gestao.marca}>{time.sigla}</span>
                      </span>
                    </span>
                  </td>
                  <td className={quadro.num}>{valor.toLocaleString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
};

/** Prêmios da divisão e, embaixo, a seleção da temporada. */
export const Premios = ({ save, premios }: { save: SaveGridiron; premios: PremiosDaDivisao }) => {
  const { t } = useTranslation();
  const time = (id: string) => save.times.find((x) => x.id === id);
  const meu = save.tecnico.timeId;
  const principais = [
    { chave: 'melhor', h: premios.melhor },
    { chave: 'defensor', h: premios.defensor },
    ...(premios.revelacao === null ? [] : [{ chave: 'revelacao', h: premios.revelacao } as const]),
  ] as const;
  return (
    <>
      <ul className={estilos.premios}>
        {principais.map(({ chave, h }) => {
          const x = time(h.timeId);
          return (
            <li key={chave}>
              {x !== undefined && <Capacete cores={x.cores} tamanho={32} />}
              <div>
                <span className={comum.rotulo}>{t(`gridiron.numeros.premio.${chave}`)}</span>
                <strong>
                  {h.nome} ({h.posicao}){h.timeId === meu && ' ★'}
                </strong>
                <span className={comum.suave}>{x?.nome}</span>
              </div>
            </li>
          );
        })}
      </ul>
      <h3 className={comum.rotulo}>{t('gridiron.numeros.premio.selecao')}</h3>
      <p className={estilos.selecao}>
        {premios.selecao.map((h, i) => (
          <Fragment key={h.jogadorId}>
            {i > 0 && ' · '}
            <span>
              {h.posicao} {h.timeId === meu ? <strong>{h.nome} ★</strong> : h.nome}
            </span>
          </Fragment>
        ))}
      </p>
    </>
  );
};

/** As temporadas do jogador, da mais nova para a mais antiga, com a atual no alto. */
export const CarreiraDoJogador = ({
  save,
  jogadorId,
  jogos,
}: {
  save: SaveGridiron;
  jogadorId: string;
  jogos: number;
}) => {
  const { t } = useTranslation();
  const texto = useTextoDosNumeros();
  const passadas = [...(save.carreiras[jogadorId] ?? [])].reverse();
  const atual = texto(save.numeros[jogadorId] ?? {});
  const sigla = (id: string): string => save.times.find((x) => x.id === id)?.sigla ?? '';
  return (
    <section aria-label={t('gridiron.numeros.carreira')}>
      <h3 className={comum.rotulo}>{t('gridiron.numeros.carreira')}</h3>
      <ul className={estilos.carreira}>
        <li>
          <strong>{t('gridiron.numeros.atual', { count: jogos })}</strong>
          {atual !== '' && <span>{atual}</span>}
        </li>
        {passadas.map((c) => (
          <li key={c.ano}>
            <strong>
              {t('gridiron.numeros.temporada', {
                count: c.jogos,
                ano: c.ano,
                time: sigla(c.timeId),
                forca: c.forca,
              })}
              {c.titulo && ` · ${t('gridiron.numeros.campeao')}`}
            </strong>
            <span>
              {[texto(c.numeros), ...c.premios.map((p) => `★ ${t(`gridiron.numeros.premio.${p}`)}`)]
                .filter((x) => x !== '')
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
