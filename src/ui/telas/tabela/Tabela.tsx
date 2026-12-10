import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { tabelaDaLiga } from '../../../engine/futebol/jogo/consultas';
import { TabelaLiga } from '../../componentes/TabelaLiga';
import comum from '../../componentes/comum.module.css';
import { linhasComNomes } from '../../jogo/apoio';
import { useMeuJogo } from '../../jogo/contexto';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
import estilos from './Tabela.module.css';

type Aba = 'liga' | 'artilharia' | 'outras';

/** Tabela: Liga, Artilharia e as outras divisões do país. Copas chegam na Fase 5. */
export const Tabela = () => {
  const { t } = useTranslation();
  const nomeDaDivisao = useNomeDaDivisao();
  const { save, clube, liga } = useMeuJogo();
  const [aba, setAba] = useState<Aba>('liga');
  const [outraId, setOutraId] = useState(liga.id);
  const ligas = Object.values(save.competicoes).sort((a, b) => a.divisao - b.divisao);
  const vista = aba === 'outras' ? (save.competicoes[outraId] ?? liga) : liga;

  const artilheiros = Object.entries(liga.artilharia)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20);

  return (
    <div className={estilos.tela}>
      <div className={comum.abas} role="tablist">
        {(['liga', 'artilharia', 'outras'] as const).map((a) => (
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
              {nomeDaDivisao(l.pais, l.divisao)}
            </button>
          ))}
        </div>
      )}
      {aba === 'artilharia' ? (
        artilheiros.length === 0 ? (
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
        )
      ) : (
        <>
          <h2 className={comum.rotulo}>{nomeDaDivisao(vista.pais, vista.divisao)}</h2>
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
