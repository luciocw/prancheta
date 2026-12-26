import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import {
  chaveNoInstante,
  eventosAte,
  minutoNaTela,
  parciaisDaRodada,
  placarAte,
} from '../../../engine/futebol/jogo/aoVivo';
import { bilheteriaDoJogo } from '../../../engine/futebol/economia/semana';
import { posicaoNaTabela, tabelaDaLiga } from '../../../engine/futebol/jogo/consultas';
import { concluirRodada, type PartidaJogada } from '../../../engine/futebol/jogo/rodada';
import { relogioDe, type Lado } from '../../../engine/futebol/partida';
import type { SaveFutebol } from '../../../engine/futebol/jogo/tipos';
import { useJogo } from '../../../state/jogo';
import { usePreferencias } from '../../../state/preferencias';
import { Faixa } from '../../componentes/Faixa';
import { Janela } from '../../componentes/Janela';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro, pessoas } from '../../jogo/dinheiro';
import { useNomeDaCompeticao } from '../../jogo/NomeDaCompeticao';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
import { tocar } from '../../som';
import { useAtalhos } from '../../jogo/teclado';
import { AjudaDoTeclado } from '../../componentes/AjudaDoTeclado';
import { PainelDeMudancas } from './PainelDeMudancas';
import { comMudanca, prepararAoVivo, useRelogio, VELOCIDADES, type Rodada } from './useRodada';
import estilos from './RodadaAoVivo.module.css';

/** Gol aparece piscando por 3 segundos na lista dos outros jogos. */
const SEGUNDOS_DE_DESTAQUE = 3;

export const RodadaAoVivo = () => {
  const { save } = useMeuJogo();
  const [rodada, setRodada] = useState<Rodada | null>(() => prepararAoVivo(save));
  if (rodada === null) return <Navigate to="/jogo" replace />;
  return <AoVivo rodada={rodada} aoMudar={setRodada} />;
};

