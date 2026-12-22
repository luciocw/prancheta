import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Rng } from '../../src/engine/core/rng';
import { folhaDoClube } from '../../src/engine/futebol/economia/semana';
import type { ClubeFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import type { PosicaoFutebol } from '../../src/engine/futebol/tipos';
import { useJogo } from '../../src/state/jogo';
import comum from '../../src/ui/componentes/comum.module.css';
import { Faixa } from '../../src/ui/componentes/Faixa';
import { Janela } from '../../src/ui/componentes/Janela';
import { meuJogoDe } from '../../src/ui/jogo/contexto';
import { dinheiro } from '../../src/ui/jogo/dinheiro';
import estilos from './Leilao.module.css';
import {
  abrirVaga,
  andar,
  ateOMartelo,
  cobrir,
  DISPUTA_NOVA,
  entregar,
  impedimento,
  lanceMinimo,
  lotesDaRodada,
  luvas,
  piorReserva,
  piorTitular,
  REGRA,
  verbaDeSalarios,
  type Disputa,
  type Lote,
} from './leilao';
import { gravarMemoria, lerMemoria } from './memoria';

const RITMO = 1300;
const POSICAO: Record<PosicaoFutebol, string> = {
  G: 'Goleiro',
  D: 'Defensor',
  M: 'Meio-campista',
  A: 'Atacante',
};
const MARTELO = ['Valendo', 'Dou-lhe uma', 'Dou-lhe duas', 'Vendido'] as const;

const salario = (v: number): string =>
  `${v < 0 ? '−' : ''}$ ${Math.round(Math.abs(v)).toLocaleString('pt-BR')}`;

/** O roteador do jogo troca o endereço sem avisar: o protótipo confere de tempos em tempos. */
const assinarRota = (avisar: () => void): (() => void) => {
  const id = setInterval(avisar, 200);
  return () => {
    clearInterval(id);
  };
};
const rotaAtual = (): string => location.hash;

/** Um leilão por data jogada, só com o técnico na mesa. */
const chaveDoLeilao = (save: SaveFutebol): string =>
  `${save.rng.join('.')}:${String(save.temporada)}:${String(save.dataAtual)}`;

export const LeilaoEntreRodadas = () => {
  const save = useJogo((s) => s.save);
  const rota = useSyncExternalStore(assinarRota, rotaAtual);
  const [memoria, setMemoria] = useState(lerMemoria);
  const [numero, setNumero] = useState(0);
  const meu = meuJogoDe(save);
  if (meu === null || rota !== '#/jogo') return null;
  if (meu.save.dataAtual === 0 || meu.save.situacao !== 'emAndamento') return null;
  const chave = chaveDoLeilao(meu.save);
  if (memoria.feitos.includes(chave)) return null;
  const lote = lotesDaRodada(meu.save, meu.clube)[numero];
  if (lote === undefined) return null;

  const encerrar = (): void => {
    // Lê de novo: um arremate pode ter acabado de entrar na lista.
    const m = { ...lerMemoria(), feitos: [...memoria.feitos, chave].slice(-20) };
    gravarMemoria(m);
    setMemoria(m);
    setNumero(0);
  };
  return (
    <Pregao
      key={`${chave}:${String(numero)}`}
      inicial={meu.save}
      eu={meu.clube}
      lote={lote}
      numero={numero}
      aoSeguir={() => {
        if (numero + 1 < REGRA.lotes) setNumero(numero + 1);
        else encerrar();
      }}
      aoSair={encerrar}
    />
  );
};

type Fase = 'exame' | 'lances' | 'fim';
type PropsPregao = {
  /** Contas de antes do martelo; depois da compra a janela ainda mostra a comparação. */
  inicial: SaveFutebol;
  eu: ClubeFutebol;
  lote: Lote;
  numero: number;
  aoSeguir: () => void;
  aoSair: () => void;
};

const Pregao = (props: PropsPregao) => {
  const { numero, aoSeguir, aoSair } = props;
  // O save muda ao bater o martelo: a janela segue com a foto de quando o jogador entrou.
  const [{ save, eu, lote }] = useState({ save: props.inicial, eu: props.eu, lote: props.lote });
  const [rng] = useState(() =>
    new Rng(save.rng).derivar(
      `pregao:${String(save.temporada)}:${String(save.dataAtual)}:${String(numero)}`,
    ),
  );
  const [fase, setFase] = useState<Fase>('exame');
  const [disputa, setDisputa] = useState<Disputa>(DISPUTA_NOVA);
  const [lances, setLances] = useState<readonly Disputa[]>([]);
  const [vagaAberta, setVagaAberta] = useState<string | null>(null);
  const [comprado, setComprado] = useState<string | null>(null);
  const fechado = useRef(false);

  const j = lote.jogador;
  const minimo = lanceMinimo(lote, disputa);
  const lidero = disputa.lider === eu.id;
  const barrado = impedimento(eu, minimo);
  const titular = piorTitular(save, eu, j.posicao);
  const sai = piorReserva(save, eu, j);

  const bater = (d: Disputa): void => {
    if (fechado.current) return;
    fechado.current = true;
    const r = entregar(save, lote, d);
    setFase('fim');
    if (r === null) return;
    if (d.lider === eu.id) {
      const m = lerMemoria();
      gravarMemoria({ ...m, deLeilao: [...m.deLeilao, r.jogador.id] });
      setComprado(r.jogador.id);
    }
    useJogo.getState().definir(r.save);
  };
  const registrar = (d: Disputa): void => {
    if (d.lance !== disputa.lance) setLances([d, ...lances].slice(0, 4));
    setDisputa(d);
    if (d.batidas >= 3) bater(d);
  };

  // O relógio do leiloeiro: a cada batida, um rival cobre ou o martelo desce.
  const passo = useRef<() => void>(() => undefined);
  useEffect(() => {
    passo.current = () => {
      registrar(andar(lote, disputa, rng));
    };
  });
  useEffect(() => {
    if (fase !== 'lances') return;
    const id = setInterval(() => {
      passo.current();
    }, RITMO);
    return () => {
      clearInterval(id);
    };
  }, [fase, disputa]);

  const darLance = (valor: number): void => {
    registrar(cobrir(lote, disputa, eu.id, valor));
  };
  const passar = (): void => {
    registrar(ateOMartelo(lote, disputa, rng));
  };

  const clubeDe = (id: string | null): ClubeFutebol | undefined =>
    id === null ? undefined : save.clubes[id];
  const base = lidero ? disputa.lance : minimo;

  return (
    <Janela
      modal
      titulo={`Leilão · jogador ${String(numero + 1)} de ${String(REGRA.lotes)}`}
      rodape={
        fase === 'exame' ? (
          <div className={estilos.botoes}>
            <button
              type="button"
              className={comum.principal}
              onClick={() => {
                setFase('lances');
              }}
            >
              Abrir os lances
            </button>
            <button type="button" className={comum.secundario} onClick={passar}>
              Não quero este
            </button>
            <button type="button" className={comum.secundario} onClick={aoSair}>
              Sair do leilão
            </button>
          </div>
        ) : fase === 'lances' ? (
          <div className={estilos.botoes}>
            <button
              type="button"
              className={comum.principal}
              disabled={lidero || barrado !== null}
              onClick={() => {
                darLance(minimo);
              }}
            >
              {lidero ? 'O lance é seu' : `Oferecer ${salario(minimo)}`}
            </button>
            <button
              type="button"
              className={comum.secundario}
              disabled={lidero || impedimento(eu, minimo * 1.2) !== null}
              onClick={() => {
                darLance(minimo * 1.2);
              }}
            >
              Lance forte: {salario(Math.ceil((minimo * 1.2) / 10) * 10)}
            </button>
            <button type="button" className={comum.secundario} disabled={lidero} onClick={passar}>
              Desistir
            </button>
          </div>
        ) : (
          <div className={estilos.botoes}>
            <button type="button" className={comum.principal} onClick={aoSeguir}>
              {numero + 1 < REGRA.lotes ? 'Próximo jogador' : 'Voltar para a mesa'}
            </button>
            {comprado !== null && vagaAberta === null && sai !== undefined && (
              <button
                type="button"
                className={`${comum.secundario} ${estilos.larga}`}
                onClick={() => {
                  const atual = useJogo.getState().save;
                  if (atual === null) return;
                  useJogo.getState().definir(abrirVaga(atual, eu.id, { ...j, id: comprado }));
                  setVagaAberta(sai.nome);
                }}
              >
                Dispensar {sai.nome} (Força {Math.round(sai.forca)}, ganha {salario(sai.salario)})
              </button>
            )}
          </div>
        )
      }
    >
      <div className={comum.pilha}>
        <section className={estilos.ficha}>
          <div>
            <h3>{j.nome}</h3>
            <p>
              {POSICAO[j.posicao]} · {j.idade} anos
            </p>
            <p className={comum.suave}>Salário normal: {salario(lote.pedido)} por semana</p>
          </div>
          <div className={estilos.forca}>
            <span>Força</span>
            <strong>{Math.round(j.forca)}</strong>
          </div>
        </section>
        <p className={j.forca > titular ? estilos.serve : comum.suave}>
          {Math.round(j.forca) > Math.round(titular)
            ? `Entra no seu time: o titular mais fraco da posição tem Força ${String(Math.round(titular))}.`
            : `Seria reserva: o titular mais fraco da posição tem Força ${String(Math.round(titular))}.`}
        </p>

        <section className={estilos.pregao} aria-live="polite">
          {disputa.lider === null ? (
            <p className={estilos.chamada}>
              {fase === 'fim' ? 'Ninguém deu lance.' : `Lance inicial: ${salario(minimo)}`}
            </p>
          ) : (
            <>
              <div className={estilos.maior}>
                <Faixa time={clubeDe(disputa.lider)} tamanho="grande" />
                <strong className={comum.numero}>{salario(disputa.lance)}</strong>
              </div>
              {fase === 'fim' && (
                <p className={estilos.chamada}>
                  {lidero ? 'Vendido! O jogador é seu.' : 'Vendido!'}
                </p>
              )}
            </>
          )}
          {fase === 'lances' && (
            <ol className={estilos.martelo}>
              {MARTELO.slice(1).map((m, i) => (
                <li key={m} data-feito={disputa.batidas > i}>
                  {m}
                </li>
              ))}
            </ol>
          )}
          {lances.length > 1 && (
            <ul className={estilos.lances}>
              {lances.slice(1).map((l) => (
                <li key={l.lance}>
                  <Faixa time={clubeDe(l.lider)} tamanho="pequena" />
                  <span className={comum.numero}>{salario(l.lance)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {fase === 'lances' && barrado !== null && (
          <p className={comum.aviso}>
            {barrado === 'elenco'
              ? 'Seu elenco está cheio (30 jogadores).'
              : `Falta caixa para as luvas (${dinheiro(luvas(minimo))}).`}
          </p>
        )}
        {(fase !== 'fim' || lidero) && (
          <Contas
            save={save}
            eu={eu}
            salarioNovo={base}
            economia={vagaAberta === null ? 0 : (sai?.salario ?? 0)}
            multa={vagaAberta === null ? 0 : (sai?.salario ?? 0) * 4}
            feito={fase === 'fim'}
          />
        )}
        {vagaAberta !== null && <p>{vagaAberta} foi dispensado.</p>}
        <p className={`${comum.suave} ${estilos.regra}`}>
          Quem leva paga {REGRA.luvasSemanas} semanas de salário na hora. O contrato vai até o fim
          da temporada, e a revenda não rende dinheiro. A sobra estimada conta público médio, sem
          prêmios.
        </p>
      </div>
    </Janela>
  );
};

type PropsContas = {
  save: SaveFutebol;
  eu: ClubeFutebol;
  salarioNovo: number;
  economia: number;
  multa: number;
  feito: boolean;
};

/** Folha, caixa e sobra da semana, antes e depois do lance. */
const Contas = ({ save, eu, salarioNovo, economia, multa, feito }: PropsContas) => {
  const folha = folhaDoClube(save, eu);
  const nova = folha + salarioNovo - economia;
  const caixa = eu.financas.saldo;
  const verba = verbaDeSalarios(save, eu);
  const linhas = [
    { nome: 'Folha por semana', antes: folha, depois: nova },
    { nome: 'Caixa', antes: caixa, depois: caixa - luvas(salarioNovo) - multa },
    { nome: 'Sobra estimada', antes: verba - folha, depois: verba - nova },
  ];
  return (
    <table className={estilos.contas}>
      <thead>
        <tr>
          <th scope="col">Suas contas</th>
          <th scope="col">Antes</th>
          <th scope="col">{feito ? 'Agora' : 'Se levar'}</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.nome}>
            <th scope="row">{l.nome}</th>
            <td>{salario(l.antes)}</td>
            <td className={l.depois < 0 ? comum.aviso : ''}>{salario(l.depois)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
