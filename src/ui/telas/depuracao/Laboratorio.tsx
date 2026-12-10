import { useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { ResumoDepuracao } from '../../../engine/futebol/depuracao';
import { motor } from '../../../worker/motor';
import { TabelaLiga } from '../../componentes/TabelaLiga';
import estilos from './Laboratorio.module.css';

const DIVISOES = ['1', '2', '3', '4'] as const;

/** Tela de depuração da Fase 1: simula uma temporada do Brasil e mostra a tabela final. */
export const Laboratorio = () => {
  const { t } = useTranslation();
  const [semente, setSemente] = useState(1998);
  const [divisao, setDivisao] = useState(0);
  const [resumo, setResumo] = useState<{ dados: ResumoDepuracao; ms: number } | null>(null);
  const [simulando, iniciar] = useTransition();

  const simular = (): void => {
    iniciar(async () => {
      const inicio = performance.now();
      const dados = await motor().temporadaDeDepuracao(semente);
      setResumo({ dados, ms: Math.round(performance.now() - inicio) });
    });
  };

  const atual = resumo?.dados.divisoes[divisao];

  return (
    <main className={estilos.tela}>
      <header className={estilos.topo}>
        <Link to="/" className={estilos.voltar}>
          ‹ {t('laboratorio.voltar')}
        </Link>
        <h1 className={estilos.titulo}>{t('laboratorio.titulo')}</h1>
      </header>
      <p className={estilos.explicacao}>{t('laboratorio.explicacao')}</p>
      <div className={estilos.controles}>
        <label className={estilos.campo}>
          {t('laboratorio.semente')}
          <input
            type="number"
            inputMode="numeric"
            value={semente}
            onChange={(e) => {
              setSemente(Number(e.target.value) || 0);
            }}
          />
        </label>
        <button type="button" className={estilos.principal} onClick={simular} disabled={simulando}>
          {simulando ? t('laboratorio.simulando') : t('laboratorio.simular')}
        </button>
      </div>
      <div className={estilos.abas} role="tablist" aria-label={t('laboratorio.divisao')}>
        {DIVISOES.map((d, i) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={divisao === i}
            className={estilos.aba}
            onClick={() => {
              setDivisao(i);
            }}
          >
            {t(`divisao.BR.${d}`)}
          </button>
        ))}
      </div>
      {resumo !== null && atual !== undefined && (
        <section aria-live="polite">
          <p className={estilos.info}>
            {t('laboratorio.golsPorJogo', { gols: atual.golsPorJogo.toFixed(2) })} ·{' '}
            {t('laboratorio.tempo', { ms: resumo.ms })}
          </p>
          <TabelaLiga linhas={atual.linhas} sobem={atual.sobem} caem={atual.caem} />
        </section>
      )}
    </main>
  );
};
