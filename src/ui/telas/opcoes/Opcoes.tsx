import { useState, useTransition, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useJogo } from '../../../state/jogo';
import { esquecerEdicoes, esquecerLeituras } from '../../../state/leitura';
import { ehSaveGridiron } from '../../../engine/gridiron/jogo/save';
import { useDicas } from '../../../state/dicas';
import { useDesafio } from '../../../state/desafio';
import { useGridiron } from '../../../state/gridiron';
import {
  apagarTudo,
  dadosDoGridiron,
  dadosDoJogo,
  importarGridiron,
  importarJogo,
} from '../../../state/persistencia';
import { usePreferencias, type Tema, type VelocidadePadrao } from '../../../state/preferencias';
import { Escolha } from '../../componentes/Escolha';
import comum from '../../componentes/comum.module.css';
import { baixarJson, lerArquivoJson } from '../../jogo/arquivo';
import { tocar } from '../../som';
import { AtalhosDeTeclado } from './AtalhosDeTeclado';
import estilos from './Opcoes.module.css';

type Aviso = 'exportado' | 'importado' | 'importInvalido' | 'semSave' | 'apagado' | null;

/** Opções: som, velocidade, tema, movimento e os dados guardados no aparelho (doc 06). */
export const Opcoes = () => {
  const { t } = useTranslation();
  const p = usePreferencias();
  const temDicaLida = useDicas((d) => d.lidas.length > 0);
  const zerarDicas = useDicas((d) => d.zerar);
  const sair = useJogo((s) => s.sair);
  const sairGridiron = useGridiron((s) => s.sair);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, iniciar] = useTransition();

  const exportar = (esporte: 'futebol' | 'gridiron') => (): void => {
    iniciar(async () => {
      const dados = esporte === 'futebol' ? await dadosDoJogo('auto') : await dadosDoGridiron();
      if (dados === null) {
        setAviso('semSave');
        return;
      }
      baixarJson(dados, esporte === 'futebol' ? 'prancheta-jogo.json' : 'prancheta-gridiron.json');
      setAviso('exportado');
    });
  };

  const importar = (e: ChangeEvent<HTMLInputElement>): void => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (arquivo === undefined) return;
    iniciar(async () => {
      const dados = await lerArquivoJson(arquivo);
      // O arquivo diz de que esporte é; cada um tem a própria validação.
      const ok =
        dados !== null &&
        (ehSaveGridiron(dados) ? await importarGridiron(dados) : await importarJogo(dados));
      esquecerLeituras();
      setAviso(ok ? 'importado' : 'importInvalido');
    });
  };

  const apagar = (): void => {
    iniciar(async () => {
      await apagarTudo();
      useDesafio.getState().apagar();
      zerarDicas();
      esquecerLeituras();
      esquecerEdicoes();
      sair();
      sairGridiron();
      setConfirmando(false);
      setAviso('apagado');
    });
  };

  return (
    <main className={estilos.tela}>
      <Link to="/" className={comum.voltar}>
        ‹ {t('comum.voltar')}
      </Link>
      <h1 className={comum.titulo}>{t('opcoes.titulo')}</h1>

      <section className={`${comum.cartao} ${estilos.secao}`}>
        <Escolha<'sim' | 'nao'>
          legenda={t('opcoes.som')}
          opcoes={[
            { valor: 'nao', rotulo: t('opcoes.desligado') },
            { valor: 'sim', rotulo: t('opcoes.ligado') },
          ]}
          valor={p.som ? 'sim' : 'nao'}
          aoMudar={(v) => {
            p.mudar({ som: v === 'sim' });
            if (v === 'sim')
              queueMicrotask(() => {
                tocar('apitoInicial');
              });
          }}
        />
        <Escolha<'1' | '2' | '4'>
          legenda={t('opcoes.velocidade')}
          opcoes={(['1', '2', '4'] as const).map((v) => ({ valor: v, rotulo: `${v}×` }))}
          valor={p.velocidade === 1 ? '1' : p.velocidade === 2 ? '2' : '4'}
          aoMudar={(v) => {
            const velocidade: VelocidadePadrao = v === '1' ? 1 : v === '2' ? 2 : 4;
            p.mudar({ velocidade });
          }}
        />
        <Escolha<Tema>
          legenda={t('opcoes.tema')}
          opcoes={[
            { valor: 'auto', rotulo: t('opcoes.automatico') },
            { valor: 'claro', rotulo: t('opcoes.claro') },
            { valor: 'escuro', rotulo: t('opcoes.escuro') },
          ]}
          valor={p.tema}
          aoMudar={(tema) => {
            p.mudar({ tema });
          }}
        />
        <Escolha<'sim' | 'nao'>
          legenda={t('opcoes.movimento')}
          opcoes={[
            { valor: 'nao', rotulo: t('opcoes.movimentoNormal') },
            { valor: 'sim', rotulo: t('opcoes.movimentoReduzido') },
          ]}
          valor={p.menosMovimento ? 'sim' : 'nao'}
          aoMudar={(v) => {
            p.mudar({ menosMovimento: v === 'sim' });
          }}
        />
        <button
          type="button"
          className={comum.secundario}
          disabled={!temDicaLida}
          onClick={zerarDicas}
        >
          {t(temDicaLida ? 'opcoes.dicasDeNovo' : 'opcoes.dicasLigadas')}
        </button>
        <div>
          <p className={comum.rotulo}>{t('opcoes.idioma')}</p>
          <p>{t('opcoes.portugues')}</p>
        </div>
      </section>

      <AtalhosDeTeclado />

      <section className={`${comum.cartao} ${estilos.secao}`}>
        <h2 className={comum.rotulo}>{t('opcoes.dados')}</h2>
        <p className={comum.suave}>{t('opcoes.explicaDados')}</p>
        <div className={estilos.acoes}>
          <button
            type="button"
            className={comum.secundario}
            onClick={exportar('futebol')}
            disabled={ocupado}
          >
            {t('opcoes.exportar')}
          </button>
          <button
            type="button"
            className={comum.secundario}
            onClick={exportar('gridiron')}
            disabled={ocupado}
          >
            {t('opcoes.exportarGridiron')}
          </button>
          <label className={`${comum.secundario} ${estilos.arquivo}`}>
            {t('opcoes.importar')}
            <input type="file" accept="application/json,.json" onChange={importar} />
          </label>
        </div>
        {confirmando ? (
          <>
            <p className={comum.aviso}>{t('opcoes.confirmaApagar')}</p>
            <div className={estilos.acoes}>
              <button
                type="button"
                className={`${comum.secundario} ${comum.aviso}`}
                onClick={apagar}
                disabled={ocupado}
              >
                {t('opcoes.simApagar')}
              </button>
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  setConfirmando(false);
                }}
              >
                {t('comum.cancelar')}
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              setConfirmando(true);
            }}
          >
            {t('opcoes.apagar')}
          </button>
        )}
        <p role="status" className={comum.suave}>
          {aviso === null ? '' : t(`opcoes.aviso.${aviso}`)}
        </p>
      </section>
    </main>
  );
};
