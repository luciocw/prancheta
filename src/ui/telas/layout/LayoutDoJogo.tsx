import { useTranslation } from 'react-i18next';
import { piramideDoClube } from '../../../engine/futebol/mundo/piramide';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { proximoNaFila } from '../../../engine/futebol/carreira/carreira';
import { escalacaoValida } from '../../../engine/futebol/jogo/rodada';
import { posicaoNaTabela, tabelaDaLiga } from '../../../engine/futebol/jogo/consultas';
import { Escudo } from '../../componentes/Escudo';
import { Janela } from '../../componentes/Janela';
import { dinheiro } from '../../jogo/dinheiro';
import { pintura } from '../../jogo/pintura';
import { Mesa } from '../mesa/Mesa';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { NomeDaDivisao } from '../../jogo/NomeDaDivisao';
import { useState } from 'react';
import { useAtalhos, useTeclado } from '../../jogo/teclado';
import { AjudaDoTeclado } from '../../componentes/AjudaDoTeclado';
import estilos from './LayoutDoJogo.module.css';

const ABAS = [
  { para: '/jogo', chave: 'abas.mesa', tecla: 'q' },
  { para: '/jogo/tabela', chave: 'abas.tabela', tecla: 't' },
  { para: '/jogo/mercado', chave: 'abas.mercado', tecla: 'm' },
  { para: '/jogo/clube', chave: 'abas.clube', tecla: 'c' },
] as const;

/**
 * A mesa fica sempre montada, com o topo nas cores do clube, o menu e o JOGAR à vista. Tabela,
 * Mercado, Clube e a ficha do jogador abrem numa janela por cima dela.
 */
export const LayoutDoJogo = () => {
  const { t } = useTranslation();
  const { save, clube, tecnico, liga } = useMeuJogo();
  const local = useLocation();
  const fimDeTemporada = save.situacao === 'fimDeTemporada';
  const pronta = clube.escalacao !== null && escalacaoValida(save, clube, clube.escalacao);
  const data = save.calendario[save.dataAtual] ?? save.calendario.at(-1);
  const navegar = useNavigate();
  const destinoDoJogar = proximoNaFila(save) === null ? '/rodada' : '/passe';
  // O leilão é uma janela modal: enquanto está aberta, os atalhos do jogo esperam.
  const noLeilao = local.pathname === '/jogo/leilao';
  useTeclado(
    !fimDeTemporada && pronta && !noLeilao
      ? () => {
          void navegar(destinoDoJogar);
        }
      : null,
  );
  // Atalhos de teclado (doc 06, seção 5): uma letra por aba, J joga, O abre as opções, ? mostra a lista.
  const [ajuda, setAjuda] = useState(false);
  const jogar = fimDeTemporada ? '/fim' : pronta ? destinoDoJogar : null;
  const ir = (para: string) => () => {
    setAjuda(false);
    void navegar(para);
  };
  const fecharJanela = (): void => {
    if (local.pathname !== '/jogo') void navegar('/jogo');
  };
  const atalhos = {
    ...Object.fromEntries(ABAS.map((a) => [a.tecla, ir(a.para)])),
    j: jogar === null ? null : ir(jogar),
    o: ir('/opcoes'),
    // E (de Elenco) continua valendo para quem já se acostumou.
    e: ir('/jogo'),
    '?': () => {
      setAjuda((v) => !v);
    },
    escape: () => {
      if (ajuda) setAjuda(false);
      else fecharJanela();
    },
  };
  useAtalhos(noLeilao ? {} : atalhos);
  const naMesa = local.pathname === '/jogo';
  const aberta = ABAS.find((a) => a.para === local.pathname);
  const posicao = posicaoNaTabela(tabelaDaLiga(save, liga), clube.id);
  return (
    <div className={estilos.moldura} style={pintura(clube.cores)}>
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
            { tecla: '↑ ↓', texto: t('teclado.lista') },
            { tecla: '?', texto: t('teclado.titulo') },
          ]}
        />
      )}
      <header className={estilos.cabecalho}>
        <Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} tamanho={34} />
        <div className={estilos.identidade}>
          <strong className={estilos.nomeClube}>{clube.nome}</strong>
          <span>
            <NomeDaDivisao piramide={piramideDoClube(save.modo, clube)} divisao={clube.divisao} /> ·{' '}
            {t('mesa.posicao', { n: posicao })} · {tecnico.nome}
          </span>
        </div>
        <div className={`${estilos.semana} ${comum.numero}`}>
          <div>
            {t(data?.meio === true ? 'layout.semanaMeio' : 'layout.semana', {
              n: data?.semana ?? 0,
            })}
          </div>
          <div>{t('mesa.caixa', { valor: dinheiro(clube.financas.saldo) })}</div>
        </div>
      </header>
      <nav className={estilos.menu} aria-label={t('abas.rotulo')}>
        {ABAS.map((a) => (
          <NavLink
            key={a.para}
            to={a.para}
            end
            aria-keyshortcuts={a.tecla.toUpperCase()}
            className={comum.secundario}
          >
            {t(a.chave)}
            <kbd className={estilos.tecla} aria-hidden="true">
              {a.tecla.toUpperCase()}
            </kbd>
          </NavLink>
        ))}
      </nav>
      <main className={estilos.corpo}>
        <div className={estilos.folha} inert={!naMesa}>
          {/* Outro técnico na vez: a mesa começa limpa, sem jogador marcado. */}
          <Mesa key={tecnico.id} />
        </div>
        {naMesa || noLeilao ? (
          <Outlet />
        ) : (
          <Janela
            key={local.pathname}
            titulo={
              aberta !== undefined
                ? t(aberta.chave)
                : t(
                    local.pathname === '/jogo/base'
                      ? 'base.titulo'
                      : local.pathname === '/jogo/historia'
                        ? 'recordes.titulo'
                        : 'ficha.titulo',
                  )
            }
            aoFechar={fecharJanela}
          >
            <Outlet />
          </Janela>
        )}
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
            {naMesa ? (
              <span id="jogar-bloqueado" className={`${estilos.bloqueio} ${comum.aviso}`}>
                {t('layout.acerteOTime')}
              </span>
            ) : (
              <Link
                id="jogar-bloqueado"
                to="/jogo"
                className={`${estilos.bloqueio} ${comum.aviso}`}
              >
                {t('layout.escalacaoInvalida')}
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
};
