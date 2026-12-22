import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import {
  abrirVaga,
  andar,
  ateOMartelo,
  baterMartelo,
  cobrir,
  DISPUTA_NOVA,
  impedimento,
  lanceMinimo,
  loteAtual,
  luvas,
  piorReserva,
  piorTitular,
  rngDoPregao,
  sairDoLeilao,
  verbaDeSalarios,
  type Disputa,
  type Lote,
} from '../../../engine/futebol/economia/leilao';
import { multaDeDispensa } from '../../../engine/futebol/economia/acoes';
import { ECONOMIA } from '../../../engine/futebol/economia/parametros';
import { folhaDoClube } from '../../../engine/futebol/economia/semana';
import type { ClubeFutebol } from '../../../engine/futebol/jogo/tipos';
import type { JogadorFutebol } from '../../../engine/futebol/tipos';
import { useJogo } from '../../../state/jogo';
import comum from '../../componentes/comum.module.css';
import { Faixa } from '../../componentes/Faixa';
import { Janela } from '../../componentes/Janela';
import { useMeuJogo, type MeuJogo } from '../../jogo/contexto';
import { dinheiro, dinheiroExato } from '../../jogo/dinheiro';
import estilos from './Leilao.module.css';

/** Tempo entre um lance (ou batida do martelo) e o seguinte. */
const RITMO = 1300;
const FORTE = 1.2;
const BATIDAS = ['um', 'dois', 'tres'] as const;

/** Leilão entre rodadas (doc 06): aberto pelo aviso da mesa, um jogador por vez. */
export const Leilao = () => {
  const navegar = useNavigate();
  const definir = useJogo((s) => s.definir);
  const meu = useMeuJogo();
  // A disputa em andamento fica com a foto do save de quando o jogador entrou.
  const [foto, setFoto] = useState(() => ({
    meu,
    atual: loteAtual(meu.save, meu.tecnico.id),
  }));
  if (foto.atual === null) return <Navigate to="/jogo" replace />;
  return (
    <Pregao
      key={foto.atual.numero}
      foto={foto.meu}
      numero={foto.atual.numero}
      lote={foto.atual.lote}
      ultimo={foto.atual.numero >= ECONOMIA.leilao.jogadores}
      aoSeguir={() => {
        const proximo = loteAtual(meu.save, meu.tecnico.id);
        if (proximo === null) void navegar('/jogo');
        else setFoto({ meu, atual: proximo });
      }}
      aoSair={() => {
        definir(sairDoLeilao(meu.save, meu.tecnico.id));
        void navegar('/jogo');
      }}
    />
  );
};

type PropsPregao = {
  foto: MeuJogo;
  numero: number;
  lote: Lote;
  ultimo: boolean;
  aoSeguir: () => void;
  aoSair: () => void;
};

type Fase =
  { tipo: 'exame' } | { tipo: 'lances' } | { tipo: 'fim'; comprado: JogadorFutebol | null };

