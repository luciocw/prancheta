import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ampliarEstadio,
  definirIngresso,
  investirEstrutura,
  limiteDeEmprestimo,
  pagarEmprestimo,
  pegarEmprestimo,
  type Acao,
} from '../../../engine/futebol/economia/acoes';
import { ECONOMIA, ingressoSugerido } from '../../../engine/futebol/economia/parametros';
import { nivelDoClube } from '../../../engine/futebol/mundo/piramide';
import { proximaAmpliacao } from '../../../engine/futebol/economia/virada';
import { objetivoDoClube } from '../../../engine/futebol/jogo/consultas';
import { CATEGORIAS_DO_CAIXA } from '../../../engine/futebol/jogo/tipos';
import { frase } from '../../../i18n/frases';
import { useJogo } from '../../../state/jogo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro, lerValor, pessoas } from '../../jogo/dinheiro';
import estilos from './Clube.module.css';

/** Mensagem de retorno de uma ação: o motivo da recusa ou "Feito". */
const useAplicar = (): [string | null, (r: Acao) => void] => {
  const { t } = useTranslation();
  const definir = useJogo((s) => s.definir);
  const [mensagem, setMensagem] = useState<string | null>(null);
  return [
    mensagem,
    (r) => {
      if (!r.ok) {
        setMensagem(t(`motivo.${r.motivo}`));
        return;
      }
      definir(r.save);
      setMensagem(t('clube.feito'));
    },
  ];
};

