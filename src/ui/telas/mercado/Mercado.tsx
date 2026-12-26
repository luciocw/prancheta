import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  aceitarProposta,
  descontoDaClausula,
  fazerOferta,
  recusarProposta,
  salarioParaAssinar,
} from '../../../engine/futebol/economia/acoes';
import { ECONOMIA } from '../../../engine/futebol/economia/parametros';
import { folhaDoClube } from '../../../engine/futebol/economia/semana';
import type { ItemDoMercado } from '../../../engine/futebol/jogo/tipos';
import type { JogadorFutebol, PosicaoFutebol } from '../../../engine/futebol/tipos';
import { useJogo } from '../../../state/jogo';
import { DicaDoAuxiliar } from '../../componentes/DicaDoAuxiliar';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro, lerValor } from '../../jogo/dinheiro';
import { Emprestimos } from './Emprestimos';
import estilos from './Mercado.module.css';

const ABAS = ['disponiveis', 'meusAVenda', 'propostas', 'emprestimos'] as const;
type Aba = (typeof ABAS)[number];
const POSICOES: readonly PosicaoFutebol[] = ['G', 'D', 'M', 'A'];
const TETOS = [0, 250_000, 1_000_000, 5_000_000, 20_000_000] as const;
const ORDENS = ['porForca', 'porPreco', 'porIdade'] as const;
type Ordem = (typeof ORDENS)[number];

const ehPosicao = (v: string): v is PosicaoFutebol => POSICOES.some((p) => p === v);
const ehOrdem = (v: string): v is Ordem => ORDENS.some((o) => o === v);

type Linha = { item: ItemDoMercado; j: JogadorFutebol };

