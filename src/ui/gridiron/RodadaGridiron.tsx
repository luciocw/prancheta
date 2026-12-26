import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import {
  duracaoDaRodada,
  lancesAte,
  placarAte,
  prepararRodadaGridiron,
  jogosProntos,
  pedirTempo,
  podePedirTempo,
  segundoTempo,
  ultimaCampanha,
  type JogoAoVivo,
  type RodadaGridiron as Rodada,
} from '../../engine/gridiron/jogo/aoVivo';
import { autoriasDaPartida } from '../../engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../engine/gridiron/jogo/tipos';
import type { EventoGridiron } from '../../engine/gridiron/partida';
import type { PlanoDeJogo, TimeGridiron } from '../../engine/gridiron/tipos';
import { CORES_UNIFORME } from '../../data/paleta';
import {
  usePreferencias,
  VELOCIDADES_PADRAO,
  type VelocidadePadrao,
} from '../../state/preferencias';
import { AjudaDoTeclado } from '../componentes/AjudaDoTeclado';
import comum from '../componentes/comum.module.css';
import { Janela } from '../componentes/Janela';
import { RespiroDoRodape, Rodape } from '../componentes/Rodape';
import { calcular as noMotor } from '../../worker/motor';
import { BotaoDeAvancar } from '../componentes/BotaoDeAvancar';
import { useCalculoGridiron } from '../jogo/useCalculo';
import { useAtalhos } from '../jogo/teclado';
import rodadaCss from './Rodada.module.css';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';
import proprio from './Gridiron.module.css';
import { EscolhaDoPlano } from './Plano';

/** 60 segundos de jogo por segundo real em 1×: uma rodada leva um minuto; em 4×, 15 segundos. */
const SEGUNDOS_DE_JOGO_POR_SEGUNDO = 60;
const PASSO_MS = 100;
const INTERVALO = 1800;

type Parada = 'rodando' | 'tempo' | 'intervalo' | 'fim';

/** "2º Q 08:31"; depois de 60 minutos, prorrogação. */
const useTextoDoRelogio = (): ((s: number) => string) => {
  const { t } = useTranslation();
  return (s) => {
    if (s > 3600) {
      const passou = Math.max(0, s - 3600);
      return `${t('gridiron.rodada.prorrogacao')} ${String(Math.floor(passou / 60)).padStart(2, '0')}:${String(Math.floor(passou % 60)).padStart(2, '0')}`;
    }
    const quarto = Math.min(4, Math.floor(s / 900) + 1);
    const resta = 900 - (s - (quarto - 1) * 900);
    return `${t('gridiron.rodada.quarto', { n: quarto })} ${String(Math.floor(resta / 60)).padStart(2, '0')}:${String(Math.floor(resta % 60)).padStart(2, '0')}`;
  };
};

export const RodadaGridiron = () => {
  const { save } = useMeuGridiron();
  const [rodada, setRodada] = useState<Rodada | null>(() => {
    const r = prepararRodadaGridiron(save);
    return r.meu === null ? null : r;
  });
  if (rodada === null) return <Navigate to="/gridiron" replace />;
  return <AoVivo rodada={rodada} aoMudar={setRodada} />;
};

