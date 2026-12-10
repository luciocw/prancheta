import { useTranslation } from 'react-i18next';
import { piramideDoClube } from '../../../engine/futebol/mundo/piramide';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { proximoNaFila } from '../../../engine/futebol/carreira/carreira';
import { escalacaoValida } from '../../../engine/futebol/jogo/rodada';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { NomeDaDivisao } from '../../jogo/NomeDaDivisao';
import { useTeclado } from '../../jogo/teclado';
import estilos from './LayoutDoJogo.module.css';

const ABAS = [
  { para: '/jogo', chave: 'abas.escritorio', icone: '▤', fim: true },
  { para: '/jogo/elenco', chave: 'abas.elenco', icone: '◫', fim: false },
  { para: '/jogo/tabela', chave: 'abas.tabela', icone: '☰', fim: false },
  { para: '/jogo/mercado', chave: 'abas.mercado', icone: '⇄', fim: false },
  { para: '/jogo/clube', chave: 'abas.clube', icone: '⌂', fim: false },
] as const;

/** Barra com as 5 abas (lateral no desktop) e o botão JOGAR sempre visível. */
export const LayoutDoJogo = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const local = useLocation();
  const fimDeTemporada = save.situacao === 'fimDeTemporada';
  const pronta = clube.escalacao !== null && escalacaoValida(save, clube, clube.escalacao);
  const data = save.calendario[save.dataAtual] ?? save.calendario.at(-1);
  const navegar = useNavigate();
  const destinoDoJogar = proximoNaFila(save) === null ? '/rodada' : '/passe';
  useTeclado(
    !fimDeTemporada && pronta
      ? () => {
          void navegar(destinoDoJogar);
        }
      : null,
  );
  return (
    <div className={estilos.moldura}>
      <header className={estilos.cabecalho}>
        <Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} tamanho={34} />
        <div className={estilos.identidade}>
          <strong className={estilos.nomeClube}>{clube.nome}</strong>
          <span className={comum.suave}>
            <NomeDaDivisao piramide={piramideDoClube(save.modo, clube)} divisao={clube.divisao} /> ·{' '}
            {t('layout.temporada', { n: save.temporada })}
          </span>
        </div>
        <span className={`${estilos.semana} ${comum.numero}`}>
          {t(data?.meio === true ? 'layout.semanaMeio' : 'layout.semana', {
            n: data?.semana ?? 0,
          })}
        </span>
      </header>
      {/* Trocar de aba troca a folha da prancheta, deslizando de lado (doc 05, seção 8). */}
      <main key={local.pathname} className={estilos.conteudo}>
        <Outlet />
      </main>
      <div className={estilos.acao}>
        {fimDeTemporada ? (
          <Link to="/fim" className={comum.principal}>
            {t('layout.fimDeTemporada')}
          </Link>
        ) : pronta ? (
          // Com vários técnicos, o JOGAR passa o aparelho para o próximo; o último começa a rodada.
          <Link to={destinoDoJogar} className={comum.principal}>
            {t('botao.jogar')}
          </Link>
        ) : (
          <>
            <button
              type="button"
              className={comum.principal}
              disabled
              aria-describedby="jogar-bloqueado"
            >
              {t('botao.jogar')}
            </button>
            <Link
              id="jogar-bloqueado"
              to="/jogo/elenco"
              className={`${estilos.bloqueio} ${comum.aviso}`}
            >
              {t('layout.escalacaoInvalida')}
            </Link>
          </>
        )}
      </div>
      <nav className={estilos.abas} aria-label={t('abas.rotulo')}>
        {ABAS.map((a) => (
          <NavLink
            key={a.para}
            to={a.para}
            end={a.fim}
            className={({ isActive }) =>
              isActive ? `${estilos.aba} ${estilos.ativa}` : estilos.aba
            }
          >
            <span aria-hidden="true" className={estilos.icone}>
              {a.icone}
            </span>
            {t(a.chave)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
