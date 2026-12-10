import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { clubesDaCopa } from '../../../engine/futebol/copas/copas';
import { tabelaDaLiga } from '../../../engine/futebol/jogo/consultas';
import type { Piramide } from '../../../engine/futebol/jogo/tipos';
import { TabelaLiga } from '../../componentes/TabelaLiga';
import comum from '../../componentes/comum.module.css';
import { linhasComNomes } from '../../jogo/apoio';
import { useMeuJogo } from '../../jogo/contexto';
import { useNomeDaCopa } from '../../jogo/NomeDaCompeticao';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
import { CopaVista } from './Copa';
import estilos from './Tabela.module.css';

type Aba = 'liga' | 'copas' | 'artilharia' | 'outras';

/** Tabela: Liga, Copas, Artilharia e as outras divisões (de todos os países no Modo Mundo). */
export const Tabela = () => {
  const { t } = useTranslation();
  const nomeDaDivisao = useNomeDaDivisao();
  const nomeDaCopa = useNomeDaCopa();
  const { save, clube, liga } = useMeuJogo();
  const [aba, setAba] = useState<Aba>('liga');
  const [outraId, setOutraId] = useState(liga.id);
  const [piramideVista, setPiramide] = useState<Piramide>(liga.piramide);
  // As copas do meu clube primeiro; depois as outras.
  const copas = Object.values(save.copas).sort(
    (a, b) =>
      Number(clubesDaCopa(b).includes(clube.id)) - Number(clubesDaCopa(a).includes(clube.id)),
  );
  const [copaId, setCopaId] = useState<string | null>(null);
  const copa = save.copas[copaId ?? ''] ?? copas[0];
  const piramides = [...new Set(Object.values(save.competicoes).map((l) => l.piramide))];
  const ligas = Object.values(save.competicoes)
    .filter((l) => l.piramide === piramideVista)
    .sort((a, b) => a.divisao - b.divisao);
  const vista = aba === 'outras' ? (save.competicoes[outraId] ?? liga) : liga;

  const artilheiros = Object.entries(liga.artilharia)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20);

  return (
    <div className={estilos.tela}>
      <div className={comum.abas} role="tablist">
        {(['liga', 'copas', 'artilharia', 'outras'] as const).map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            className={comum.secundario}
            aria-selected={aba === a}
            onClick={() => {
              setAba(a);
            }}
          >
            {t(`tabela.aba.${a}`)}
          </button>
        ))}
      </div>
      {aba === 'outras' && piramides.length > 1 && (
        <div className={comum.abas} role="tablist" aria-label={t('tabela.pais')}>
          {piramides.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              className={comum.secundario}
              aria-selected={piramideVista === p}
              onClick={() => {
                setPiramide(p);
                const primeira = Object.values(save.competicoes).find(
                  (l) => l.piramide === p && l.divisao === 1,
                );
                if (primeira !== undefined) setOutraId(primeira.id);
              }}
            >
              {p === 'CLASSICO' ? t('novo.classico') : t(`pais.${p}`)}
            </button>
          ))}
        </div>
      )}
      {aba === 'outras' && (
        <div className={comum.abas} role="tablist" aria-label={t('tabela.divisoes')}>
          {ligas.map((l) => (
            <button
              key={l.id}
              type="button"
              role="tab"
              className={comum.secundario}
              aria-selected={vista.id === l.id}
              onClick={() => {
                setOutraId(l.id);
              }}
            >
              {nomeDaDivisao(l.piramide, l.divisao)}
            </button>
          ))}
        </div>
      )}
      {aba === 'copas' &&
        (copa === undefined ? (
          <p className={comum.suave}>{t('copa.semCopas')}</p>
        ) : (
          <>
            <div className={comum.abas} role="tablist">
              {copas.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  className={comum.secundario}
                  aria-selected={copa.id === c.id}
                  onClick={() => {
                    setCopaId(c.id);
                  }}
                >
                  {nomeDaCopa(c)}
                </button>
              ))}
            </div>
            <h2 className={comum.rotulo}>{nomeDaCopa(copa)}</h2>
            <CopaVista save={save} copa={copa} destaque={clube.id} />
          </>
        ))}
      {aba === 'artilharia' &&
        (artilheiros.length === 0 ? (
          <p className={comum.suave}>{t('tabela.semGols')}</p>
        ) : (
          <ol className={`${comum.cartao} ${estilos.artilharia}`}>
            {artilheiros.map(([id, gols]) => {
              const j = save.jogadores[id];
              const dono = Object.values(save.clubes).find((c) => c.elenco.includes(id));
              return (
                <li key={id} className={dono?.id === clube.id ? estilos.eu : undefined}>
                  <span>
                    {j?.nome} <small className={comum.suave}>{dono?.nome}</small>
                  </span>
                  <span className={comum.numero}>{gols}</span>
                </li>
              );
            })}
          </ol>
        ))}
      {(aba === 'liga' || aba === 'outras') && (
        <>
          <h2 className={comum.rotulo}>{nomeDaDivisao(vista.piramide, vista.divisao)}</h2>
          <TabelaLiga
            linhas={linhasComNomes(save, tabelaDaLiga(save, vista))}
            sobem={vista.sobem}
            caem={vista.caem}
            destaque={clube.id}
          />
        </>
      )}
    </div>
  );
};
