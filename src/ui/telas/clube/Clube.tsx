import { useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useJogo } from '../../../state/jogo';
import { esquecerLeituras } from '../../../state/leitura';
import { salvarJogo, type Espaco } from '../../../state/persistencia';
import { DicaDoAuxiliar } from '../../componentes/DicaDoAuxiliar';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import estilos from './Clube.module.css';
import { Carreira } from './Carreira';
import { Banco, Caixa, Diretoria, Estadio, Estrutura } from './Financas';

const MANUAIS: readonly Espaco[] = ['espaco-1', 'espaco-2', 'espaco-3'];

/** Clube (doc 06): caixa, banco, estádio, estrutura, diretoria, carreira e salvar. */
export const Clube = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const { save } = useMeuJogo();
  const sair = useJogo((s) => s.sair);
  const [salvo, setSalvo] = useState<Espaco | null>(null);
  const [salvando, iniciar] = useTransition();

  const salvar = (espaco: Espaco): void => {
    iniciar(async () => {
      await salvarJogo(espaco, save);
      esquecerLeituras();
      setSalvo(espaco);
    });
  };

  return (
    <div className={estilos.tela}>
      <DicaDoAuxiliar dica="clube" temporada={save.temporada} />
      <Diretoria />
      <Carreira />
      <Caixa />
      <Banco />
      <Estadio />
      <Estrutura />
      {save.desafio === null && (
        <section className={comum.cartao}>
          <h2 className={comum.rotulo}>{t('clube.salvar')}</h2>
          <p className={comum.suave}>{t('clube.explicaSalvar')}</p>
          <div className={estilos.espacos}>
            {MANUAIS.map((e, i) => (
              <button
                key={e}
                type="button"
                className={comum.secundario}
                disabled={salvando}
                onClick={() => {
                  salvar(e);
                }}
              >
                {t('clube.espaco', { n: i + 1 })}
              </button>
            ))}
          </div>
          {salvo !== null && (
            <p role="status">{t('clube.salvoEm', { n: MANUAIS.indexOf(salvo) + 1 })}</p>
          )}
        </section>
      )}
      <section className={comum.cartao}>
        <button
          type="button"
          className={comum.secundario}
          onClick={() => {
            sair();
            void navegar('/');
          }}
        >
          {t('clube.sair')}
        </button>
      </section>
    </div>
  );
};
