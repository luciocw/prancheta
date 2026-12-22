import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Rng } from '../../../engine/core/rng';
import { PARTIDA } from '../../../engine/futebol/parametros';
import { situacaoNoInstante, type Lado, type Mudanca } from '../../../engine/futebol/partida';
import { POSTURAS, type Postura, type Titular } from '../../../engine/futebol/tipos';
import type { SaveFutebol } from '../../../engine/futebol/jogo/tipos';
import { BarraDeCondicao } from '../../componentes/Bolinhas';
import comum from '../../componentes/comum.module.css';
import type { PartidaJogada } from '../../../engine/futebol/jogo/rodada';
import { Janela } from '../../componentes/Janela';
import { pintura } from '../../jogo/pintura';
import estilos from './RodadaAoVivo.module.css';

type Props = {
  save: SaveFutebol;
  jogada: PartidaJogada;
  mudancas: readonly Mudanca[];
  lado: Lado;
  t: number;
  titulo: string;
  botao: string;
  aoConfirmar: (m: Mudanca | null) => void;
};

/** Intervalo ou pausa: substituições (até 5) e postura. Vale do minuto atual em diante. */
export const PainelDeMudancas = ({
  save,
  jogada,
  mudancas,
  lado,
  t,
  titulo,
  botao,
  aoConfirmar,
}: Props) => {
  const { t: traduzir } = useTranslation();
  const { partida } = jogada;
  const time = partida.times[lado];
  const foto = situacaoNoInstante(
    partida.times,
    { mando: true, mataMata: false },
    new Rng(partida.semente),
    mudancas,
    t,
  )?.[lado];
  const [emCampo, setEmCampo] = useState<Titular[]>(foto?.emCampo ?? []);
  const [banco, setBanco] = useState<string[]>(foto?.banco ?? []);
  const [postura, setPostura] = useState<Postura>(foto?.postura ?? time.escalacao.postura);
  const [trocas, setTrocas] = useState(0);
  const [saindo, setSaindo] = useState<string | null>(null);
  if (foto === undefined) return null;
  const restantes = PARTIDA.maxSubstituicoes - foto.substituicoes - trocas;
  const clube = save.clubes[time.clubeId];
  const nome = (id: string): string => save.jogadores[id]?.nome ?? '';

  const entrar = (entra: string): void => {
    if (saindo === null || restantes <= 0) return;
    setEmCampo(emCampo.map((c) => (c.jogadorId === saindo ? { ...c, jogadorId: entra } : c)));
    setBanco(banco.filter((id) => id !== entra));
    setTrocas(trocas + 1);
    setSaindo(null);
  };

  const confirmar = (): void => {
    if (trocas === 0 && postura === foto.postura) {
      aoConfirmar(null);
      return;
    }
    aoConfirmar({ t, lado, escalacao: { ...time.escalacao, postura, titulares: emCampo } });
  };

  return (
    <Janela
      modal
      titulo={titulo}
      rodape={
        <button type="button" className={comum.principal} onClick={confirmar}>
          {botao}
        </button>
      }
    >
      <div className={estilos.linhaDeBotoes} role="group" aria-label={traduzir('rodada.postura')}>
        {POSTURAS.map((p) => (
          <button
            key={p}
            type="button"
            className={comum.secundario}
            aria-pressed={postura === p}
            onClick={() => {
              setPostura(p);
            }}
          >
            {traduzir(`postura.${p}`)}
          </button>
        ))}
      </div>
      <p className={estilos.restam}>
        {traduzir('rodada.substituicoes', {
          restantes: Math.max(0, restantes),
          max: PARTIDA.maxSubstituicoes,
        })}
      </p>
      <p className={estilos.dica}>
        {saindo === null
          ? traduzir('rodada.dicaSai')
          : traduzir('rodada.dicaEntra', { nome: nome(saindo) })}
      </p>
      <div
        className={estilos.colunas}
        style={clube === undefined ? undefined : pintura(clube.cores)}
      >
        <ul
          className={`${estilos.listaPainel} ${estilos.titulares}`}
          aria-label={traduzir('rodada.emCampo')}
        >
          {emCampo.map((c) => {
            const j = save.jogadores[c.jogadorId];
            return (
              <li key={c.jogadorId}>
                <button
                  type="button"
                  className={estilos.itemPainel}
                  aria-pressed={saindo === c.jogadorId}
                  disabled={restantes <= 0}
                  onClick={() => {
                    setSaindo(saindo === c.jogadorId ? null : c.jogadorId);
                  }}
                >
                  <span className={estilos.lugar}>{traduzir(`posicao.${c.lugar}`)}</span>
                  <span className={estilos.nomeCurto}>
                    {j?.nome}
                    {foto.amarelados.includes(c.jogadorId) && (
                      <span
                        className={estilos.cartaoAmarelo}
                        aria-label={traduzir('rodada.amarelado')}
                      />
                    )}
                  </span>
                  <span className={estilos.forca}>{j?.forca}</span>
                  {j !== undefined && <BarraDeCondicao condicao={j.condicao} />}
                </button>
              </li>
            );
          })}
        </ul>
        <ul className={estilos.listaPainel} aria-label={traduzir('rodada.reservas')}>
          {banco.map((id) => {
            const j = save.jogadores[id];
            return (
              <li key={id}>
                <button
                  type="button"
                  className={estilos.itemPainel}
                  disabled={saindo === null || restantes <= 0}
                  onClick={() => {
                    entrar(id);
                  }}
                >
                  <span className={estilos.lugar}>
                    {j === undefined ? '' : traduzir(`posicao.${j.posicao}`)}
                  </span>
                  <span className={estilos.nomeCurto}>{j?.nome}</span>
                  <span className={estilos.forca}>{j?.forca}</span>
                  {j !== undefined && <BarraDeCondicao condicao={j.condicao} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Janela>
  );
};