const AoVivo = ({ rodada, aoMudar }: { rodada: Rodada; aoMudar: (r: Rodada) => void }) => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const { save, time: eu } = useMeuGridiron();
  const padrao = usePreferencias((p) => p.velocidade);
  const [velocidade, setVelocidade] = useState<VelocidadePadrao>(padrao);
  const [s, setS] = useState(0);
  const [parada, setParada] = useState<Parada>('rodando');
  const [plano, setPlano] = useState<PlanoDeJogo>(save.plano);
  /** O plano com que o time está jogando agora. */
  const vigente = rodada.vigente;
  const [ajuda, setAjuda] = useState(false);
  const textoDoRelogio = useTextoDoRelogio();
  const noIntervalo = rodada.andamento !== null;
  const total = duracaoDaRodada(rodada);
  const porId = new Map(save.times.map((x) => [x.id, x]));

  useEffect(() => {
    if (parada !== 'rodando') return;
    const id = window.setTimeout(() => {
      const proximo = s + (SEGUNDOS_DE_JOGO_POR_SEGUNDO * velocidade * PASSO_MS) / 1000;
      if (noIntervalo && proximo >= INTERVALO) {
        setS(INTERVALO);
        setParada('intervalo');
        return;
      }
      if (proximo >= total) {
        setS(total);
        setParada('fim');
        return;
      }
      setS(proximo);
    }, PASSO_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [s, parada, velocidade, noIntervalo, total]);

  const pular = (): void => {
    if (noIntervalo) {
      setS(INTERVALO);
      setParada('intervalo');
      return;
    }
    setS(total);
    setParada('fim');
  };

  const voltarAoJogo = (): void => {
    aoMudar(segundoTempo(rodada, plano));
    setParada('rodando');
  };

  const podeTempo = parada === 'rodando' && podePedirTempo(rodada, s);
  const abrirTempo = (): void => {
    setParada('tempo');
  };
  const fecharTempo = (): void => {
    aoMudar(pedirTempo(rodada, s, plano));
    setParada('rodando');
  };
  // Fechar sem mudar nada não gasta o pedido.
  const desistirDoTempo = (): void => {
    setPlano(vigente);
    setParada('rodando');
  };

  const teclas = usePreferencias((p) => p.atalhos);
  const { ocupado, calcular } = useCalculoGridiron();
  const concluir = (): void => {
    const jogados = jogosProntos(rodada);
    calcular(
      () =>
        noMotor(
          (m) => m.passarSemana(save, jogados),
          (aqui) => aqui.passarSemana(save, jogados),
        ),
      (depois) => {
        void navegar(depois.fase === 'fim' ? '/gridiron/fim' : '/gridiron');
      },
    );
  };

  useAtalhos({
    ...Object.fromEntries(
      VELOCIDADES_PADRAO.map((v) => [
        String(v),
        () => {
          setVelocidade(v);
        },
      ]),
    ),
    [teclas.pular]: parada === 'rodando' ? pular : null,
    [teclas.tempo]: podeTempo ? abrirTempo : null,
    ' ':
      parada === 'fim'
        ? concluir
        : parada === 'intervalo'
          ? voltarAoJogo
          : parada === 'tempo'
            ? fecharTempo
            : null,
    enter: parada === 'fim' ? concluir : null,
    '?': () => {
      setAjuda((a) => !a);
    },
    escape: () => {
      setAjuda(false);
    },
  });

  const meu = rodada.meu === null ? undefined : rodada.jogos[rodada.meu];
  const outros = rodada.jogos.filter((_, i) => i !== rodada.meu);
  const nome = (id: string): string => porId.get(id)?.nome ?? '';
  const placarMeu = meu === undefined ? ([0, 0] as const) : placarAte(meu, s);
  const ultimoPonto =
    meu === undefined
      ? undefined
      : lancesAte(meu, s)
          .filter((e) => e.tipo !== 'turnover')
          .at(-1);

  return (
    <main className={rodadaCss.tela}>
      {ajuda && (
        <AjudaDoTeclado
          aoFechar={() => {
            setAjuda(false);
          }}
          atalhos={[
            ...VELOCIDADES_PADRAO.map((v) => ({
              tecla: String(v),
              texto: t('teclado.velocidade', { n: v }),
            })),
            { tecla: teclas.pular.toUpperCase(), texto: t('teclado.pular') },
            { tecla: teclas.tempo.toUpperCase(), texto: t('gridiron.rodada.pedirTempo') },
            { tecla: t('teclado.espaco'), texto: t('teclado.seguir') },
            { tecla: '?', texto: t('teclado.titulo') },
          ]}
        />
      )}
      {/* Meu jogo fixo no alto: relógio, placar grande e a faixa de campo. */}
      <header className={rodadaCss.fixo}>
        <div className={rodadaCss.topo}>
          <div className={rodadaCss.relogio} aria-live="off">
            {parada === 'fim'
              ? t('gridiron.rodada.fim')
              : parada === 'intervalo'
                ? t('gridiron.rodada.intervalo')
                : textoDoRelogio(s)}
          </div>
        </div>
        {meu !== undefined && (
          <Placar
            jogo={meu}
            s={s}
            casa={porId.get(meu.jogo.casa)}
            fora={porId.get(meu.jogo.fora)}
            placar={placarMeu}
          />
        )}
      </header>

      <p className={rodadaCss.somenteLeitor} aria-live="polite">
        {meu !== undefined &&
          ultimoPonto !== undefined &&
          t('gridiron.rodada.golAnunciado', {
            time: nome(ultimoPonto.lado === 0 ? meu.jogo.casa : meu.jogo.fora),
            casa: nome(meu.jogo.casa),
            pc: ultimoPonto.placar[0],
            pf: ultimoPonto.placar[1],
            fora: nome(meu.jogo.fora),
          })}
      </p>

      {meu !== undefined && (
        <Lances
          save={save}
          jogo={meu}
          s={s}
          casa={porId.get(meu.jogo.casa)}
          fora={porId.get(meu.jogo.fora)}
        />
      )}

      {outros.length > 0 && (
        <section className={rodadaCss.divisao} aria-label={t('gridiron.rodada.outros')}>
          <ul>
            {outros.map((j) => (
              <LinhaDoJogo
                key={`${j.jogo.casa}-${j.jogo.fora}`}
                jogo={j}
                s={s}
                porId={porId}
                eu={eu.id}
              />
            ))}
          </ul>
        </section>
      )}

      <RespiroDoRodape />
      <Rodape escuro>
        {parada === 'fim' ? (
          <BotaoDeAvancar ocupado={ocupado} aguarde="semana" aoTocar={concluir}>
            {t('gridiron.rodada.concluir')}
          </BotaoDeAvancar>
        ) : (
          <div className={rodadaCss.velocidades} role="group" aria-label={t('rodada.velocidade')}>
            <button type="button" onClick={abrirTempo} disabled={!podeTempo}>
              {t('gridiron.rodada.tempo')}
            </button>
            {VELOCIDADES_PADRAO.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={velocidade === v}
                onClick={() => {
                  setVelocidade(v);
                }}
              >
                {v}×
              </button>
            ))}
            <button
              type="button"
              onClick={pular}
              disabled={parada !== 'rodando'}
              aria-label={t('rodada.pular')}
            >
              ▶▶
            </button>
          </div>
        )}
      </Rodape>

      {parada === 'tempo' && (
        <Janela
          modal
          titulo={t('gridiron.rodada.pedirTempo')}
          aoFechar={desistirDoTempo}
          rodape={
            <button type="button" className={comum.principal} onClick={fecharTempo}>
              {t('gridiron.rodada.voltarAoJogo')}
            </button>
          }
        >
          <p className={comum.suave}>{t('gridiron.rodada.explicaTempo')}</p>
          <EscolhaDoPlano plano={plano} aoMudar={setPlano} />
        </Janela>
      )}

      {/* O intervalo abre sozinho, numa janela com o plano do 2º tempo e o botão sempre à vista. */}
      {parada === 'intervalo' && (
        <Janela
          modal
          titulo={t('gridiron.rodada.intervalo')}
          rodape={
            <button type="button" className={comum.principal} onClick={voltarAoJogo}>
              {t('gridiron.rodada.segundoTempo')}
            </button>
          }
        >
          <p className={comum.suave}>{t('gridiron.rodada.mudarPlano')}</p>
          <EscolhaDoPlano plano={plano} aoMudar={setPlano} />
        </Janela>
      )}
    </main>
  );
};