/** Mercado (doc 06): disponíveis com filtros, meus à venda e propostas recebidas. */
export const Mercado = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const [aba, setAba] = useState<Aba>('disponiveis');
  const [posicao, setPosicao] = useState<PosicaoFutebol | null>(null);
  const [teto, setTeto] = useState(0);
  const [ordem, setOrdem] = useState<Ordem>('porForca');
  // Guarda a linha toda: depois da compra o jogador sai da lista, e a folha mostra a resposta.
  const [linhaAberta, setAberto] = useState<Linha | null>(null);

  const disponiveis: Linha[] = save.mercado
    .filter((m) => m.clubeId !== clube.id)
    .flatMap((item) => {
      const j = save.jogadores[item.jogadorId];
      return j === undefined ? [] : [{ item, j }];
    })
    .filter(
      ({ item, j }) =>
        (posicao === null || j.posicao === posicao) && (teto === 0 || item.preco <= teto),
    )
    .sort((a, b) =>
      ordem === 'porForca'
        ? b.j.forca - a.j.forca
        : ordem === 'porPreco'
          ? a.item.preco - b.item.preco
          : a.j.idade - b.j.idade,
    );
  const aVenda = clube.elenco
    .map((id) => save.jogadores[id])
    .filter((j): j is JogadorFutebol => j !== undefined && j.aVenda !== null);
  const propostas = save.propostas.filter((p) => clube.elenco.includes(p.jogadorId));

  return (
    <div className={comum.pilha}>
      <DicaDoAuxiliar dica="mercado" temporada={save.temporada} />
      <div className={comum.abas} role="tablist">
        {ABAS.map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            className={comum.secundario}
            aria-selected={aba === a}
            onClick={() => {
              setAba(a);
            }}
          >
            {t(`mercado.${a}`)}
            {a === 'propostas' && propostas.length > 0 && ` (${String(propostas.length)})`}
          </button>
        ))}
      </div>

      {aba === 'disponiveis' && linhaAberta !== null && (
        <FolhaDeProposta
          linha={linhaAberta}
          aoFechar={() => {
            setAberto(null);
          }}
        />
      )}

      {aba === 'disponiveis' && linhaAberta === null && (
        <>
          <div className={comum.acoes}>
            <label className={comum.campo}>
              <span className={comum.rotulo}>{t('mercado.posicao')}</span>
              <select
                value={posicao ?? ''}
                onChange={(e) => {
                  const v = e.target.value;
                  setPosicao(ehPosicao(v) ? v : null);
                }}
              >
                <option value="">{t('mercado.todas')}</option>
                {POSICOES.map((p) => (
                  <option key={p} value={p}>
                    {t(`posicao.${p}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className={comum.campo}>
              <span className={comum.rotulo}>{t('mercado.precoMax')}</span>
              <select
                value={teto}
                onChange={(e) => {
                  setTeto(Number(e.target.value));
                }}
              >
                {TETOS.map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? t('mercado.semLimite') : dinheiro(v)}
                  </option>
                ))}
              </select>
            </label>
            <label className={comum.campo}>
              <span className={comum.rotulo}>{t('mercado.ordenar')}</span>
              <select
                value={ordem}
                onChange={(e) => {
                  const v = e.target.value;
                  if (ehOrdem(v)) setOrdem(v);
                }}
              >
                {ORDENS.map((o) => (
                  <option key={o} value={o}>
                    {t(`mercado.${o}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {disponiveis.length === 0 ? (
            <p className={comum.suave}>{t('mercado.nenhum')}</p>
          ) : (
            <ul className={estilos.lista}>
              {disponiveis.map(({ item, j }) => (
                <li key={j.id}>
                  <button
                    type="button"
                    className={estilos.linha}
                    onClick={() => {
                      setAberto({ item, j });
                    }}
                  >
                    <span className={estilos.posicao}>{t(`posicao.${j.posicao}`)}</span>
                    <span className={estilos.nome}>
                      {j.nome}
                      <small className={comum.suave}>
                        {item.clubeId === null
                          ? t('mercado.deFora')
                          : (save.clubes[item.clubeId]?.nome ?? '')}{' '}
                        ·{' '}
                        {t('mercado.pedeSalario', {
                          valor: dinheiro(salarioParaAssinar(save, j, clube)),
                        })}
                      </small>
                    </span>
                    <span className={comum.suave}>{t('elenco.idade', { n: j.idade })}</span>
                    <span className={estilos.forca}>{j.forca}</span>
                    <span className={`${comum.numero} ${estilos.preco}`}>
                      {dinheiro(item.preco)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {aba === 'meusAVenda' &&
        (aVenda.length === 0 ? (
          <p className={comum.suave}>{t('mercado.nenhumAVenda')}</p>
        ) : (
          <ul className={estilos.lista}>
            {aVenda.map((j) => (
              <li key={j.id}>
                <Link to={`/jogo/jogador/${j.id}`} className={estilos.linha}>
                  <span className={estilos.posicao}>{t(`posicao.${j.posicao}`)}</span>
                  <span className={estilos.nome}>{j.nome}</span>
                  <span className={comum.suave}>{t('elenco.idade', { n: j.idade })}</span>
                  <span className={estilos.forca}>{j.forca}</span>
                  <span className={`${comum.numero} ${estilos.preco}`}>
                    {dinheiro(j.aVenda ?? 0)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}

      {aba === 'emprestimos' && <Emprestimos />}

      {aba === 'propostas' && <Propostas />}

      <p className={`${comum.suave} ${comum.numero}`}>
        {t('mercado.rodape', {
          saldo: dinheiro(clube.financas.saldo),
          folha: dinheiro(folhaDoClube(save, clube)),
        })}
      </p>
    </div>
  );
};

const Propostas = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const propostas = save.propostas.filter((p) => clube.elenco.includes(p.jogadorId));
  const vender = (id: string, comClausula: boolean): void => {
    const r = aceitarProposta(save, id, comClausula);
    if (r.ok) definir(r.save);
    setMensagem(t(r.ok ? 'clube.feito' : `motivo.${r.motivo}`));
  };
  return (
    <>
      {propostas.length === 0 ? (
        <p className={comum.suave}>{t('mercado.nenhumaProposta')}</p>
      ) : (
        <ul className={estilos.lista}>
          {propostas.map((p) => (
            <li key={p.id} className={`${comum.cartao} ${comum.pilha}`}>
              <strong>{save.jogadores[p.jogadorId]?.nome}</strong>
              <span className={comum.numero}>
                {t('mercado.proposta', {
                  clube: save.clubes[p.clubeId]?.nome ?? '',
                  valor: dinheiro(p.valor),
                })}
              </span>
              <div className={comum.acoes}>
                <button
                  type="button"
                  className={comum.secundario}
                  onClick={() => {
                    vender(p.id, false);
                  }}
                >
                  {t('mercado.aceitar')}
                </button>
                <button
                  type="button"
                  className={comum.secundario}
                  onClick={() => {
                    vender(p.id, true);
                  }}
                >
                  {t('mercado.aceitarComClausula', {
                    menos: descontoDaClausula(save.jogadores[p.jogadorId]?.idade ?? 30) * 100,
                    parte: ECONOMIA.clausula.parte * 100,
                  })}
                </button>
                <button
                  type="button"
                  className={comum.secundario}
                  onClick={() => {
                    definir(recusarProposta(save, p.id));
                  }}
                >
                  {t('mercado.recusar')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {mensagem !== null && <p role="status">{mensagem}</p>}
    </>
  );
};

/** Folha de proposta: valor e salário, com o caixa e a folha depois do negócio. */
const FolhaDeProposta = ({ linha, aoFechar }: { linha: Linha; aoFechar: () => void }) => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const pedido = salarioParaAssinar(save, linha.j, clube);
  const [valor, setValor] = useState(String(linha.item.preco));
  const [salario, setSalario] = useState(String(pedido));
  const [resposta, setResposta] = useState<string | null>(null);
  const [contra, setContra] = useState<number | null>(null);
  const v = lerValor(valor) ?? 0;
  const s = lerValor(salario) ?? 0;

  const enviar = (oferta: number): void => {
    const r = fazerOferta(save, clube.id, linha.j.id, oferta, s, 3);
    if (r.tipo === 'aceita') {
      definir(r.save);
      setResposta(t('mercado.aceita', { nome: linha.j.nome }));
      setContra(null);
      return;
    }
    if (r.tipo === 'contraproposta') {
      setContra(r.valor);
      setResposta(t('mercado.contraproposta', { valor: dinheiro(r.valor) }));
      return;
    }
    setContra(null);
    setResposta(t(`motivo.${r.motivo}`));
  };

  const fechado = !save.mercado.some((m) => m.jogadorId === linha.j.id);

  return (
    <section className={`${comum.cartao} ${comum.pilha}`} aria-labelledby="folha-proposta">
      <h2 id="folha-proposta" className={comum.rotulo}>
        {t('mercado.oferta', { nome: linha.j.nome })}
      </h2>
      <p className={comum.numero}>
        {t('ficha.dados', {
          posicao: t(`posicao.${linha.j.posicao}`),
          idade: linha.j.idade,
          forca: linha.j.forca,
        })}
      </p>
      {!fechado && (
        <>
          <div className={comum.acoes}>
            <label className={comum.campo}>
              <span className={comum.rotulo}>{t('mercado.valor')}</span>
              <input
                inputMode="numeric"
                value={valor}
                onChange={(e) => {
                  setValor(e.target.value);
                }}
              />
            </label>
            <label className={comum.campo}>
              <span className={comum.rotulo}>{t('mercado.salario')}</span>
              <input
                inputMode="numeric"
                value={salario}
                onChange={(e) => {
                  setSalario(e.target.value);
                }}
              />
            </label>
          </div>
          <p className={`${comum.numero} ${clube.financas.saldo - v < 0 ? comum.aviso : ''}`}>
            {t('mercado.saldoDepois', { valor: dinheiro(clube.financas.saldo - v) })}
          </p>
          <p className={comum.numero}>
            {t('mercado.folhaDepois', { valor: dinheiro(folhaDoClube(save, clube) + s) })}
          </p>
        </>
      )}
      {resposta !== null && <p role="status">{resposta}</p>}
      <div className={comum.acoes}>
        {!fechado && (
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              enviar(v);
            }}
          >
            {t('mercado.enviar')}
          </button>
        )}
        {!fechado && contra !== null && (
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              setValor(String(contra));
              enviar(contra);
            }}
          >
            {t('mercado.usarContraproposta', { valor: dinheiro(contra) })}
          </button>
        )}
        <button type="button" className={comum.secundario} onClick={aoFechar}>
          {t('mercado.fechar')}
        </button>
      </div>
    </section>
  );
};
