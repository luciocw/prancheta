import { Suspense, use, useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { frase } from '../../../i18n/frases';
import { useJogo } from '../../../state/jogo';
import { esquecerLeituras, lerListaDeSaves } from '../../../state/leitura';
import { apagarJogo, lerJogo, type Espaco } from '../../../state/persistencia';
import comum from '../../componentes/comum.module.css';
import estilos from './Carregar.module.css';

const Lista = ({ aoApagar }: { aoApagar: () => void }) => {
  const { t, i18n } = useTranslation();
  const navegar = useNavigate();
  const carregar = useJogo((s) => s.carregar);
  const saves = use(lerListaDeSaves());
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<Espaco | null>(null);
  const [ocupado, iniciar] = useTransition();
  const data = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' });

  if (saves.length === 0) return <p className={comum.suave}>{frase('estado_vazio.saves', '0')}</p>;

  const abrir = (espaco: Espaco): void => {
    iniciar(async () => {
      const lido = await lerJogo(espaco);
      if (lido.tipo !== 'ok') {
        setErro(t('abertura.saveInvalido'));
        return;
      }
      carregar(lido.save);
      await navegar('/jogo');
    });
  };

  const apagar = (espaco: Espaco): void => {
    iniciar(async () => {
      await apagarJogo(espaco);
      esquecerLeituras();
      setConfirmando(null);
      aoApagar();
    });
  };

  return (
    <>
      <ul className={estilos.lista}>
        {saves.map((s) => (
          <li key={s.espaco} className={comum.cartao}>
            <p className={comum.rotulo}>
              {s.espaco === 'auto'
                ? t('carregar.automatico')
                : t('carregar.espaco', { n: s.espaco.slice(-1) })}
            </p>
            <p className={estilos.clube}>{s.clube}</p>
            <p className={comum.suave}>
              {t('carregar.detalhe', {
                tecnico: s.tecnico,
                temporada: s.temporada,
                semana: s.semana,
              })}{' '}
              · {data.format(s.salvoEm)}
            </p>
            <div className={estilos.acoes}>
              <button
                type="button"
                className={comum.secundario}
                disabled={ocupado}
                onClick={() => {
                  abrir(s.espaco);
                }}
              >
                {t('carregar.abrir')}
              </button>
              {confirmando === s.espaco ? (
                <button
                  type="button"
                  className={`${comum.secundario} ${comum.aviso}`}
                  disabled={ocupado}
                  onClick={() => {
                    apagar(s.espaco);
                  }}
                >
                  {t('carregar.confirmarApagar')}
                </button>
              ) : (
                <button
                  type="button"
                  className={comum.secundario}
                  onClick={() => {
                    setConfirmando(s.espaco);
                  }}
                >
                  {t('carregar.apagar')}
                </button>
              )}
            </div>
            {confirmando === s.espaco && (
              <p className={comum.aviso}>{frase('confirmacao.apagar_save', s.espaco)}</p>
            )}
          </li>
        ))}
      </ul>
      {erro !== null && (
        <p role="alert" className={comum.aviso}>
          {erro}
        </p>
      )}
    </>
  );
};

/** Carregar: os jogos salvos (automático e três espaços manuais). */
export const Carregar = () => {
  const { t } = useTranslation();
  const [versao, setVersao] = useState(0);
  return (
    <main className={estilos.tela}>
      <Link to="/" className={comum.voltar}>
        ‹ {t('comum.voltar')}
      </Link>
      <h1 className={comum.titulo}>{t('abertura.carregar')}</h1>
      <Suspense fallback={<p aria-busy="true">{t('comum.carregando')}</p>}>
        <Lista
          key={versao}
          aoApagar={() => {
            setVersao(versao + 1);
          }}
        />
      </Suspense>
    </main>
  );
};