const Pregao = ({ foto, numero, lote, ultimo, aoSeguir, aoSair }: PropsPregao) => {
  const { t } = useTranslation();
  const definir = useJogo((s) => s.definir);
  const { save, clube, tecnico } = foto;
  const [rng] = useState(() => rngDoPregao(save, tecnico.id, numero));
  const [fase, setFase] = useState<Fase>({ tipo: 'exame' });
  const [disputa, setDisputa] = useState<Disputa>(DISPUTA_NOVA);
  const [lances, setLances] = useState<readonly Disputa[]>([]);
  const [dispensado, setDispensado] = useState<JogadorFutebol | null>(null);
  const fechado = useRef(false);

  const j = lote.jogador;
  const minimo = lanceMinimo(lote, disputa);
  const forte = Math.ceil((minimo * FORTE) / 10) * 10;
  const lidero = disputa.lider === clube.id;
  const barrado = impedimento(clube, minimo);
  const titular = Math.round(piorTitular(save, clube, j.posicao));
  const melhora = Math.round(j.forca) > titular;
  const maisFraco = piorReserva(save, clube, j);

  const registrar = (d: Disputa): void => {
    if (fechado.current) return;
    if (d.lance !== disputa.lance) setLances([d, ...lances].slice(0, 4));
    setDisputa(d);
    if (d.batidas < ECONOMIA.leilao.batidas) return;
    fechado.current = true;
    const r = baterMartelo(save, tecnico.id, lote, d);
    definir(r.save);
    setFase({ tipo: 'fim', comprado: d.lider === clube.id ? r.jogador : null });
  };

  // O relógio do leiloeiro: a cada passo, um rival cobre ou o martelo bate. Um lance recomeça a conta.
  const passo = useRef<() => void>(() => undefined);
  useEffect(() => {
    passo.current = () => {
      registrar(andar(lote, disputa, rng));
    };
  });
  useEffect(() => {
    if (fase.tipo !== 'lances') return;
    const id = setTimeout(() => {
      passo.current();
    }, RITMO);
    return () => {
      clearTimeout(id);
    };
  }, [fase, disputa]);

  const oferecer = (valor: number): void => {
    registrar(cobrir(lote, disputa, clube.id, valor));
  };
  const passar = (): void => {
    registrar(ateOMartelo(lote, disputa, rng));
  };
  const dispensar = (comprado: JogadorFutebol, sai: JogadorFutebol): void => {
    const atual = useJogo.getState().save;
    if (atual === null) return;
    definir(abrirVaga(atual, clube.id, comprado));
    setDispensado(sai);
  };

  const clubeDe = (id: string | null): ClubeFutebol | undefined =>
    id === null ? undefined : save.clubes[id];

  const rodape =
    fase.tipo === 'exame' ? (
      <div className={estilos.botoes}>
        <button
          type="button"
          className={comum.principal}
          onClick={() => {
            setFase({ tipo: 'lances' });
          }}
        >
          {t('leilao.abrir')}
        </button>
        <button type="button" className={comum.secundario} onClick={passar}>
          {t('leilao.naoQuero')}
        </button>
        <button type="button" className={comum.secundario} onClick={aoSair}>
          {t('leilao.sair')}
        </button>
      </div>
    ) : fase.tipo === 'lances' ? (
      <div className={estilos.botoes}>
        <button
          type="button"
          className={comum.principal}
          disabled={lidero || barrado !== null}
          onClick={() => {
            oferecer(minimo);
          }}
        >
          {lidero ? t('leilao.lideranca') : t('leilao.oferecer', { valor: dinheiroExato(minimo) })}
        </button>
        <button
          type="button"
          className={comum.secundario}
          disabled={lidero || impedimento(clube, forte) !== null}
          onClick={() => {
            oferecer(forte);
          }}
        >
          {t('leilao.forte', { valor: dinheiroExato(forte) })}
        </button>
        <button type="button" className={comum.secundario} disabled={lidero} onClick={passar}>
          {t('leilao.desistir')}
        </button>
      </div>
    ) : (
      <div className={estilos.botoes}>
        <button type="button" className={comum.principal} onClick={aoSeguir}>
          {t(ultimo ? 'leilao.voltar' : 'leilao.proximo')}
        </button>
        {fase.comprado !== null && dispensado === null && maisFraco !== undefined && (
          <button
            type="button"
            className={`${comum.secundario} ${estilos.larga}`}
            onClick={() => {
              if (fase.comprado !== null) dispensar(fase.comprado, maisFraco);
            }}
          >
            {t('leilao.dispensar', {
              nome: maisFraco.nome,
              forca: Math.round(maisFraco.forca),
              valor: dinheiroExato(maisFraco.salario),
            })}
          </button>
        )}
      </div>
    );

  return (
    <Janela
      modal
      titulo={t('leilao.titulo', { n: numero, total: ECONOMIA.leilao.jogadores })}
      rodape={rodape}
    >
      <div className={comum.pilha}>
        <section className={estilos.ficha}>
          <div>
            <h3>{j.nome}</h3>
            <p>
              {t('leilao.dados', { posicao: t(`leilao.posicao.${j.posicao}`), idade: j.idade })}
            </p>
            <p className={comum.suave}>
              {t('leilao.salarioNormal', { valor: dinheiroExato(lote.pedido) })}
            </p>
          </div>
          <div className={estilos.forca}>
            <span>{t('leilao.forca')}</span>
            <strong>{Math.round(j.forca)}</strong>
          </div>
        </section>
        <p className={melhora ? estilos.serve : comum.suave}>
          {t(melhora ? 'leilao.titular' : 'leilao.reserva', { n: titular })}
        </p>

        <section className={estilos.pregao} aria-live="polite">
          {disputa.lider === null ? (
            <p className={estilos.chamada}>
              {fase.tipo === 'fim'
                ? t('leilao.semLance')
                : t('leilao.inicial', { valor: dinheiroExato(minimo) })}
            </p>
          ) : (
            <div className={estilos.maior}>
              <Faixa time={clubeDe(disputa.lider)} tamanho="grande" />
              <strong className={comum.numero}>{dinheiroExato(disputa.lance)}</strong>
            </div>
          )}
          {fase.tipo === 'fim' && disputa.lider !== null && (
            <p className={estilos.chamada}>{t(lidero ? 'leilao.seu' : 'leilao.vendido')}</p>
          )}
          {fase.tipo === 'lances' && (
            <ol className={estilos.martelo}>
              {BATIDAS.map((b, i) => (
                <li key={b} data-feito={disputa.batidas > i}>
                  {t(`leilao.batidas.${b}`)}
                </li>
              ))}
            </ol>
          )}
          {lances.length > 1 && (
            <ul className={estilos.lances}>
              {lances.slice(1).map((l) => (
                <li key={l.lance}>
                  <Faixa time={clubeDe(l.lider)} tamanho="pequena" />
                  <span className={comum.numero}>{dinheiroExato(l.lance)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {fase.tipo === 'lances' && barrado !== null && (
          <p className={comum.aviso}>
            {barrado === 'elenco'
              ? t('leilao.semVaga')
              : t('leilao.semCaixa', { valor: dinheiro(luvas(minimo)) })}
          </p>
        )}
        {(fase.tipo !== 'fim' || fase.comprado !== null) && (
          <Contas
            foto={foto}
            salario={lidero ? disputa.lance : minimo}
            sai={dispensado}
            feito={fase.tipo === 'fim'}
          />
        )}
        {dispensado !== null && (
          <p role="status">{t('leilao.dispensado', { nome: dispensado.nome })}</p>
        )}
        <p className={`${comum.suave} ${estilos.regra}`}>
          {t('leilao.regra', { n: ECONOMIA.leilao.luvasSemanas })}
        </p>
      </div>
    </Janela>
  );
};

type PropsContas = {
  foto: MeuJogo;
  salario: number;
  sai: JogadorFutebol | null;
  feito: boolean;
};

/** Folha, caixa e sobra da semana, antes e depois do lance. */
const Contas = ({ foto: { save, clube }, salario, sai, feito }: PropsContas) => {
  const { t } = useTranslation();
  const folha = folhaDoClube(save, clube);
  const nova = folha + salario - (sai?.salario ?? 0);
  const caixa = clube.financas.saldo;
  const verba = verbaDeSalarios(save, clube);
  const linhas = [
    { chave: 'folha', antes: folha, depois: nova },
    {
      chave: 'caixa',
      antes: caixa,
      depois: caixa - luvas(salario) - (sai === null ? 0 : multaDeDispensa(sai)),
    },
    { chave: 'sobra', antes: verba - folha, depois: verba - nova },
  ] as const;
  return (
    <table className={estilos.contas}>
      <thead>
        <tr>
          <th scope="col">{t('leilao.contas')}</th>
          <th scope="col">{t('leilao.antes')}</th>
          <th scope="col">{t(feito ? 'leilao.agora' : 'leilao.seLevar')}</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.chave}>
            <th scope="row">{t(`leilao.${l.chave}`)}</th>
            <td>{dinheiroExato(l.antes)}</td>
            <td className={l.depois < 0 ? comum.aviso : ''}>{dinheiroExato(l.depois)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