const AoVivo = ({ rodada, aoMudar }: { rodada: Rodada; aoMudar: (r: Rodada) => void }) => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const nomeDaCompeticao = useNomeDaCompeticao();
  const nomeDaDivisao = useNomeDaDivisao();
  const meu = useMeuJogo();
  const { save } = meu;
  const definir = useJogo((s) => s.definir);
  const relogio = useRelogio(rodada);
  const [tabelaAberta, setTabelaAberta] = useState(false);
  // No intervalo, cada técnico humano mexe no próprio time, um de cada vez.
  const [passo, setPasso] = useState(0);
  const { minha } = rodada;
  const competicaoId = minha.partida.competicaoId;
  const liga = save.competicoes[competicaoId];
  const daVez = rodada.vezes[passo];
  const humanas = new Set(rodada.vezes.map((v) => v.jogada));
  const clubesHumanos = new Set(rodada.vezes.map((v) => save.tecnicos[v.tecnicoId]?.clubeId ?? ''));
  const lancesDeDestaque = Math.ceil((SEGUNDOS_DE_DESTAQUE * 1000) / relogio.msPorLance);
  const chaveDestaque = chaveNoInstante(relogio.t - lancesDeDestaque, minha.resultado);

  const nome = (id: string): string => save.jogadores[id]?.nome ?? '';
  const placar = placarAte(minha.resultado, relogio.chave);
  const eventos = eventosAte(minha.resultado, relogio.chave);
  const bilheteria = bilheteriaDoJogo(save, minha.partida.mandante, minha.partida.visitante);
  const ultimoGol = [...eventos].reverse().find((e) => e.evento.tipo === 'gol');

  // Som (doc 05, seção 9): apito no começo e no fim, torcida ou murmúrio a cada gol.
  const meuLado = rodada.vezes[0]?.lado ?? 0;
  const ouvido = useRef({ gols: [0, 0], comecou: false, acabou: false });
  useEffect(() => {
    const o = ouvido.current;
    if (!o.comecou) {
      o.comecou = true;
      tocar('apitoInicial');
    }
    const outro = meuLado === 0 ? 1 : 0;
    if (placar[meuLado] > (o.gols[meuLado] ?? 0)) tocar('golNosso');
    else if (placar[outro] > (o.gols[outro] ?? 0)) tocar('golContra');
    o.gols = [placar[0], placar[1]];
    if (relogio.parada === 'fim' && !o.acabou) {
      o.acabou = true;
      tocar('apitoFinal');
    }
  }, [placar, meuLado, relogio.parada]);

  const textoDoRelogio =
    relogio.parada === 'fim'
      ? t('rodada.fim')
      : relogio.parada === 'intervalo'
        ? t('rodada.intervalo')
        : relogio.t === 0
          ? "0'"
          : `${minutoNaTela(relogioDe(relogio.t - 1, minha.resultado.duracao))}'`;

  const concluir = (): void => {
    definir(concluirRodada(save, rodada.jogadas));
    // Rodada de liga termina na classificação; jogo de copa volta direto para a mesa.
    void navegar(liga === undefined ? '/jogo' : '/jogo/tabela');
  };

  // Atalhos: 1, 2 e 4 mudam a velocidade, P pula, Espaço ou Enter concluem no fim, ? mostra a lista.
  const teclas = usePreferencias((p) => p.atalhos);
  const [ajuda, setAjuda] = useState(false);
  const { setVelocidade, pular, parada } = relogio;
  const concluirNoFim = parada === 'fim' ? concluir : null;
  useAtalhos({
    ...Object.fromEntries(
      VELOCIDADES.map((v) => [
        String(v),
        () => {
          setVelocidade(v);
        },
      ]),
    ),
    [teclas.pular]: parada === 'fim' ? null : pular,
    ' ': concluirNoFim,
    enter: concluirNoFim,
    '?': () => {
      setAjuda((a) => !a);
    },
    escape: () => {
      setAjuda(false);
      setTabelaAberta(false);
    },
  });

  // Uma tela só com a pirâmide inteira do país: a copa do dia (se o jogo for de copa) e cada divisão.
  const ligaDoClube = meu.liga;
  const ligasDoPais = Object.values(save.competicoes)
    .filter((l) => l.piramide === ligaDoClube.piramide)
    .sort((a, b) => a.divisao - b.divisao);
  const ids = [
    ...(liga === undefined ? [competicaoId] : []),
    ...ligasDoPais.map((l) => l.id),
    ...rodada.vezes.map((v) => rodada.jogadas[v.jogada]?.partida.competicaoId ?? ''),
  ];
  const secoes = [...new Set(ids)]
    .map((id) => {
      const l = save.competicoes[id];
      return {
        id,
        nome:
          l === undefined
            ? nomeDaCompeticao(save, id, minha.partida.rodada)
            : nomeDaDivisao(l.piramide, l.divisao),
        jogadas: rodada.jogadas.filter((j) => j.partida.competicaoId === id),
      };
    })
    .filter((x) => x.jogadas.length > 0);
  const antes = liga === undefined ? [] : tabelaDaLiga(save, liga);
  const agora =
    liga === undefined
      ? []
      : tabelaDaLiga(save, liga, parciaisDaRodada(rodada.jogadas, relogio.chave, liga.id));

  /** Gols e expulsões do meu jogo, de um lado, numa linha de texto. */
  const autores = (lado: Lado): string =>
    eventos
      .flatMap(({ evento: e, relogio: r }) => {
        if ((e.tipo !== 'gol' && e.tipo !== 'vermelho') || e.lado !== lado) return [];
        const texto = `${nome(e.jogadorId)} ${minutoNaTela(r)}'`;
        if (e.tipo === 'vermelho') return [t('rodada.expulso', { texto })];
        return [e.penalti ? t('rodada.dePenalti', { texto }) : texto];
      })
      .join(', ');
  // O último gol dos outros jogos aparece no alto, porque no celular nem todos cabem na tela.
  const deFora = ultimoGolDeFora(save, secoes, minha, relogio.chave);

  return (
    <main className={estilos.tela}>
      {ajuda && (
        <AjudaDoTeclado
          aoFechar={() => {
            setAjuda(false);
          }}
          atalhos={[
            ...VELOCIDADES.map((v) => ({
              tecla: String(v),
              texto: t('teclado.velocidade', { n: v }),
            })),
            { tecla: teclas.pular.toUpperCase(), texto: t('teclado.pular') },
            { tecla: t('teclado.espaco'), texto: t('teclado.seguir') },
            { tecla: '?', texto: t('teclado.titulo') },
          ]}
        />
      )}
      <header className={estilos.topo}>
        <div>
          <div className={estilos.relogio} aria-live="off">
            {textoDoRelogio}
          </div>
          <div className={estilos.competicao}>
            {nomeDaCompeticao(save, competicaoId, minha.partida.rodada)}
          </div>
        </div>
        <div className={estilos.velocidades} role="group" aria-label={t('rodada.velocidade')}>
          {VELOCIDADES.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={relogio.velocidade === v}
              onClick={() => {
                relogio.setVelocidade(v);
              }}
            >
              {v}×
            </button>
          ))}
          <button
            type="button"
            onClick={relogio.pular}
            disabled={relogio.parada === 'fim'}
            aria-label={t('rodada.pular')}
          >
            »
          </button>
        </div>
        {/* O jogo do técnico fica parado aqui em cima; as divisões rolam embaixo. */}
        <div className={estilos.meuJogo}>
          <Faixa time={save.clubes[minha.partida.mandante]} direita tamanho="grande" />
          <span className={estilos.gols}>
            {placar[0]} {placar[1]}
          </span>
          <Faixa time={save.clubes[minha.partida.visitante]} tamanho="grande" />
          <p className={estilos.autores}>{autores(0)}</p>
          <p className={estilos.autores}>{autores(1)}</p>
        </div>
        <p className={estilos.ultimoGol}>
          {deFora !== null &&
            t('rodada.golDeFora', {
              minuto: minutoNaTela(deFora.gol.relogio),
              divisao: deFora.divisao,
              casa: save.clubes[deFora.jogada.partida.mandante]?.nome ?? '',
              fora: save.clubes[deFora.jogada.partida.visitante]?.nome ?? '',
              pc: deFora.placar[0],
              pf: deFora.placar[1],
              autor: deFora.autor,
            })}
        </p>
      </header>

      <p className={estilos.somenteLeitor} aria-live="polite">
        {ultimoGol !== undefined && ultimoGol.evento.tipo === 'gol'
          ? t('rodada.anuncioGol', {
              nome: nome(ultimoGol.evento.jogadorId),
              minuto: minutoNaTela(ultimoGol.relogio),
              casa: placar[0],
              fora: placar[1],
            })
          : ''}
      </p>

      <div className={estilos.divisoes}>
        {secoes.map((secao) => (
          <section
            key={secao.id}
            className={
              secao.id === competicaoId
                ? `${estilos.divisao} ${estilos.minhaDivisao}`
                : estilos.divisao
            }
            aria-label={secao.nome}
          >
            <h2 className={estilos.nomeDaDivisao}>{secao.nome}</h2>
            <ul>
              {secao.jogadas.map((j) => (
                <LinhaDoJogo
                  key={j.partida.mandante}
                  jogada={j}
                  eu={j === minha}
                  humano={rodada.jogadas.some((x, i) => x === j && humanas.has(i))}
                  chave={relogio.chave}
                  chaveDestaque={chaveDestaque}
                  fim={relogio.parada === 'fim'}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {tabelaAberta && relogio.parada !== 'intervalo' && (
        <Janela
          modal
          titulo={t('rodada.classificacaoAoVivo')}
          aoFechar={() => {
            setTabelaAberta(false);
          }}
        >
          <ol className={estilos.tabelaAoVivo}>
            {agora.map((l, i) => {
              const c = save.clubes[l.clubeId];
              const variacao = posicaoNaTabela(antes, l.clubeId) - (i + 1);
              return (
                <li
                  key={l.clubeId}
                  className={clubesHumanos.has(l.clubeId) ? estilos.eu : undefined}
                >
                  <span className={comum.numero}>{i + 1}º</span>
                  <Faixa time={c} tamanho="pequena" />
                  <span className={comum.numero}>{l.pontos}</span>
                  <span
                    className={
                      variacao > 0 ? estilos.subiu : variacao < 0 ? estilos.desceu : undefined
                    }
                  >
                    {variacao > 0 ? `▲${variacao}` : variacao < 0 ? `▼${-variacao}` : ''}
                  </span>
                </li>
              );
            })}
          </ol>
        </Janela>
      )}

      {relogio.parada === 'intervalo' &&
        daVez !== undefined &&
        rodada.jogadas[daVez.jogada] !== undefined && (
          <PainelDeMudancas
            key={`${String(relogio.t)}:${daVez.tecnicoId}`}
            save={save}
            jogada={rodada.jogadas[daVez.jogada] ?? minha}
            mudancas={rodada.mudancas[daVez.jogada] ?? []}
            lado={daVez.lado}
            t={relogio.t}
            titulo={
              t('rodada.intervalo') +
              (rodada.vezes.length > 1
                ? ` · ${t('rodada.vezDe', { nome: save.tecnicos[daVez.tecnicoId]?.nome ?? '' })}`
                : '')
            }
            botao={
              passo < rodada.vezes.length - 1 ? t('rodada.proximoTecnico') : t('botao.segundoTempo')
            }
            aoConfirmar={(m) => {
              if (m !== null) aoMudar(comMudanca(rodada, daVez.jogada, m));
              if (passo < rodada.vezes.length - 1) {
                setPasso(passo + 1);
                return;
              }
              setPasso(0);
              relogio.continuar();
            }}
          />
        )}

      <footer className={estilos.rodape}>
        {relogio.parada === 'fim' ? (
          <section aria-label={t('rodada.resumo')}>
            <p>
              {t('rodada.bilheteria', {
                publico: pessoas(bilheteria.publico),
                renda: dinheiro(bilheteria.renda),
              })}
            </p>
            <p>
              {t('rodada.posse', {
                casa: Math.round(minha.resultado.posse[0] * 100),
                fora: Math.round(minha.resultado.posse[1] * 100),
              })}
            </p>
            <button type="button" className={comum.principal} onClick={concluir}>
              {t('rodada.concluir')}
            </button>
          </section>
        ) : (
          liga !== undefined && (
            <button
              type="button"
              className={comum.secundario}
              onClick={() => {
                setTabelaAberta(true);
              }}
            >
              {t('rodada.classificacaoAoVivo')}
            </button>
          )
        )}
      </footer>
    </main>
  );
};

type Secao = { nome: string; jogadas: readonly PartidaJogada[] };

/** O gol mais recente entre os jogos dos outros, com o placar daquele momento. */
const ultimoGolDeFora = (
  save: SaveFutebol,
  secoes: readonly Secao[],
  minha: PartidaJogada,
  chave: number,
) => {
  const gols = secoes.flatMap((s) =>
    s.jogadas
      .filter((j) => j !== minha)
      .flatMap((jogada) =>
        eventosAte(jogada.resultado, chave).flatMap((gol) =>
          gol.evento.tipo === 'gol'
            ? [{ divisao: s.nome, jogada, gol, autorId: gol.evento.jogadorId }]
            : [],
        ),
      ),
  );
  const primeiro = gols[0];
  if (primeiro === undefined) return null;
  const g = gols.reduce((u, x) => (x.gol.chave > u.gol.chave ? x : u), primeiro);
  return {
    ...g,
    autor: save.jogadores[g.autorId]?.nome ?? '',
    placar: placarAte(g.jogada.resultado, g.gol.chave),
  };
};

/** Um jogo numa linha: casa, placar, fora e o último gol ou expulsão. */
const LinhaDoJogo = ({
  jogada,
  eu,
  humano,
  chave,
  chaveDestaque,
  fim,
}: {
  jogada: PartidaJogada;
  eu: boolean;
  humano: boolean;
  chave: number;
  chaveDestaque: number;
  fim: boolean;
}) => {
  const { t } = useTranslation();
  const { save } = useMeuJogo();
  const placar = placarAte(jogada.resultado, chave);
  const lances = eventosAte(jogada.resultado, chave).filter(
    (e) => e.evento.tipo === 'gol' || e.evento.tipo === 'vermelho',
  );
  const ultimo = lances[lances.length - 1];
  const autor =
    ultimo !== undefined && (ultimo.evento.tipo === 'gol' || ultimo.evento.tipo === 'vermelho')
      ? (save.jogadores[ultimo.evento.jogadorId]?.nome ?? '')
      : '';
  const agregado = jogada.partida.copa?.agregado ?? null;
  const recente = [...lances]
    .reverse()
    .find((e) => e.evento.tipo === 'gol' && e.chave > chaveDestaque);
  const m = save.clubes[jogada.partida.mandante];
  const v = save.clubes[jogada.partida.visitante];
  const penaltis = fim ? jogada.resultado.penaltis : null;
  return (
    <li
      className={[
        estilos.linha,
        recente === undefined ? '' : estilos.pisca,
        eu ? estilos.minhaLinha : humano ? estilos.outroHumano : '',
      ]
        .filter((c) => c !== '')
        .join(' ')}
    >
      <Faixa time={m} direita />
      <span className={estilos.linhaPlacar}>
        <span>{placar[0]}</span>
        <span>{placar[1]}</span>
      </span>
      <Faixa time={v} />
      <span className={estilos.linhaLance}>
        {agregado !== null && (
          <span className={estilos.agregado}>
            {t('copa.agregado', { casa: agregado[0] + placar[0], fora: agregado[1] + placar[1] })}
          </span>
        )}
        {penaltis !== null
          ? t('copa.penaltisCurto', { casa: penaltis[0], fora: penaltis[1] })
          : ultimo !== undefined && (
              // No celular o autor aparece só no alto da tela; a linha fica com as duas faixas.
              <span className={estilos.soNaTelaLarga}>
                {ultimo.evento.tipo === 'vermelho' && (
                  <span
                    className={estilos.cartaoVermelho}
                    role="img"
                    aria-label={t('rodada.vermelho')}
                  />
                )}{' '}
                {autor} {minutoNaTela(ultimo.relogio)}'
              </span>
            )}
      </span>
    </li>
  );
};
