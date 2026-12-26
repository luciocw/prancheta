import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import {
  aceitarConvite,
  divisaoDoTime,
  meuTime,
  recusarConvites,
  resumosDaTemporada,
} from '../../engine/gridiron/jogo/semana';
import { resumoDaEscolha } from '../../engine/gridiron/jogo/escolhas';
import { premiosDaDivisao } from '../../engine/gridiron/jogo/premios';
import { notaDoDesafio } from '../../engine/gridiron/jogo/desafio';
import { useDesafio } from '../../state/desafio';
import { BotaoDeImagem } from '../componentes/BotaoDeImagem';
import { useGridiron } from '../../state/gridiron';
import { calcular as noMotor } from '../../worker/motor';
import { BotaoDeAvancar } from '../componentes/BotaoDeAvancar';
import { useCalculoGridiron } from '../jogo/useCalculo';
import comum from '../componentes/comum.module.css';
import { RespiroDoRodape, Rodape } from '../componentes/Rodape';
import fim from '../telas/fim/FimDeTemporada.module.css';
import estilos from './Quadro.module.css';
import { Capacete } from './Capacete';
import { CalourosRevelados, EscolhaDeCalouros } from './EscolhaDeCalouros';
import escolhas from './EscolhaDeCalouros.module.css';
import { Premios } from './Numeros';
import { useSaveGridiron } from './contexto';
import proprio from './Gridiron.module.css';
import { milhoes, useNomeDaLiga } from './nomes';

/** Os passos do fim de temporada, um por tela. */
type Passo = 'resumo' | 'premios' | 'campeoes' | 'entressafra' | 'convites' | 'chegadas';

/**
 * Fim de temporada do gridiron, um passo por tela com o botão fixo no rodapé: a sua campanha, os
 * campeões, quem saiu, os convites (obrigatórios para quem foi demitido) e os calouros, que o
 * técnico escolhe ou deixa com o auxiliar.
 */
