import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import {
  chaveNoInstante,
  eventosAte,
  minutoNaTela,
  parciaisDaRodada,
  placarAte,
  type EventoNoRelogio,
} from '../../../engine/futebol/jogo/aoVivo';
import { bilheteriaDoJogo } from '../../../engine/futebol/economia/semana';
import { posicaoNaTabela, tabelaDaLiga } from '../../../engine/futebol/jogo/consultas';
import { concluirRodada, type PartidaJogada } from '../../../engine/futebol/jogo/rodada';
import { relogioDe } from '../../../engine/futebol/partida';
import { useJogo } from '../../../state/jogo';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro, pessoas } from '../../jogo/dinheiro';
import { useNomeDaCompeticao } from '../../jogo/NomeDaCompeticao';
import { tocar } from '../../som';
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
  const meu = useMeuJogo();
  const { save } = meu;
  const definir = useJogo((s) => s.definir);
  const relogio = useRelogio(rodada);
  const [tabelaAberta, setTabelaAberta] = useState(false);
  // No intervalo e na pausa, cada técnico humano mexe no próprio time, um de cada vez.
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
  const mandante = save.clubes[minha.partida.mandante];
  const visitante = save.clubes[minha.partida.visitante];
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
    void navegar('/jogo');
  };

  // Os jogos dos outros técnicos humanos vêm primeiro, destacados; depois os da divisão.
  const outros = [
    ...rodada.jogadas.filter((j, i) => j !== minha && humanas.has(i)),
    ...rodada.jogadas.filter(
      (j, i) => j !== minha && !humanas.has(i) && j.partida.competicaoId === competicaoId,
    ),
  ];
  const antes = liga === undefined ? [] : tabelaDaLiga(save, liga);
  const agora =
    liga === undefined
      ? []
      : tabelaDaLiga(save, liga, parciaisDaRodada(rodada.jogadas, relogio.chave, liga.id));
  const agregado = minha.partida.copa?.agregado ?? null;

  return (
    <main className={estilos.tela}>
      <header className={estilos.topo}>
        <div className={estilos.relogio} aria-live="off">
          {textoDoRelogio}
        </div>
        <div className={estilos.competicao}>
          {nomeDaCompeticao(save, competicaoId, minha.partida.rodada)}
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
            ▶▶
          </button>
          <button type="button" onClick={relogio.pausar} disabled={relogio.parada !== 'rodando'}>
            ‖ {t('rodada.pausa')}
          </button>
        </div>
      </header>

      <section className={estilos.meuJogo} aria-label={t('rodada.seuJogo')}>
        <div className={estilos.placar}>
          {mandante !== undefined && (
            <span className={estilos.timeDoPlacar}>
              <Escudo
                sigla={mandante.sigla}
                cores={mandante.cores}
                escudo={mandante.escudo}
                tamanho={40}
              />
              <span>{mandante.nome}</span>
            </span>
          )}
          <span className={estilos.numeros}>
            {/* A chave muda a cada gol: o número "vira" como placar de ripas (doc 05, seção 8). */}
            <span key={`c${String(placar[0])}`} className={placar[0] > 0 ? estilos.gol : undefined}>
              {placar[0]}
            </span>{' '}
            <span aria-hidden="true">×</span>{' '}
            <span key={`f${String(placar[1])}`} className={placar[1] > 0 ? estilos.gol : undefined}>
              {placar[1]}
            </span>
          </span>
          {visitante !== undefined && (
            <span className={estilos.timeDoPlacar}>
              <Escudo
                sigla={visitante.sigla}
                cores={visitante.cores}
                escudo={visitante.escudo}
                tamanho={40}
              />
              <span>{visitante.nome}</span>
            </span>
          )}
        </div>
        {agregado !== null && (
          <p className={estilos.posse}>
            {t('copa.agregado', { casa: agregado[0] + placar[0], fora: agregado[1] + placar[1] })}
          </p>
        )}
        {relogio.parada === 'fim' && minha.resultado.penaltis !== null && (
          <p className={estilos.posse}>
            {t('copa.penaltis', {
              casa: minha.resultado.penaltis[0],
              fora: minha.resultado.penaltis[1],
            })}
          </p>
        )}
        <ul className={estilos.lances}>
          {eventos
            .filter(
              (e) =>
                e.evento.tipo !== 'substituicao' ||
                rodada.vezes.some(
                  (v) => rodada.jogadas[v.jogada] === minha && v.lado === e.evento.lado,
                ),
            )
            .map((e, i) => (
              <li key={i} className={e.evento.lado === 0 ? estilos.ladoCasa : estilos.ladoFora}>
                <Lance e={e} nome={nome} />
              </li>
            ))}
        </ul>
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
      </section>

      <section className={estilos.outros} aria-label={t('rodada.outrosJogos')}>
        <ul>
          {outros.map((j) => (
            <OutroJogo
              key={j.partida.mandante}
              humano={rodada.jogadas.some((x, i) => x === j && humanas.has(i))}
              jogada={j}
              chave={relogio.chave}
              chaveDestaque={chaveDestaque}
            />
          ))}
        </ul>
      </section>

      {liga !== undefined && (
        <section
          className={tabelaAberta ? `${estilos.gaveta} ${estilos.gavetaAberta}` : estilos.gaveta}
        >
          <button
            type="button"
            className={estilos.puxador}
            aria-expanded={tabelaAberta}
            onClick={() => {
              setTabelaAberta(!tabelaAberta);
            }}
          >
            {tabelaAberta ? '▼' : '▲'} {t('rodada.classificacaoAoVivo')}
          </button>
          {tabelaAberta && (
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
                    <span>{c?.nome}</span>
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
          )}
        </section>
      )}

      {(relogio.parada === 'intervalo' || relogio.parada === 'pausa') &&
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
              (relogio.parada === 'intervalo' ? t('rodada.intervalo') : t('rodada.pausa')) +
              (rodada.vezes.length > 1
                ? ` · ${t('rodada.vezDe', { nome: save.tecnicos[daVez.tecnicoId]?.nome ?? '' })}`
                : '')
            }
            botao={
              passo < rodada.vezes.length - 1
                ? t('rodada.proximoTecnico')
                : relogio.parada === 'intervalo'
                  ? t('botao.segundoTempo')
                  : t('rodada.voltarAoJogo')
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

      {relogio.parada === 'fim' && (
        <section className={estilos.resumo} aria-label={t('rodada.resumo')}>
          <h2 className={comum.titulo}>{t('rodada.fimDeJogo')}</h2>
          <p className={estilos.posse}>
            {t('rodada.posse', {
              casa: Math.round(minha.resultado.posse[0] * 100),
              fora: Math.round(minha.resultado.posse[1] * 100),
            })}
          </p>
          <p className={estilos.posse}>
            {t('rodada.bilheteria', {
              publico: pessoas(bilheteria.publico),
              renda: dinheiro(bilheteria.renda),
            })}
          </p>
          <button type="button" className={comum.principal} onClick={concluir}>
            {t('rodada.concluir')}
          </button>
        </section>
      )}
    </main>
  );
};

