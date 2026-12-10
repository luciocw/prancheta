import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LinhasDeCampo } from '../../componentes/LinhasDeCampo';
import logo from '../../marca/logo-empilhado-claro.svg';
import estilos from './Abertura.module.css';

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
        <nav className={estilos.menu}>
          <button type="button" className={estilos.principal} disabled aria-describedby="em-breve">
            {t('abertura.novoJogo')}
          </button>
          <span id="em-breve" className={estilos.emBreve}>
            {t('abertura.emBreve')}
          </span>
        </nav>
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