export const FimGridiron = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const save = useSaveGridiron();
  const definir = useGridiron((s) => s.definir);
  const { ocupado, calcular } = useCalculoGridiron();
  const nomeDaLiga = useNomeDaLiga();
  // Quem recarrega a página depois de virar a temporada cai nos convites ou nos calouros.
  const [passo, setPasso] = useState<Passo>(save.fase === 'fim' ? 'resumo' : 'convites');
  const porId = new Map(save.times.map((x) => [x.id, x]));
  const eu = meuTime(save);
  const { convites } = save.tecnico;

  const tela = (conteudo: ReactNode, botao: ReactNode) => (
    <main className={fim.tela}>
      {conteudo}
      <RespiroDoRodape />
      <Rodape>{botao}</Rodape>
    </main>
  );

  if (save.fase === 'fim') {
    const resumos = resumosDaTemporada(save);
    const meu =
      eu === undefined
        ? undefined
        : resumos.find((r) => r.liga === eu.liga && r.divisao === eu.divisao);
    const grupo = meu?.grupos.find((g) => g.classificacao.some((l) => l.timeId === eu?.id));
    const posicao = (grupo?.classificacao.findIndex((l) => l.timeId === eu?.id) ?? -1) + 1;
    const linha = grupo?.classificacao.find((l) => l.timeId === eu?.id);
    const campeao = eu !== undefined && meu?.campeao === eu.id;
    const divisao = eu === undefined ? undefined : divisaoDoTime(save, eu);
    const premios = divisao === undefined ? null : premiosDaDivisao(save, divisao);

    if (passo === 'resumo')
      return tela(
        <section className={campeao ? `${fim.folha} ${fim.festa}` : fim.folha}>
          <p className={comum.rotulo}>{t('gridiron.fim.titulo', { n: save.ano })}</p>
          {eu !== undefined && <Capacete cores={eu.cores} tamanho={72} />}
          <h1 className={fim.manchete}>
            {campeao ? t('gridiron.fim.campeao', { time: eu.nome }) : eu?.nome}
          </h1>
          {linha !== undefined && (
            <p className={comum.numero}>
              {t('gridiron.fim.minha', {
                posicao,
                registro: `${String(linha.vitorias)}-${String(linha.derrotas)}`,
              })}
            </p>
          )}
          {eu !== undefined && <p>{nomeDaLiga(eu.liga, eu.divisao)}</p>}
          {eu !== undefined && linha !== undefined && (
            <BotaoDeImagem
              escudo={<Capacete cores={eu.cores} />}
              cartao={{
                titulo: t('gridiron.fim.titulo', { n: save.ano }),
                nome: eu.nome,
                cores: eu.cores,
                linhas: [
                  nomeDaLiga(eu.liga, eu.divisao),
                  ...(campeao ? [t('imagem.desfecho.campeao')] : []),
                  t('imagem.tecnico', { nome: save.tecnico.nome }),
                ],
                numeros: [
                  { rotulo: t('imagem.posicao'), valor: t('mesa.posicao', { n: posicao }) },
                  {
                    rotulo: t('imagem.campanha'),
                    valor: `${String(linha.vitorias)}-${String(linha.derrotas)}`,
                  },
                ],
              }}
            />
          )}
        </section>,
        <button
          type="button"
          className={comum.principal}
          onClick={() => {
            setPasso(premios === null ? 'campeoes' : 'premios');
          }}
        >
          {t('fim.virarPagina')}
        </button>,
      );

    if (passo === 'premios' && premios !== null)
      return tela(
        <section className={fim.folha}>
          <h2 className={comum.titulo}>{t('gridiron.numeros.premiosDaTemporada')}</h2>
          <Premios save={save} premios={premios} />
        </section>,
        <button
          type="button"
          className={comum.principal}
          onClick={() => {
            setPasso('campeoes');
          }}
        >
          {t('fim.virarPagina')}
        </button>,
      );

    return tela(
      <section className={fim.folha}>
        <h2 className={comum.rotulo}>{t('gridiron.fim.campeoes')}</h2>
        <ul className={fim.divisoes}>
          {resumos.map((r) => {
            const c = r.campeao === null ? undefined : porId.get(r.campeao);
            return (
              <li key={`${r.liga}-${String(r.divisao)}`}>
                <strong>{nomeDaLiga(r.liga, r.divisao)}</strong>
                {/* Divisão sem final: em vez do campeão, quem conquistou o acesso. */}
                <span>
                  {c === undefined
                    ? t('fim.sobem', {
                        nomes: r.sobem.map((id) => porId.get(id)?.nome ?? '').join(', '),
                      })
                    : c.id === eu?.id
                      ? `${c.nome} ★`
                      : c.nome}
                </span>
              </li>
            );
          })}
        </ul>
      </section>,
      <BotaoDeAvancar
        ocupado={ocupado}
        aguarde="temporada"
        aoTocar={() => {
          if (save.desafio !== null) {
            useDesafio.getState().registrar({
              semana: save.desafio,
              esporte: 'gridiron',
              nota: notaDoDesafio(save) ?? 0,
              clube: eu?.nome ?? '',
            });
            void navegar('/desafio');
            return;
          }
          calcular(
            () =>
              noMotor(
                (m) => m.encerrarGridiron(save),
                (aqui) => aqui.encerrarGridiron(save),
              ),
            () => {
              setPasso('entressafra');
            },
          );
        }}
      >
        {t(save.desafio === null ? 'gridiron.fim.virar' : 'desafio.verNota')}
      </BotaoDeAvancar>,
    );
  }

  if (passo === 'chegadas') {
    const r = save.relatorio;
    const nada = r === null || r.calouros.length + r.importados.length === 0;
    return tela(
      <section className={fim.folha}>
        <h2 className={comum.rotulo}>{t('gridiron.escolhas.chegadas')}</h2>
        {nada ? (
          <p className={comum.suave}>{t('gridiron.escolhas.nada')}</p>
        ) : (
          <ul className={fim.divisoes}>
            {r.calouros.length > 0 && (
              <li>
                <strong>{t('gridiron.fim.calouros', { n: r.calouros.length })}</strong>
                {r.escolhidos.length > 0 ? (
                  <CalourosRevelados escolhidos={r.escolhidos} />
                ) : (
                  <span>{r.calouros.join(', ')}</span>
                )}
              </li>
            )}
            {r.importados.length > 0 && (
              <li>
                <strong>{t('gridiron.fim.importados', { n: r.importados.length })}</strong>
                <span>{r.importados.join(', ')}</span>
              </li>
            )}
          </ul>
        )}
      </section>,
      <button
        type="button"
        className={comum.principal}
        onClick={() => {
          void navegar('/gridiron');
        }}
      >
        {t('gridiron.fim.comecar')}
      </button>,
    );
  }

  const temConvites = convites.length > 0 || eu === undefined;
  if (passo === 'entressafra') {
    const r = save.relatorio;
    return tela(
      <section className={fim.folha}>
        <h2 className={comum.rotulo}>{t('gridiron.fim.entressafra')}</h2>
        {r === null ? (
          <p className={comum.suave}>{t('gridiron.fim.semRelatorio')}</p>
        ) : (
          <ul className={fim.divisoes}>
            {r.aposentados.length + r.saida.length > 0 && (
              <li>
                <strong>
                  {t('gridiron.fim.saidas', { n: r.aposentados.length + r.saida.length })}
                </strong>
                <span>{[...r.aposentados, ...r.saida].join(', ')}</span>
              </li>
            )}
            <li>
              <strong className={comum.numero}>
                {t('gridiron.fim.saldo', { valor: milhoes(r.saldo) })}
              </strong>
            </li>
          </ul>
        )}
      </section>,
      <button
        type="button"
        className={comum.principal}
        onClick={() => {
          setPasso('convites');
        }}
      >
        {t('fim.virarPagina')}
      </button>,
    );
  }

  if (!temConvites) {
    if (save.fase === 'temporada') return <Navigate to="/gridiron" replace />;
    const irParaChegadas = (): void => {
      setPasso('chegadas');
    };
    if (save.entressafra?.escolha != null) return <EscolhaDeCalouros aoConcluir={irParaChegadas} />;
    const { tipo, vagas, total } = resumoDaEscolha(eu);
    return tela(
      <section className={fim.folha}>
        <p className={comum.rotulo}>{t(`gridiron.escolhas.titulo.${tipo}`)}</p>
        <h1 className={fim.manchete}>{t('gridiron.escolhas.pergunta')}</h1>
        <p>{t(`gridiron.escolhas.sobre.${tipo}`, { n: vagas, total })}</p>
        <p className={comum.suave}>{t('gridiron.escolhas.faixa')}</p>
      </section>,
      <div className={escolhas.opcoes}>
        <BotaoDeAvancar
          ocupado={ocupado}
          aguarde="escolhas"
          aoTocar={() => {
            calcular(() =>
              noMotor(
                (m) => m.abrirEscolhas(save),
                (aqui) => aqui.abrirEscolhas(save),
              ),
            );
          }}
        >
          {t('gridiron.escolhas.eu')}
        </BotaoDeAvancar>
        <button
          type="button"
          className={comum.secundario}
          disabled={ocupado}
          onClick={() => {
            calcular(
              () =>
                noMotor(
                  (m) => m.concluirEscolhas(save, null),
                  (aqui) => aqui.concluirEscolhas(save, null),
                ),
              irParaChegadas,
            );
          }}
        >
          {t('gridiron.escolhas.deixar')}
        </button>
      </div>,
    );
  }

  // Um save antigo pode ter convites em aberto com a temporada já montada: aí não há calouros.
  const depoisDosConvites = (): void => {
    if (save.fase === 'temporada') void navegar('/gridiron');
    window.scrollTo(0, 0);
  };
  return tela(
    <section className={estilos.jornal}>
      <h1 className={comum.titulo}>{t('gridiron.fim.convites')}</h1>
      {eu === undefined && (
        <p role="alert" className={comum.aviso}>
          {convites.length > 0 ? t('gridiron.fim.demitido') : t('gridiron.fim.semNada')}
        </p>
      )}
      <ul className={proprio.lista}>
        {convites.map((c) => {
          const x = porId.get(c.timeId);
          if (x === undefined) return null;
          return (
            <li key={c.timeId} className={estilos.cabeca}>
              <Capacete cores={x.cores} tamanho={32} />
              <div>
                <strong>{x.nome}</strong>
                <p className={comum.suave}>
                  {nomeDaLiga(x.liga, x.divisao)} · {t(`gridiron.fim.motivo.${c.motivo}`)}
                </p>
              </div>
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  definir(aceitarConvite(save, c.timeId));
                  depoisDosConvites();
                }}
              >
                {t('gridiron.fim.aceitar')}
              </button>
            </li>
          );
        })}
      </ul>
    </section>,
    eu !== undefined ? (
      <button
        type="button"
        className={comum.principal}
        onClick={() => {
          definir(recusarConvites(save));
          depoisDosConvites();
        }}
      >
        {t('gridiron.fim.recusar')}
      </button>
    ) : convites.length === 0 ? (
      <button
        type="button"
        className={comum.principal}
        onClick={() => {
          void navegar('/');
        }}
      >
        {t('gridiron.fim.voltar')}
      </button>
    ) : (
      <p className={comum.suave}>{t('gridiron.fim.escolha')}</p>
    ),
  );
};