const corDe = (x: TimeGridiron | undefined): string =>
  x === undefined ? 'transparent' : CORES_UNIFORME[x.cores[0]];

/** O placar grande do jogo do técnico e a faixa de campo com a última campanha. */
const Placar = ({
  jogo,
  s,
  casa,
  fora,
  placar,
}: {
  jogo: JogoAoVivo;
  s: number;
  casa: TimeGridiron | undefined;
  fora: TimeGridiron | undefined;
  placar: readonly [number, number];
}) => {
  const { t } = useTranslation();
  const ultima = ultimaCampanha(jogo, s);
  // Jardas do ataque viram posição no campo: a casa ataca para a direita, o visitante para a esquerda.
  const naTela = (e: EventoGridiron, jarda: number): number => (e.lado === 0 ? jarda : 100 - jarda);
  return (
    <>
      <div className={rodadaCss.placar} aria-label={t('rodada.meuJogo')}>
        <span className={rodadaCss.timeDoPlacar}>
          {casa !== undefined && <Capacete cores={casa.cores} tamanho={40} />}
          {casa?.nome}
        </span>
        <span className={rodadaCss.numeros}>
          <span key={`c${String(placar[0])}`}>{placar[0]}</span>{' '}
          <span key={`f${String(placar[1])}`}>{placar[1]}</span>
        </span>
        <span className={rodadaCss.timeDoPlacar}>
          {fora !== undefined && <Capacete cores={fora.cores} tamanho={40} />}
          {fora?.nome}
        </span>
      </div>
      <div className={proprio.campo} role="img" aria-label={t('gridiron.rodada.campo')}>
        <span className={proprio.endzone} style={{ left: 0, background: corDe(casa) }} />
        <span className={proprio.endzone} style={{ right: 0, background: corDe(fora) }} />
        {ultima !== undefined && (
          <>
            <span
              className={proprio.campanha}
              style={{
                left: `${String(Math.min(naTela(ultima, ultima.de), naTela(ultima, ultima.ate)))}%`,
                width: `${String(Math.abs(ultima.ate - ultima.de))}%`,
              }}
            />
            <span
              className={proprio.bola}
              style={{ left: `${String(naTela(ultima, ultima.ate))}%` }}
            />
          </>
        )}
      </div>
    </>
  );
};

