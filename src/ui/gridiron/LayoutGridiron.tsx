import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { meuJogo } from '../../engine/gridiron/jogo/semana';
import { usePreferencias } from '../../state/preferencias';
import { calcular as noMotor } from '../../worker/motor';
import { AjudaDoTeclado } from '../componentes/AjudaDoTeclado';
import { BotaoDeAvancar } from '../componentes/BotaoDeAvancar';
import comum from '../componentes/comum.module.css';
import { pintura } from '../jogo/pintura';
import { useCalculoGridiron } from '../jogo/useCalculo';
import { useAtalhos, useTeclado } from '../jogo/teclado';
import estilos from '../telas/layout/LayoutDoJogo.module.css';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';
import { useNomeDaLiga } from './nomes';

const ABAS = [
  { para: '/gridiron', chave: 'gridiron.abas.quadro', acao: 'mesa' },
  { para: '/gridiron/elenco', chave: 'gridiron.abas.elenco', acao: 'elenco' },
  { para: '/gridiron/plano', chave: 'gridiron.abas.plano', acao: 'plano' },
  { para: '/gridiron/mercado', chave: 'gridiron.abas.mercado', acao: 'mercado' },
  { para: '/gridiron/tabela', chave: 'gridiron.abas.tabela', acao: 'tabela' },
  { para: '/gridiron/clube', chave: 'gridiron.abas.clube', acao: 'clube' },
] as const;

/** Moldura da carreira do gridiron: o mesmo topo nas cores do time, menu e JOGAR do futebol. */
export const LayoutGridiron = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const nomeDaLiga = useNomeDaLiga();
  const local = useLocation();
  const navegar = useNavigate();
  const teclas = usePreferencias((p) => p.atalhos);
  const [ajuda, setAjuda] = useState(false);
  const { ocupado, calcular } = useCalculoGridiron();
  const temJogo = meuJogo(save) !== null;

  const jogar = (): void => {
    if (temJogo) {
      void navegar('/gridiron/rodada');
      return;
    }
    // Folga ou eliminado: a semana passa sozinha até o próximo jogo ou o fim da temporada.
    calcular(
      () =>
        noMotor(
          (m) => m.passarSemana(save),
          (aqui) => aqui.passarSemana(save),
        ),
      (depois) => {
        if (depois.fase === 'fim') void navegar('/gridiron/fim');
      },
    );
  };

  useTeclado(jogar);
  const ir = (para: string) => () => {
    setAjuda(false);
    void navegar(para);
  };
  useAtalhos({
    ...Object.fromEntries(ABAS.map((a) => [teclas[a.acao], ir(a.para)])),
    [teclas.jogar]: jogar,
    [teclas.opcoes]: ir('/opcoes'),
    '?': () => {
      setAjuda((v) => !v);
    },
    escape: () => {
      setAjuda(false);
    },
  });

  return (
    <div className={estilos.moldura} style={pintura(time.cores)}>
      {ajuda && (
        <AjudaDoTeclado
          aoFechar={() => {
            setAjuda(false);
          }}
          atalhos={[
            ...ABAS.map((a) => ({ tecla: teclas[a.acao].toUpperCase(), texto: t(a.chave) })),
            { tecla: teclas.jogar.toUpperCase(), texto: t('botao.jogar') },
            { tecla: t('teclado.espaco'), texto: t('botao.jogar') },
            { tecla: teclas.opcoes.toUpperCase(), texto: t('teclado.opcoes') },
            { tecla: '?', texto: t('teclado.titulo') },
          ]}
        />
      )}
      <header className={estilos.cabecalho}>
        <Capacete cores={time.cores} tamanho={38} />
        <div className={estilos.identidade}>
          <strong className={estilos.nomeClube}>{time.nome}</strong>
          <span>
            {nomeDaLiga(time.liga, time.divisao)} · {t('gridiron.ano', { n: save.ano })}
          </span>
        </div>
        <span className={`${estilos.semana} ${comum.numero}`}>
          {t('gridiron.semana', { n: save.semana + 1 })}
        </span>
      </header>
      <nav className={estilos.menu} aria-label={t('abas.rotulo')}>
        {ABAS.map((a) => (
          <NavLink
            key={a.para}
            to={a.para}
            end
            aria-keyshortcuts={teclas[a.acao].toUpperCase()}
            className={comum.secundario}
          >
            {t(a.chave)}
            <kbd className={estilos.tecla} aria-hidden="true">
              {teclas[a.acao].toUpperCase()}
            </kbd>
          </NavLink>
        ))}
      </nav>
      <main key={local.pathname} className={estilos.conteudo}>
        <Outlet />
      </main>
      <div className={estilos.acao}>
        {temJogo ? (
          <Link to="/gridiron/rodada" className={comum.principal}>
            {t('botao.jogar')}
          </Link>
        ) : (
          <BotaoDeAvancar ocupado={ocupado} aguarde="semana" aoTocar={jogar}>
            {t('gridiron.rodada.avancar')}
          </BotaoDeAvancar>
        )}
      </div>
    </div>
  );
};
