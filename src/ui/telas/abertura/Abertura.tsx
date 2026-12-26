import { Suspense, use, useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useJogo } from '../../../state/jogo';
import { useGridiron } from '../../../state/gridiron';
import { lerGridironSalvo, lerListaDeSaves } from '../../../state/leitura';
import { lerJogo } from '../../../state/persistencia';
import { LinhasDeCampo } from '../../componentes/LinhasDeCampo';
import logo from '../../marca/logo-empilhado-claro.svg';
import estilos from './Abertura.module.css';

const Menu = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const carregar = useJogo((s) => s.carregar);
  const saves = use(lerListaDeSaves());
  const gridiron = use(lerGridironSalvo());
  const carregarGridiron = useGridiron((s) => s.carregar);
  const [erro, setErro] = useState<string | null>(null);
  const [abrindo, iniciar] = useTransition();
  const temAutomatico = saves.some((s) => s.espaco === 'auto');

  const continuar = (): void => {
    iniciar(async () => {
      const lido = await lerJogo('auto');
      if (lido.tipo !== 'ok') {
        setErro(t('abertura.saveInvalido'));
        return;
      }
      carregar(lido.save);
      await navegar('/jogo');
    });
  };

  return (
    <nav className={estilos.menu}>
      {temAutomatico && (
        <button type="button" className={estilos.principal} onClick={continuar} disabled={abrindo}>
          {t('abertura.continuar')}
        </button>
      )}
      {gridiron.tipo === 'ok' && (
        <button
          type="button"
          className={temAutomatico ? estilos.secundario : estilos.principal}
          onClick={() => {
            carregarGridiron(gridiron.save);
            void navegar('/gridiron');
          }}
        >
          {t('gridiron.abertura.continuar')}
        </button>
      )}
      <Link
        to="/novo"
        className={temAutomatico || gridiron.tipo === 'ok' ? estilos.secundario : estilos.principal}
      >
        {t('abertura.novoJogo')}
      </Link>
      <Link to="/desafio" className={estilos.secundario}>
        {t('desafio.titulo')}
      </Link>
      {saves.length > 0 && (
        <Link to="/carregar" className={estilos.secundario}>
          {t('abertura.carregar')}
        </Link>
      )}
      <Link to="/editor" className={estilos.secundario}>
        {t('abertura.editor')}
      </Link>
      <Link to="/opcoes" className={estilos.secundario}>
        {t('abertura.opcoes')}
      </Link>
      {erro !== null && (
        <p role="alert" className={estilos.erro}>
          {erro}
        </p>
      )}
    </nav>
  );
};

export const Abertura = () => {
  const { t } = useTranslation();
  return (
    <main className={estilos.tela}>
      <LinhasDeCampo />
      <div className={estilos.conteudo}>
        <h1 className={estilos.titulo}>
          <img
            className={estilos.logo}
            src={logo}
            alt={`${t('app.nome')}. ${t('app.assinatura')}`}
            width={600}
            height={480}
          />
        </h1>
        <Suspense fallback={<div className={estilos.menu} aria-busy="true" />}>
          <Menu />
        </Suspense>
      </div>
      <footer className={estilos.rodape}>
        <Link to="/laboratorio" className={estilos.laboratorio}>
          {t('abertura.laboratorio')}
        </Link>
        <span>{t('app.versao', { versao: __VERSAO__ })}</span>
      </footer>
    </main>
  );
};
