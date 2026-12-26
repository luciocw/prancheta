import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  maioresCampeoes,
  type Historia,
  type Placar,
  type Retrospecto,
} from '../../engine/core/historia';
import { Escolha } from './Escolha';
import comum from './comum.module.css';
import estilos from './Recordes.module.css';

const ABAS = ['conquistas', 'recordes'] as const;
type Aba = (typeof ABAS)[number];

type Props = {
  historia: Historia;
  retrospecto: Retrospecto;
  conquistas: readonly { chave: string; nome: string; como: string; feita: boolean }[];
  competicoes: readonly { chave: string; nome: string }[];
  /** Listas de marcas na ordem da tela: artilheiros, jardas de passe. */
  marcas: readonly { tipo: string; nome: string }[];
  nomeDe: (clubeId: string) => string;
};

/** Conquistas, retrospecto do técnico e o livro de recordes, iguais nos dois esportes. */
export const Recordes = ({
  historia,
  retrospecto: r,
  conquistas,
  competicoes,
  marcas,
  nomeDe,
}: Props) => {
  const { t } = useTranslation();
  const comTitulos = competicoes.filter((c) => historia.titulos[c.chave] !== undefined);
  const [aba, setAba] = useState<Aba>('conquistas');
  const [escolhida, setEscolhida] = useState('');
  const competicao = comTitulos.find((c) => c.chave === escolhida) ?? comTitulos[0];
  const comMarcas = marcas
    .map((m) => ({ ...m, itens: historia.marcas.filter((x) => x.tipo === m.tipo) }))
    .filter((m) => m.itens.length > 0);
  const placar = (p: Placar | null): string =>
    p === null
      ? '—'
      : t('recordes.placar', {
          vencedor: nomeDe(p.vencedor),
          pro: p.pro,
          contra: p.contra,
          perdedor: nomeDe(p.perdedor),
        });
  const registro = (v: number, e: number, d: number): string => t('recordes.registro', { v, e, d });
  return (
    <div className={estilos.tela}>
      <Escolha
        legenda={t('recordes.titulo')}
        valor={aba}
        aoMudar={setAba}
        opcoes={ABAS.map((a) => ({ valor: a, rotulo: t(`recordes.aba.${a}`) }))}
      />
      {aba === 'conquistas' ? (
        <section className={comum.cartao} aria-labelledby="recordes-conquistas">
          <h2 id="recordes-conquistas" className={comum.rotulo}>
            {t('recordes.conquistas', {
              n: conquistas.filter((c) => c.feita).length,
              total: conquistas.length,
            })}
          </h2>
          <ul className={estilos.conquistas}>
            {[...conquistas]
              .sort((a, b) => Number(b.feita) - Number(a.feita))
              .map((c) => (
                <li
                  key={c.chave}
                  className={c.feita ? `${estilos.conquista} ${estilos.feita}` : estilos.conquista}
                >
                  <span
                    role="img"
                    aria-label={t(c.feita ? 'recordes.conquistada' : 'recordes.porConquistar')}
                  >
                    {c.feita ? '★' : '☆'}
                  </span>
                  <strong>{c.nome}</strong>
                  <span>{c.como}</span>
                </li>
              ))}
          </ul>
        </section>
      ) : (
        <>
          <section className={comum.cartao} aria-labelledby="recordes-retrospecto">
            <h2 id="recordes-retrospecto" className={comum.rotulo}>
              {t('recordes.retrospecto')}
            </h2>
            <dl className={estilos.dados}>
              <dt>{t('recordes.jogos')}</dt>
              <dd className={comum.numero}>{registro(r.vitorias, r.empates, r.derrotas)}</dd>
              <dt>{t('recordes.classicos')}</dt>
              <dd className={comum.numero}>{registro(...r.classicos)}</dd>
              <dt>{t('recordes.melhor')}</dt>
              <dd>{placar(r.melhor)}</dd>
              <dt>{t('recordes.pior')}</dt>
              <dd>{placar(r.pior)}</dd>
            </dl>
          </section>

          {competicao === undefined ? (
            <p className={comum.suave}>{t('recordes.vazio')}</p>
          ) : (
            <section
              className={`${comum.cartao} ${comum.pilha}`}
              aria-labelledby="recordes-campeoes"
            >
              <h2 id="recordes-campeoes" className={comum.rotulo}>
                {t('recordes.campeoes')}
              </h2>
              <label className={comum.campo}>
                <span className={comum.rotulo}>{t('recordes.competicao')}</span>
                <select
                  value={competicao.chave}
                  onChange={(e) => {
                    setEscolhida(e.target.value);
                  }}
                >
                  {comTitulos.map((c) => (
                    <option key={c.chave} value={c.chave}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </label>
              <ol className={estilos.lista}>
                {maioresCampeoes(historia, competicao.chave, 5).map((c) => (
                  <li key={c.clubeId}>
                    <span>{nomeDe(c.clubeId)}</span>
                    <span className={comum.numero}>
                      {t('recordes.titulos', { count: c.titulos })}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {comMarcas.map((m) => (
            <section key={m.tipo} className={comum.cartao} aria-label={m.nome}>
              <h2 className={comum.rotulo}>{m.nome}</h2>
              <ol className={estilos.lista}>
                {m.itens.map((x) => (
                  <li key={`${x.nome}-${x.clubeId}-${String(x.ano)}`}>
                    <span>
                      {t('recordes.autor', { nome: x.nome, clube: nomeDe(x.clubeId), ano: x.ano })}
                    </span>
                    <strong className={comum.numero}>{x.valor}</strong>
                  </li>
                ))}
              </ol>
            </section>
          ))}

          {historia.goleadas.length > 0 && (
            <section className={comum.cartao} aria-labelledby="recordes-goleadas">
              <h2 id="recordes-goleadas" className={comum.rotulo}>
                {t('recordes.goleadas')}
              </h2>
              <ol className={estilos.lista}>
                {historia.goleadas.map((p) => (
                  <li key={`${String(p.ano)}-${p.vencedor}-${p.perdedor}-${String(p.pro)}`}>
                    <span>{placar(p)}</span>
                    <span className={comum.suave}>{t('recordes.ano', { n: p.ano })}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </div>
  );
};