/** Os lances do jogo do técnico, do mais novo para o mais antigo. */
const Lances = ({
  save,
  jogo,
  s,
  casa,
  fora,
}: {
  save: SaveGridiron;
  jogo: JogoAoVivo;
  s: number;
  casa: TimeGridiron | undefined;
  fora: TimeGridiron | undefined;
}) => {
  const { t } = useTranslation();
  const textoDoRelogio = useTextoDoRelogio();
  const lances = lancesAte(jogo, s).reverse();
  if (lances.length === 0) return null;
  // O mesmo sorteio que fecha a semana: quem aparece aqui é quem ganha os números.
  const autorias =
    casa === undefined || fora === undefined
      ? []
      : autoriasDaPartida(save, casa, fora, jogo.eventos);
  const texto = (e: EventoGridiron): string => {
    const autoria = autorias[jogo.eventos.indexOf(e)];
    const autor = autoria?.autor?.nome;
    if (e.tipo === 'td') {
      if (autor === undefined) return t('gridiron.rodada.tdDe', { n: e.jardas });
      return e.aereo
        ? t('gridiron.rodada.tdDePasse', {
            n: e.jardas,
            autor,
            passador: autoria?.passador?.nome ?? '',
          })
        : t('gridiron.rodada.tdDeCorrida', { n: e.jardas, autor });
    }
    if (e.tipo === 'fg')
      return autor === undefined
        ? t('gridiron.rodada.fgDe', { n: e.jardas })
        : t('gridiron.rodada.fgDeQuem', { n: e.jardas, autor });
    return autor === undefined
      ? t('gridiron.rodada.perda')
      : t('gridiron.rodada.interceptado', { autor });
  };
  return (
    <ul className={proprio.lances} aria-label={t('rodada.lances')}>
      {lances.map((e) => (
        <li key={`${String(e.segundo)}-${String(e.lado)}`}>
          <span className={comum.numero}>{textoDoRelogio(e.segundo)}</span> ·{' '}
          <strong>{(e.lado === 0 ? casa : fora)?.sigla}</strong> {texto(e)} ·{' '}
          <span className={comum.numero}>
            {e.placar[0]}–{e.placar[1]}
          </span>
        </li>
      ))}
    </ul>
  );
};

/** Os outros jogos da divisão: uma linha cada, com o último ponto. */
const LinhaDoJogo = ({
  jogo,
  s,
  porId,
  eu,
}: {
  jogo: JogoAoVivo;
  s: number;
  porId: ReadonlyMap<string, TimeGridiron>;
  eu: string;
}) => {
  const { t } = useTranslation();
  const casa = porId.get(jogo.jogo.casa);
  const fora = porId.get(jogo.jogo.fora);
  const placar = placarAte(jogo, s);
  const ultimo = lancesAte(jogo, s)
    .filter((e) => e.tipo !== 'turnover')
    .at(-1);
  return (
    <li
      className={
        jogo.jogo.casa === eu || jogo.jogo.fora === eu
          ? `${rodadaCss.linha} ${rodadaCss.minhaLinha}`
          : rodadaCss.linha
      }
    >
      <span className={rodadaCss.linhaCasa}>
        <span className={proprio.nomeTime}>{casa?.nome}</span>
        {casa !== undefined && <Capacete cores={casa.cores} tamanho={18} />}
      </span>
      <span className={rodadaCss.linhaPlacar}>
        <span>{placar[0]}</span>
        <span>{placar[1]}</span>
      </span>
      <span className={rodadaCss.linhaFora}>
        {fora !== undefined && <Capacete cores={fora.cores} tamanho={18} />}
        <span className={proprio.nomeTime}>{fora?.nome}</span>
      </span>
      <span className={rodadaCss.linhaLance}>
        {ultimo !== undefined &&
          `${(ultimo.lado === 0 ? casa : fora)?.sigla ?? ''} ${
            ultimo.tipo === 'td'
              ? t('gridiron.rodada.tdDe', { n: ultimo.jardas })
              : t('gridiron.rodada.fgDe', { n: ultimo.jardas })
          }`}
      </span>
    </li>
  );
};
