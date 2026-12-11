import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { AjudaDoTeclado } from '../../componentes/AjudaDoTeclado';
import { useAtalhos, useTeclado } from '../../jogo/teclado';
import estilos from './LayoutDoJogo.module.css';

export type AbaDoJogo = {
  para: string;
  rotulo: string;
  icone: string;
  /** A aba só fica acesa no caminho exato (o Início, que é o começo dos outros caminhos). */
  fim: boolean;
  tecla: string;
};

/** O botão do meio da barra: o que faz o jogo andar. */
export type Avancar =
  | { tipo: 'link'; para: string; rotulo: string }
  | { tipo: 'acao'; aoTocar: () => void; rotulo: string }
  /** Escalação inválida: o botão leva ao Elenco e mostra um alerta. */
  | { tipo: 'bloqueado'; para: string; rotulo: string; aviso: string };

type Props = {
  marca: ReactNode;
  nome: string;
  semana: string;
  /** Quatro abas: duas à esquerda do Avançar e duas à direita. */
  abas: readonly AbaDoJogo[];
  avancar: Avancar;
};

/**
 * Moldura das telas do jogo nos dois esportes (doc 06, seção 1): cabeçalho de uma linha e uma
 * barra inferior única com quatro abas e o botão Avançar largo no meio. No desktop, a barra vira
 * lateral e o Avançar fica fixo embaixo dela.
 */
export const Moldura = ({ marca, nome, semana, abas, avancar }: Props) => {
  const { t } = useTranslation();
  const local = useLocation();
  const navegar = useNavigate();
  const [ajuda, setAjuda] = useState(false);

  const seguir =
    avancar.tipo === 'link'
      ? () => {
          void navegar(avancar.para);
        }
      : avancar.tipo === 'acao'
        ? avancar.aoTocar
        : null;
  useTeclado(seguir);
  const ir = (para: string) => () => {
    setAjuda(false);
    void navegar(para);
  };
  // Atalhos (doc 06, seção 5): uma letra por aba, J avança, O abre as opções, ? mostra a lista.
  useAtalhos({
    ...Object.fromEntries(abas.map((a) => [a.tecla, ir(a.para)])),
    j: seguir,
    o: ir('/opcoes'),
    '?': () => {
      setAjuda((v) => !v);
    },
    escape: () => {
      setAjuda(false);
    },
  });

  const [esquerda, direita] = [abas.slice(0, 2), abas.slice(2)];
  const aba = (a: AbaDoJogo) => (
    <NavLink
      key={a.para}
      to={a.para}
      end={a.fim}
      aria-keyshortcuts={a.tecla.toUpperCase()}
      className={({ isActive }) => (isActive ? `${estilos.aba} ${estilos.ativa}` : estilos.aba)}
    >
      <span aria-hidden="true" className={estilos.icone}>
        {a.icone}
      </span>
      {a.rotulo}
      <kbd className={estilos.tecla} aria-hidden="true">
        {a.tecla.toUpperCase()}
      </kbd>
    </NavLink>
  );

  return (
    <div className={estilos.moldura}>
      {ajuda && (
        <AjudaDoTeclado
          aoFechar={() => {
            setAjuda(false);
          }}
          atalhos={[
            ...abas.map((a) => ({ tecla: a.tecla.toUpperCase(), texto: a.rotulo })),
            { tecla: 'J', texto: avancar.rotulo },
            { tecla: t('teclado.espaco'), texto: avancar.rotulo },
            { tecla: 'O', texto: t('teclado.opcoes') },
            { tecla: '↑ ↓', texto: t('teclado.lista') },
            { tecla: '?', texto: t('teclado.titulo') },
          ]}
        />
      )}
      <header className={estilos.cabecalho}>
        {marca}
        <strong className={estilos.nomeClube}>{nome}</strong>
        <span className={estilos.semana}>{semana}</span>
      </header>
      {/* Trocar de aba troca a folha da prancheta, deslizando de lado (doc 05, seção 8). */}
      <main key={local.pathname} className={estilos.conteudo}>
        <Outlet />
      </main>
      <nav className={estilos.barra} aria-label={t('abas.rotulo')}>
        {esquerda.map(aba)}
        <div className={estilos.avancar}>
          <BotaoAvancar avancar={avancar} />
        </div>
        {direita.map(aba)}
      </nav>
    </div>
  );
};

const BotaoAvancar = ({ avancar }: { avancar: Avancar }) => {
  if (avancar.tipo === 'link')
    return (
      <Link to={avancar.para} className={estilos.botaoAvancar} aria-keyshortcuts="J">
        {avancar.rotulo}
      </Link>
    );
  if (avancar.tipo === 'acao')
    return (
      <button
        type="button"
        className={estilos.botaoAvancar}
        onClick={avancar.aoTocar}
        aria-keyshortcuts="J"
      >
        {avancar.rotulo}
      </button>
    );
  return (
    <Link
      to={avancar.para}
      className={`${estilos.botaoAvancar} ${estilos.bloqueado}`}
      aria-label={`${avancar.rotulo}: ${avancar.aviso}`}
    >
      {avancar.rotulo}
      <span className={estilos.alerta} aria-hidden="true">
        !
      </span>
    </Link>
  );
};