const Lance = ({ e, nome }: { e: EventoNoRelogio; nome: (id: string) => string }) => {
  const { t } = useTranslation();
  const minuto = `${minutoNaTela(e.relogio)}'`;
  const ev = e.evento;
  switch (ev.tipo) {
    case 'gol':
      return (
        <>
          ⚽ {nome(ev.jogadorId)} {minuto}
          {ev.penalti ? ` (${t('rodada.penalti')})` : ''}
        </>
      );
    case 'amarelo':
      return (
        <>
          <span className={estilos.cartaoAmarelo} aria-label={t('rodada.amarelo')} />{' '}
          {nome(ev.jogadorId)} {minuto}
        </>
      );
    case 'vermelho':
      return (
        <>
          <span className={estilos.cartaoVermelho} aria-label={t('rodada.vermelho')} />{' '}
          {nome(ev.jogadorId)} {minuto}
        </>
      );
    case 'lesao':
      return (
        <>
          ✚ {nome(ev.jogadorId)} {minuto}
        </>
      );
    case 'substituicao':
      return (
        <>
          ⇄ {t('rodada.troca', { entra: nome(ev.entraId), sai: nome(ev.saiId) })} {minuto}
        </>
      );
    case 'cobranca':
      return (
        <>
          {ev.convertida ? '●' : '○'} {nome(ev.jogadorId)}
        </>
      );
  }
};

const OutroJogo = ({
  jogada,
  humano,
  chave,
  chaveDestaque,
}: {
  jogada: PartidaJogada;
  humano: boolean;
  chave: number;
  chaveDestaque: number;
}) => {
  const { save } = useMeuJogo();
  const placar = placarAte(jogada.resultado, chave);
  const gols = eventosAte(jogada.resultado, chave).filter((e) => e.evento.tipo === 'gol');
  const recente = [...gols].reverse().find((e) => e.chave > chaveDestaque);
  const m = save.clubes[jogada.partida.mandante];
  const v = save.clubes[jogada.partida.visitante];
  return (
    <li
      className={[
        estilos.outro,
        recente === undefined ? '' : estilos.pisca,
        humano ? estilos.outroHumano : '',
      ]
        .filter((c) => c !== '')
        .join(' ')}
    >
      <span className={estilos.outroCasa}>{m?.nome}</span>
      <span className={estilos.outroPlacar} key={`${placar[0]}-${placar[1]}`}>
        {placar[0]} {placar[1]}
      </span>
      <span className={estilos.outroFora}>{v?.nome}</span>
      {recente !== undefined && recente.evento.tipo === 'gol' && (
        <span className={estilos.autor}>
          ⚽ {save.jogadores[recente.evento.jogadorId]?.nome} {minutoNaTela(recente.relogio)}'
        </span>
      )}
    </li>
  );
};
