import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LIGAS_GRIDIRON, type LigaGridiron } from '../../data/tipos';
import { aproveitamento, type LinhaGridiron } from '../../engine/gridiron/classificacao';
import { tabelaDaDivisao } from '../../engine/gridiron/jogo/consultas';
import { proximaFase } from '../../engine/gridiron/playoffs';
import { definicaoDoEstado, sementesDe } from '../../engine/gridiron/jogo/semana';
import type { EstadoDivisao, SaveGridiron } from '../../engine/gridiron/jogo/tipos';
import { Escolha } from '../componentes/Escolha';
import comum from '../componentes/comum.module.css';
import tabela from '../componentes/TabelaLiga.module.css';
import estilos from '../telas/tabela/Tabela.module.css';
import { Capacete } from './Capacete';
import { LideresDaDivisao } from './Numeros';
import { useMeuGridiron } from './contexto';
import proprio from './Gridiron.module.css';
import gestao from './Gestao.module.css';
import { useNomeDaLiga } from './nomes';
import { chaveDasRegras } from './regras';
import { RegrasDaDivisao } from './RegrasDaDivisao';

const pct = (l: LinhaGridiron): string => aproveitamento(l).toFixed(3).replace(/^0/, '');

/** Um grupo (conferência, divisão ou região) numa tabela compacta: V, D, %, PF, PC. */
const Grupo = ({
  save,
  nome,
  linhas,
  destaque,
  classificados,
  caem,
}: {
  save: SaveGridiron;
  nome: string | null;
  linhas: readonly LinhaGridiron[];
  destaque: string | null;
  classificados: ReadonlySet<string>;
  caem: boolean;
}) => {
  const { t } = useTranslation();
  const porId = new Map(save.times.map((x) => [x.id, x]));
  return (
    <section aria-label={nome ?? undefined}>
      {nome !== null && <h3 className={comum.rotulo}>{nome}</h3>}
      <div className={`${tabela.moldura} ${tabela.compacta}`}>
        <table className={tabela.tabela}>
          <thead>
            <tr>
              <th scope="col" className={tabela.num}>
                {t('tabela.posicao')}
              </th>
              <th scope="col" className={tabela.time}>
                {t('gridiron.tabela.colTime')}
              </th>
              <th scope="col" className={tabela.num}>
                {t('gridiron.tabela.colV')}
              </th>
              <th scope="col" className={tabela.num}>
                {t('gridiron.tabela.colD')}
              </th>
              <th scope="col" className={tabela.num}>
                {t('gridiron.tabela.colPct')}
              </th>
              <th scope="col" className={tabela.num}>
                {t('gridiron.tabela.colPF')}
              </th>
              <th scope="col" className={tabela.num}>
                {t('gridiron.tabela.colPC')}
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) => {
              const x = porId.get(l.timeId);
              return (
                <tr
                  key={l.timeId}
                  className={
                    [
                      classificados.has(l.timeId) ? tabela.acesso : '',
                      caem && i === linhas.length - 1 ? tabela.rebaixamento : '',
                      l.timeId === destaque ? tabela.destaque : '',
                    ].join(' ') || undefined
                  }
                  aria-current={l.timeId === destaque ? 'true' : undefined}
                >
                  <td className={tabela.num}>{i + 1}</td>
                  <td className={tabela.time}>
                    {x !== undefined && <Capacete cores={x.cores} tamanho={18} />}
                    <span className={tabela.nome}>
                      {l.timeId === destaque ? <strong>{x?.nome}</strong> : x?.nome}
                    </span>
                  </td>
                  <td className={tabela.num}>{l.vitorias}</td>
                  <td className={tabela.num}>
                    {l.derrotas}
                    {l.empates > 0 && `-${String(l.empates)}`}
                  </td>
                  <td className={tabela.num}>{pct(l)}</td>
                  <td className={tabela.num}>{l.pontosPro}</td>
                  <td className={tabela.num}>{l.pontosContra}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

/** A divisão inteira: grupos lado a lado e, depois da temporada regular, o mata-mata. */
const Divisao = ({
  save,
  d,
  destaque,
}: {
  save: SaveGridiron;
  d: EstadoDivisao;
  destaque: string | null;
}) => {
  const { t } = useTranslation();
  const nomeDaLiga = useNomeDaLiga();
  const porId = new Map(save.times.map((x) => [x.id, x]));
  const grupos = tabelaDaDivisao(save, d);
  const def = definicaoDoEstado(d);
  // Antes do primeiro jogo não há classificação: a marca só confundiria.
  const comecou = d.resultados.length > 0;
  const classificados = new Set(comecou ? sementesDe(save, d).flat() : []);
  const minha =
    destaque !== null && grupos.some((g) => g.classificacao.some((l) => l.timeId === destaque));
  return (
    <section aria-label={nomeDaLiga(d.liga, d.divisao)}>
      <h2 className={comum.rotulo}>{nomeDaLiga(d.liga, d.divisao)}</h2>
      <RegrasDaDivisao def={def} aberta={minha && !comecou} />
      {comecou && (
        <p className={gestao.legenda}>
          <span className={tabela.marcaAcesso}>
            {t(`gridiron.regras.${chaveDasRegras(d.liga, d.divisao)}.zona`)}
          </span>
          {def.caem > 0 && (
            <span className={tabela.marcaRebaixamento}>{t('gridiron.regras.caem')}</span>
          )}
        </p>
      )}
      <div className={estilos.quadro}>
        {grupos.map((g) => (
          <Grupo
            key={g.nome ?? 'unica'}
            save={save}
            nome={g.nome}
            linhas={g.classificacao}
            destaque={destaque}
            classificados={classificados}
            caem={comecou && def.caem > 0}
          />
        ))}
      </div>
      {proximaFase(def.formato, sementesDe(save, d), []) !== null && (
        <h3 className={comum.rotulo}>{t('gridiron.tabela.playoffs')}</h3>
      )}
      {proximaFase(def.formato, sementesDe(save, d), []) === null ? null : d.fases.length === 0 ? (
        <p className={comum.suave}>{t('gridiron.tabela.semPlayoffs')}</p>
      ) : (
        <ul className={proprio.lista}>
          {d.fases.flatMap((f) =>
            f.confrontos.map((c, i) => {
              const vencedor = f.vencedores[i];
              return (
                <li key={`${c.fase}-${c.casa}-${c.fora}`}>
                  <small className={comum.suave}>{t(`gridiron.tabela.fase.${c.fase}`)} · </small>
                  {c.casa === vencedor ? (
                    <strong>{porId.get(c.casa)?.nome}</strong>
                  ) : (
                    porId.get(c.casa)?.nome
                  )}
                  {' × '}
                  {c.fora === vencedor ? (
                    <strong>{porId.get(c.fora)?.nome}</strong>
                  ) : (
                    porId.get(c.fora)?.nome
                  )}
                </li>
              );
            }),
          )}
        </ul>
      )}
    </section>
  );
};

/** Tabela do gridiron: a minha liga inteira e, num seletor, as outras cinco. */
export const TabelaGridiron = () => {
  const { t } = useTranslation();
  const nomeDaLiga = useNomeDaLiga();
  const { save, time } = useMeuGridiron();
  const [liga, setLiga] = useState<LigaGridiron>(time.liga);
  const [ver, setVer] = useState<'tabela' | 'lideres'>('tabela');
  const divisoes = save.divisoes
    .filter((d) => d.liga === liga)
    // A minha divisão vem primeiro; as outras da liga, em ordem, embaixo.
    .sort(
      (a, b) =>
        Number(b.divisao === time.divisao && b.liga === time.liga) -
          Number(a.divisao === time.divisao && a.liga === time.liga) || a.divisao - b.divisao,
    );
  return (
    <div>
      <Escolha
        legenda={t('gridiron.tabela.outras')}
        valor={liga}
        aoMudar={setLiga}
        opcoes={LIGAS_GRIDIRON.map((l) => ({ valor: l, rotulo: t(`gridiron.liga.${l}`) }))}
      />
      <Escolha
        legenda={t('gridiron.numeros.ver')}
        valor={ver}
        aoMudar={setVer}
        opcoes={[
          { valor: 'tabela', rotulo: t('gridiron.numeros.tabela') },
          { valor: 'lideres', rotulo: t('gridiron.numeros.lideres') },
        ]}
      />
      {divisoes.map((d) =>
        ver === 'tabela' ? (
          <Divisao key={`${d.liga}-${String(d.divisao)}`} save={save} d={d} destaque={time.id} />
        ) : (
          <section
            key={`${d.liga}-${String(d.divisao)}`}
            aria-label={nomeDaLiga(d.liga, d.divisao)}
          >
            <h2 className={comum.rotulo}>{nomeDaLiga(d.liga, d.divisao)}</h2>
            <LideresDaDivisao save={save} d={d} destaque={time.id} />
          </section>
        ),
      )}
    </div>
  );
};