/** Caixa: saldo, barras do resultado das últimas semanas e extrato por categoria. */
export const Caixa = () => {
  const { t } = useTranslation();
  const { clube } = useMeuJogo();
  const f = clube.financas;
  const linhas = f.extrato;
  const resultados = linhas.map((l) => Object.values(l.lancamentos).reduce((a, v) => a + v, 0));
  const maior = Math.max(1, ...resultados.map(Math.abs));
  const total = new Map<string, number>();
  for (const l of linhas)
    for (const [k, v] of Object.entries(l.lancamentos)) total.set(k, (total.get(k) ?? 0) + v);
  return (
    <section className={`${comum.cartao} ${comum.pilha}`}>
      <h2 className={comum.rotulo}>{t('clube.caixa')}</h2>
      <p className={`${estilos.grande} ${f.saldo < 0 ? comum.aviso : ''}`}>
        {t('clube.saldo', { valor: dinheiro(f.saldo) })}
      </p>
      {linhas.length > 0 && (
        <>
          <p className={comum.rotulo}>{t('clube.ultimasSemanas')}</p>
          <ol className={estilos.barras}>
            {linhas.map((l, i) => {
              const v = resultados[i] ?? 0;
              return (
                <li
                  key={`${String(l.temporada)}:${String(l.semana)}`}
                  aria-label={`${t('clube.semana', { n: l.semana })}: ${dinheiro(v)}`}
                  title={`${t('clube.semana', { n: l.semana })}: ${dinheiro(v)}`}
                >
                  <span
                    data-sinal={v < 0 ? 'negativo' : 'positivo'}
                    style={{ height: `${String(Math.max(2, (Math.abs(v) / maior) * 100))}%` }}
                  />
                </li>
              );
            })}
          </ol>
          <p className={comum.rotulo}>{t('clube.extrato')}</p>
          <dl className={estilos.extrato}>
            {CATEGORIAS_DO_CAIXA.filter((c) => total.has(c)).map((c) => (
              <div key={c}>
                <dt>{t(`clube.categoria.${c}`)}</dt>
                <dd className={comum.numero}>{dinheiro(total.get(c) ?? 0)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
};

export const Banco = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const [mensagem, aplicar] = useAplicar();
  const [quanto, setQuanto] = useState('');
  const f = clube.financas;
  const juros = Math.round((f.divida + Math.max(0, -f.saldo)) * ECONOMIA.juros);
  const v = lerValor(quanto) ?? 0;
  return (
    <section className={`${comum.cartao} ${comum.pilha}`}>
      <h2 className={comum.rotulo}>{t('clube.banco')}</h2>
      <p className={comum.numero}>
        {t('clube.limite', { valor: dinheiro(limiteDeEmprestimo(save, clube)) })}
      </p>
      <p className={comum.numero}>{t('clube.divida', { valor: dinheiro(f.divida) })}</p>
      <p className={comum.numero}>{t('clube.juros', { valor: dinheiro(juros) })}</p>
      <div className={comum.acoes}>
        <label className={comum.campo}>
          <span className={comum.rotulo}>{t('clube.quanto')}</span>
          <input
            inputMode="numeric"
            value={quanto}
            onChange={(e) => {
              setQuanto(e.target.value);
            }}
          />
        </label>
        <button
          type="button"
          className={comum.secundario}
          onClick={() => {
            aplicar(pegarEmprestimo(save, clube.id, v));
          }}
        >
          {t('clube.pegar')}
        </button>
        <button
          type="button"
          className={comum.secundario}
          onClick={() => {
            aplicar(pagarEmprestimo(save, clube.id, v));
          }}
        >
          {t('clube.pagar')}
        </button>
      </div>
      {mensagem !== null && <p role="status">{mensagem}</p>}
    </section>
  );
};

export const Estadio = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const [mensagem, aplicar] = useAplicar();
  const f = clube.financas;
  const [ingresso, setIngresso] = useState(String(f.ingresso));
  const obra = proximaAmpliacao(f.capacidade);
  return (
    <section className={`${comum.cartao} ${comum.pilha}`}>
      <h2 className={comum.rotulo}>{t('clube.estadio')}</h2>
      <p className={estilos.grande}>{t('clube.capacidade', { n: pessoas(f.capacidade) })}</p>
      {f.ultimoPublico > 0 && (
        <p className={comum.numero}>{t('clube.ultimoPublico', { n: pessoas(f.ultimoPublico) })}</p>
      )}
      <div className={comum.acoes}>
        <label className={comum.campo}>
          <span className={comum.rotulo}>
            {t('clube.ingresso')} ·{' '}
            {t('clube.sugerido', { valor: dinheiro(ingressoSugerido(nivelDoClube(save, clube))) })}
          </span>
          <input
            inputMode="numeric"
            value={ingresso}
            onChange={(e) => {
              setIngresso(e.target.value);
            }}
          />
        </label>
        <button
          type="button"
          className={comum.secundario}
          onClick={() => {
            const r = definirIngresso(save, clube.id, lerValor(ingresso) ?? f.ingresso);
            if (r.ok) setIngresso(String(r.save.clubes[clube.id]?.financas.ingresso ?? f.ingresso));
            aplicar(r);
          }}
        >
          {t('clube.definir')}
        </button>
      </div>
      {f.obra !== null ? (
        <p>{t('clube.obra', { lugares: pessoas(f.obra.lugares), n: f.obra.semanas })}</p>
      ) : (
        obra !== null && (
          <>
            <button
              type="button"
              className={comum.secundario}
              onClick={() => {
                aplicar(ampliarEstadio(save, clube.id));
              }}
            >
              {t('clube.ampliar', { lugares: pessoas(obra.lugares), custo: dinheiro(obra.custo) })}
            </button>
            <p className={comum.suave}>{t('clube.prazo', { n: ECONOMIA.obraSemanas })}</p>
          </>
        )
      )}
      {mensagem !== null && <p role="status">{mensagem}</p>}
    </section>
  );
};

export const Estrutura = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const [mensagem, aplicar] = useAplicar();
  const [quanto, setQuanto] = useState('');
  return (
    <section className={`${comum.cartao} ${comum.pilha}`}>
      <h2 className={comum.rotulo}>{t('clube.estrutura')}</h2>
      <p className={estilos.grande}>
        {t('clube.nivel', {
          n: clube.financas.estrutura.toLocaleString('pt-BR', { maximumFractionDigits: 1 }),
          max: ECONOMIA.estruturaMaxima,
        })}
      </p>
      <p className={comum.suave}>{t('clube.explicaEstrutura')}</p>
      <div className={comum.acoes}>
        <label className={comum.campo}>
          <span className={comum.rotulo}>{t('clube.quanto')}</span>
          <input
            inputMode="numeric"
            value={quanto}
            onChange={(e) => {
              setQuanto(e.target.value);
            }}
          />
        </label>
        <button
          type="button"
          className={comum.secundario}
          onClick={() => {
            aplicar(investirEstrutura(save, clube.id, lerValor(quanto) ?? 0));
          }}
        >
          {t('clube.investir')}
        </button>
      </div>
      {mensagem !== null && <p role="status">{mensagem}</p>}
    </section>
  );
};

/** Nível da confiança para cor e frase: alta acima de 60, baixa abaixo de 30. */
export const nivelDeConfianca = (c: number): 'alta' | 'media' | 'baixa' =>
  c >= 60 ? 'alta' : c >= 30 ? 'media' : 'baixa';

export const Diretoria = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const objetivo = objetivoDoClube(save, clube);
  const { confianca, baixa } = clube.diretoria;
  const nivel = nivelDeConfianca(confianca);
  const semente = `${String(save.temporada)}:${String(save.dataAtual)}`;
  return (
    <section className={`${comum.cartao} ${comum.pilha}`}>
      <h2 className={comum.rotulo}>{t('clube.diretoria')}</h2>
      <p>
        <strong>{t(`objetivo.${objetivo}`)}</strong>
      </p>
      <p className={comum.suave}>
        {frase(`diretoria.objetivo_${objetivo}`, String(save.temporada))}
      </p>
      <p className={comum.numero}>{t('clube.confianca', { n: Math.round(confianca) })}</p>
      <div
        className={estilos.confianca}
        data-nivel={nivel}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(confianca)}
        aria-label={t('clube.confianca', { n: Math.round(confianca) })}
      >
        <span style={{ width: `${String(Math.round(confianca))}%` }} />
      </div>
      <p className={nivel === 'baixa' ? comum.aviso : undefined}>
        {baixa > 0
          ? frase('diretoria.ultimato', semente)
          : frase(`diretoria.confianca_${nivel}`, semente)}
      </p>
    </section>
  );
};
