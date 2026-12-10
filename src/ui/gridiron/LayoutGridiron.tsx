import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { concluirSemana, meuJogo, pularSemanasSemJogo } from '../../engine/gridiron/jogo/semana';
import { useGridiron } from '../../state/gridiron';
import { AjudaDoTeclado } from '../componentes/AjudaDoTeclado';
import comum from '../componentes/comum.module.css';
import { useAtalhos, useTeclado } from '../jogo/teclado';
import estilos from '../telas/layout/LayoutDoJogo.module.css';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';
import { useNomeDaLiga } from './nomes';

const ABAS = [
  { para: '/gridiron', chave: 'gridiron.abas.quadro', icone: '▤', fim: true, tecla: 'q' },
  { para: '/gridiron/elenco', chave: 'gridiron.abas.elenco', icone: '◫', fim: false, tecla: 'e' },
  { para: '/gridiron/plano', chave: 'gridiron.abas.plano', icone: '✎', fim: false, tecla: 'p' },
  { para: '/gridiron/tabela', chave: 'gridiron.abas.tabela', icone: '☰', fim: false, tecla: 't' },
  { para: '/gridiron/clube', chave: 'gridiron.abas.clube', icone: '⌂', fim: false, tecla: 'c' },
] as const;

/** Moldura da carreira do gridiron: mesmas abas e o mesmo JOGAR do futebol. */
export const LayoutGridiron = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const nomeDaLiga = useNomeDaLiga();
  const local = useLocation();
  const navegar = useNavigate();
  const [ajuda, setAjuda] = useState(false);
  const temJogo = meuJogo(save) !== null;

  const jogar = (): void => {
    if (temJogo) {
      void navegar('/gridiron/rodada');
      return;
    }
    // Folga ou eliminado: a semana passa sozinha até o próximo jogo ou o fim da temporada.
    const depois = pularSemanasSemJogo(concluirSemana(save));
    definir(depois);
    if (depois.fase === 'fim') void navegar('/gridiron/fim');
  };

  useTeclado(jogar);
  const ir = (para: string) => () => {
    setAjuda(false);
    void navegar(para);
  };
  useAtalhos({
    ...Object.fromEntries(ABAS.map((a) => [a.tecla, ir(a.para)])),
    j: jogar,
    o: ir('/opcoes'),
    '?': () => {
      setAjuda((v) => !v);
    },
    escape: () => {
      setAjuda(false);
    },
  });

  return (
    <div className={estilos.moldura}>
      {ajuda && (
        <AjudaDoTeclado
          aoFechar={() => {
            setAjuda(false);
          }}
          atalhos={[
            ...ABAS.map((a) => ({ tecla: a.tecla.toUpperCase(), texto: t(a.chave) })),
            { tecla: 'J', texto: t('botao.jogar') },
            { tecla: t('teclado.espaco'), texto: t('botao.jogar') },
            { tecla: 'O', texto: t('teclado.opcoes') },
            { tecla: '?', texto: t('teclado.titulo') },
          ]}
        />
      )}
      <header className={estilos.cabecalho}>
        <Capacete cores={time.cores} tamanho={38} />
        <div className={estilos.identidade}>
          <strong className={estilos.nomeClube}>{time.nome}</strong>
          <span className={comum.suave}>
            {nomeDaLiga(time.liga, time.divisao)} · {t('gridiron.ano', { n: save.ano })}
          </span>
        </div>
        <span className={`${estilos.semana} ${comum.numero}`}>
          {t('gridiron.semana', { n: save.semana + 1 })}
        </span>
      </header>
      <main key={local.pathname} className={estilos.conteudo}>
        <Outlet />
      </main>
      <div className={estilos.acao}>
        {temJogo ? (
          <Link to="/gridiron/rodada" className={comum.principal}>
            {t('botao.jogar')}
          </Link>
        ) : (
          <button type="button" className={comum.principal} onClick={jogar}>
            {t('gridiron.rodada.avancar')}
          </button>
        )}
      </div>
      <nav className={estilos.abas} aria-label={t('abas.rotulo')}>
        {ABAS.map((a) => (
          <NavLink
            key={a.para}
            to={a.para}
            end={a.fim}
            aria-keyshortcuts={a.tecla.toUpperCase()}
            className={({ isActive }) =>
              isActive ? `${estilos.aba} ${estilos.ativa}` : estilos.aba
            }
          >
            <span aria-hidden="true" className={estilos.icone}>
              {a.icone}
            </span>
            {t(a.chave)}
            <kbd className={estilos.tecla} aria-hidden="true">
              {a.tecla.toUpperCase()}
            </kbd>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
