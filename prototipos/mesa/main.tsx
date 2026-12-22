/**
 * Protótipo da "mesa única": a interface nova sobre o motor real do jogo.
 * Não faz parte do app publicado. Ver README.md desta pasta.
 */
import { openDB } from 'idb';
import { Suspense, use, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { CORES_UNIFORME } from '../../src/data/paleta';
import { Rng } from '../../src/engine/core/rng';
import { saldo, type LinhaTabela } from '../../src/engine/core/tabela';
import { bilheteriaDoJogo } from '../../src/engine/futebol/economia/semana';
import {
  disponivel,
  grupoNaEscalacao,
  MAX_BANCO,
  melhorEscalacao,
  reorganizarFormacao,
  trocarNaEscalacao,
} from '../../src/engine/futebol/escalacao';
import { definirEscalacao } from '../../src/engine/futebol/jogo/acoes';
import {
  chaveNoInstante,
  eventosAte,
  minutoNaTela,
  parciaisDaRodada,
  placarAte,
} from '../../src/engine/futebol/jogo/aoVivo';
import {
  clubeDoTecnico,
  elencoDe,
  forcaDoClube,
  ligaDoClube,
  posicaoNaTabela,
  proximoJogo,
  tabelaDaLiga,
  ultimosResultados,
} from '../../src/engine/futebol/jogo/consultas';
import { clubesDoModo, ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import {
  concluirRodada,
  escalacaoValida,
  type PartidaJogada,
} from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type {
  ClubeFutebol,
  CompeticaoLiga,
  SaveFutebol,
} from '../../src/engine/futebol/jogo/tipos';
import { PARTIDA } from '../../src/engine/futebol/parametros';
import { relogioDe, situacaoNoInstante, type Mudanca } from '../../src/engine/futebol/partida';
import {
  FORMACOES,
  POSTURAS,
  type Escalacao,
  type JogadorFutebol,
  type Titular,
} from '../../src/engine/futebol/tipos';
import { dinheiro, pessoas } from '../../src/ui/jogo/dinheiro';
import {
  comMudanca,
  prepararAoVivo,
  useRelogio,
  VELOCIDADES,
  type Rodada,
  type VezNaRodada,
} from '../../src/ui/telas/rodada/useRodada';

const POSTURA = { retranca: 'Retranca', equilibrada: 'Equilibrada', ofensiva: 'Ofensiva' } as const;
const SERIE = ['', 'Série A', 'Série B', 'Série C', 'Série D'] as const;
const ORDEM = { G: 0, D: 1, M: 2, A: 3 } as const;

// ---------- Cores do clube ----------

type Cores = ClubeFutebol['cores'];

const luminancia = (hex: string): number => {
  const canal = (i: number): number => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
};

const contraste = (a: string, b: string): number => {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/**
 * Fundo na cor 1 e texto na cor 2; se o par não der leitura, o texto vira preto ou branco.
 * `--n` é para nomes grandes (contraste 3:1) e `--t` para texto pequeno (4,5:1).
 */
const pintura = (cores: Cores): CSSProperties => {
  const [f, b] = [CORES_UNIFORME[cores[0]], CORES_UNIFORME[cores[1]]];
  const { preto, branco } = CORES_UNIFORME;
  const neutro = contraste(f, preto) > contraste(f, branco) ? preto : branco;
  return Object.fromEntries([
    ['--f', f],
    ['--b', b],
    ['--n', contraste(f, b) >= 3 ? b : neutro],
    ['--t', contraste(f, b) >= 4.5 ? b : neutro],
  ]);
};

const Faixa = ({ clube, dir = false }: { clube: ClubeFutebol | undefined; dir?: boolean }) =>
  clube === undefined ? null : (
    <span className={dir ? 'faixa dir' : 'faixa'} style={pintura(clube.cores)} title={clube.nome}>
      {clube.nome}
    </span>
  );

// ---------- Gravação no aparelho ----------

const abrirBanco = () =>
  openDB('prancheta-mesa', 1, {
    upgrade: (db) => {
      db.createObjectStore('save');
    },
  });

const lerDoAparelho = async (): Promise<SaveFutebol | null> => {
  try {
    const lido = lerSave(await (await abrirBanco()).get('save', 'auto'));
    return lido.ok ? lido.valor : null;
  } catch {
    return null;
  }
};

const gravar = async (save: SaveFutebol | null): Promise<void> => {
  try {
    const db = await abrirBanco();
    if (save === null) await db.delete('save', 'auto');
    else await db.put('save', save, 'auto');
  } catch {
    // Sem armazenamento o protótipo continua funcionando, só não guarda.
  }
};

// ---------- Peças ----------

const Janela = ({
  titulo,
  aoFechar,
  rodape,
  children,
}: {
  titulo: string;
  aoFechar?: () => void;
  rodape?: ReactNode;
  children: ReactNode;
}) => {
  useEffect(() => {
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') aoFechar?.();
    };
    window.addEventListener('keydown', tecla);
    return () => {
      window.removeEventListener('keydown', tecla);
    };
  }, [aoFechar]);
  return (
    <div className="fundo">
      <div className="janela" role="dialog" aria-modal="true" aria-label={titulo}>
        <header>
          <h2>{titulo}</h2>
          {aoFechar !== undefined && (
            <button
              type="button"
              className="botao"
              aria-label="Fechar"
              autoFocus
              onClick={aoFechar}
            >
              ✕
            </button>
          )}
        </header>
        <div className="conteudo">{children}</div>
        {rodape !== undefined && <footer>{rodape}</footer>}
      </div>
    </div>
  );
};

const Classificacao = ({
  save,
  liga,
  linhas,
  meuId,
}: {
  save: SaveFutebol;
  liga: CompeticaoLiga;
  linhas: readonly LinhaTabela[];
  meuId: string;
}) => (
  <table className="tabela">
    <colgroup>
      <col style={{ width: 32 }} />
      <col />
      {['P', 'J', 'V', 'E', 'D', 'SG'].map((c) => (
        <col key={c} style={{ width: 27 }} />
      ))}
    </colgroup>
    <thead>
      <tr>
        {['', 'Time', 'P', 'J', 'V', 'E', 'D', 'SG'].map((c) => (
          <th key={c}>{c}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {linhas.map((l, i) => {
        const pos = i + 1;
        const zona = pos <= liga.sobem ? 'sobe' : pos > liga.clubes.length - liga.caem ? 'cai' : '';
        return (
          <tr key={l.clubeId} className={`${zona} ${l.clubeId === meuId ? 'eu' : ''}`}>
            <td className="num">{pos}</td>
            <td>
              <Faixa clube={save.clubes[l.clubeId]} />
            </td>
            {[l.pontos, l.jogos, l.vitorias, l.empates, l.derrotas, saldo(l)].map((n, i) => (
              <td key={i} className="num">
                {n}
              </td>
            ))}
          </tr>
        );
      })}
    </tbody>
  </table>
);

// ---------- Escolha do time ----------

const Inicio = ({ aoComecar }: { aoComecar: (s: SaveFutebol) => void }) => {
  const [abrindo, setAbrindo] = useState(false);
  const times = clubesDoModo({ tipo: 'mundo', pais: 'BR' }).filter(
    (c) => c.dados.pais === 'BR' && c.divisao === 4,
  );
  const comecar = (clubeId: string): void => {
    setAbrindo(true);
    // Deixa o aviso aparecer antes de criar o mundo, que ocupa o aparelho por um instante.
    window.setTimeout(() => {
      aoComecar(
        novoJogo({
          semente: Date.now() % 2_147_483_647,
          tecnicos: [{ nome: 'Você', inicio: { tipo: 'livre', clubeId } }],
          modo: { tipo: 'mundo', pais: 'BR' },
          duracao: 'completa',
        }),
      );
    }, 50);
  };
  const sortear = (): void => {
    const sorteado = times[Math.floor(Math.random() * times.length)];
    if (sorteado !== undefined) comecar(sorteado.dados.id);
  };
  return (
    <main className="inicio">
      <div>
        <h1>Prancheta</h1>
        <p>Você começa na Série D. Escolha o time, e a tela inteira veste as cores dele.</p>
        <button type="button" className="botao jogar" disabled={abrindo} onClick={sortear}>
          {abrindo ? 'Montando os elencos…' : 'Sortear meu time'}
        </button>
        <div className="times">
          {times.map(({ dados }) => (
            <button
              key={dados.id}
              type="button"
              disabled={abrindo}
              onClick={() => {
                comecar(dados.id);
              }}
            >
              <span className="faixa" style={pintura(dados.cores)}>
                {dados.nome}
              </span>
              <span className="num">{dados.regiao}</span>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
};

// ---------- Mesa ----------

type Aberta = 'tabela' | 'mercado' | 'clube' | 'jogo' | null;

type PropsDaMesa = {
  save: SaveFutebol;
  clube: ClubeFutebol;
  liga: CompeticaoLiga;
  aberta: Aberta;
  aoAbrir: (a: Aberta) => void;
  aoMudar: (s: SaveFutebol) => void;
  aoJogar: () => void;
  aoRecomecar: () => void;
};

const situacaoCurta = (j: JogadorFutebol): string => {
  if (j.situacao.tipo === 'lesionado') return ` (lesão, ${String(j.situacao.semanas)} sem)`;
  if (j.situacao.tipo === 'suspenso') return ' (suspenso)';
  return '';
};

const Mesa = ({
  save,
  clube,
  liga,
  aberta,
  aoAbrir,
  aoMudar,
  aoJogar,
  aoRecomecar,
}: PropsDaMesa) => {
  const [marcado, setMarcado] = useState<string | null>(null);
  const elenco = elencoDe(save, clube);
  const porId = new Map(elenco.map((j) => [j.id, j]));
  const escalacao = clube.escalacao ?? melhorEscalacao(elenco, '4-4-2', 'equilibrada');
  const valida = escalacaoValida(save, clube, escalacao);
  const tabela = tabelaDaLiga(save, liga);
  const posicao = posicaoNaTabela(tabela, clube.id);
  const jogo = proximoJogo(save, clube.id);
  const emCasa = jogo?.mandante === clube.id;
  const rival = save.clubes[(emCasa ? jogo.visitante : jogo?.mandante) ?? ''];
  const estilo = rival === undefined ? undefined : save.tecnicos[rival.tecnicoId]?.estilo;
  const ligaDoJogo = save.competicoes[jogo?.competicaoId ?? ''];
  const folha = elenco.reduce((s, j) => s + j.salario, 0);
  const fora = elenco
    .filter((j) => grupoNaEscalacao(escalacao, j.id) === 'fora')
    .sort((a, b) => ORDEM[a.posicao] - ORDEM[b.posicao] || b.forca - a.forca);

  const escalar = (e: Escalacao): void => {
    aoMudar(definirEscalacao(save, clube.id, e));
  };
  const tocar = (id: string): void => {
    if (marcado === null) {
      setMarcado(id);
      return;
    }
    escalar(trocarNaEscalacao(escalacao, marcado, id));
    setMarcado(null);
  };

  const linha = (id: string, lugar?: Titular['lugar']) => {
    const j = porId.get(id);
    if (j === undefined) return null;
    const classes = [
      'jogador',
      lugar === undefined ? '' : 'titular',
      disponivel(j) ? '' : 'ausente',
    ];
    return (
      <li key={id}>
        <button
          type="button"
          className={classes.join(' ')}
          aria-pressed={marcado === id}
          onClick={() => {
            tocar(id);
          }}
        >
          <b>{lugar ?? j.posicao}</b>
          <span>
            {j.nome}
            {lugar !== undefined && lugar !== j.posicao && ` (${j.posicao})`}
            {situacaoCurta(j)}
          </span>
          <span className="num">{j.nacionalidade}</span>
          <span className="num">{Math.round(j.condicao)}%</span>
          <span className="num forca">{j.forca}</span>
          <span className="num">{dinheiro(j.salario).replace('$ ', '')}</span>
          <span className="num">{j.gols}</span>
        </button>
      </li>
    );
  };

  return (
    <main className="mesa" style={pintura(clube.cores)}>
      <header className="topo">
        <h1>{clube.nome}</h1>
        <div className="num">
          {SERIE[liga.divisao]} · {posicao}º
          <br />
          Caixa {dinheiro(clube.financas.saldo)}
        </div>
      </header>
      <nav className="menu">
        {(
          [
            ['tabela', 'Tabela'],
            ['mercado', 'Mercado'],
            ['clube', 'Clube'],
            ['jogo', 'Jogo'],
          ] as const
        ).map(([id, nome]) => (
          <button
            key={id}
            type="button"
            className="botao"
            onClick={() => {
              aoAbrir(id);
            }}
          >
            {nome}
          </button>
        ))}
      </nav>

      <div className="corpo">
        <section className="painel" aria-label="Próximo jogo e tática">
          <div className="jogo">
            <Faixa clube={rival} />
            <b>{emCasa ? 'Em casa' : 'Fora'}</b>
            <small>
              {ligaDoJogo === undefined ? 'Copa' : `Rodada ${String((jogo?.rodada ?? 0) + 1)}`} ·
              Força {rival === undefined ? '' : Math.round(forcaDoClube(save, rival))} contra{' '}
              {Math.round(forcaDoClube(save, clube))} sua
              {estilo !== undefined && ` · ${POSTURA[estilo.postura]} ${estilo.formacao}`}
            </small>
          </div>
          <div className="tatica">
            <select
              id="formacao"
              className="botao"
              aria-label="Formação"
              value={escalacao.formacao}
              onChange={(e) => {
                const f = FORMACOES.find((x) => x === e.target.value);
                if (f !== undefined) escalar(reorganizarFormacao(elenco, escalacao, f));
              }}
            >
              {FORMACOES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            {POSTURAS.map((p) => (
              <button
                key={p}
                type="button"
                className="botao"
                aria-pressed={escalacao.postura === p}
                onClick={() => {
                  escalar({ ...escalacao, postura: p });
                }}
              >
                {POSTURA[p]}
              </button>
            ))}
            <button
              type="button"
              className="botao auto"
              onClick={() => {
                escalar(melhorEscalacao(elenco, escalacao.formacao, escalacao.postura));
                setMarcado(null);
              }}
            >
              Escalar os melhores
            </button>
          </div>
          <div className="lado">
            <Classificacao save={save} liga={liga} linhas={tabela} meuId={clube.id} />
          </div>
        </section>

        <section className="elenco" aria-label="Elenco">
          <div className="cab" aria-hidden="true">
            <span />
            <span>Titulares</span>
            <span>País</span>
            <span>Físico</span>
            <span>F</span>
            <span>Salário</span>
            <span>Gol</span>
          </div>
          <ul>{escalacao.titulares.map((x) => linha(x.jogadorId, x.lugar))}</ul>
          <h2 className="divisa">
            Banco ({escalacao.banco.length} de {MAX_BANCO})
          </h2>
          <ul>{escalacao.banco.map((id) => linha(id))}</ul>
          {fora.length > 0 && <h2 className="divisa">Fora do jogo</h2>}
          <ul>{fora.map((j) => linha(j.id))}</ul>
        </section>
      </div>

      <footer className="pe">
        {!valida ? (
          <p className="aviso" role="alert">
            Tem titular sem condição de jogo. Troque ou toque em “Escalar os melhores”.
          </p>
        ) : (
          <p>
            {marcado === null
              ? 'Toque em dois jogadores para trocar um pelo outro.'
              : `${porId.get(marcado)?.nome ?? ''} troca com quem?`}
          </p>
        )}
        <button type="button" className="botao jogar" disabled={!valida} onClick={aoJogar}>
          JOGAR
        </button>
      </footer>

      {aberta === 'tabela' && <JanelaDaTabela {...{ save, clube, liga, aoAbrir }} />}
      {aberta === 'mercado' && (
        <Janela
          titulo="Mercado"
          aoFechar={() => {
            aoAbrir(null);
          }}
        >
          <p>Quem está à venda hoje. No protótipo é só para ver; comprar fica para depois.</p>
          <ul className="ficha mercado">
            {[...save.mercado]
              .map((m) => ({ ...m, j: save.jogadores[m.jogadorId] }))
              .filter((m) => m.clubeId !== clube.id)
              .sort((a, b) => (b.j?.forca ?? 0) - (a.j?.forca ?? 0))
              .filter((m) => m.preco <= clube.financas.saldo * 2)
              .slice(0, 40)
              .map((m) => (
                <li key={m.jogadorId}>
                  <b>{m.j?.posicao}</b>
                  <span>
                    {m.j?.nome}
                    <small>
                      {m.j?.idade} anos · {save.clubes[m.clubeId ?? '']?.nome ?? 'Sem clube'}
                    </small>
                  </span>
                  <b className="num">{m.j?.forca}</b>
                  <span className="num">{dinheiro(m.preco)}</span>
                </li>
              ))}
          </ul>
        </Janela>
      )}
      {aberta === 'clube' && (
        <Janela
          titulo="Clube"
          aoFechar={() => {
            aoAbrir(null);
          }}
        >
          <ul className="ficha num">
            {[
              ['Caixa', dinheiro(clube.financas.saldo)],
              ['Folha por semana', dinheiro(folha)],
              ['Dívida no banco', dinheiro(clube.financas.divida)],
              ['Estádio', `${pessoas(clube.financas.capacidade)} lugares`],
              ['Ingresso', dinheiro(clube.financas.ingresso)],
              ['Último público', pessoas(clube.financas.ultimoPublico)],
              ['Confiança da diretoria', `${String(Math.round(clube.diretoria.confianca))} de 100`],
              ['Últimos jogos', ultimosResultados(save, clube.id).join(' ') || 'Nenhum ainda'],
            ].map(([nome, valor]) => (
              <li key={nome}>
                <span>{nome}</span>
                <b>{valor}</b>
              </li>
            ))}
          </ul>
        </Janela>
      )}
      {aberta === 'jogo' && (
        <Janela
          titulo="Jogo"
          aoFechar={() => {
            aoAbrir(null);
          }}
          rodape={
            <button type="button" className="botao" style={{ width: '100%' }} onClick={aoRecomecar}>
              Apagar e escolher outro time
            </button>
          }
        >
          <p>
            Protótipo da mesa única, com o motor de verdade. O jogo fica salvo neste aparelho e não
            se mistura com o seu jogo atual.
          </p>
        </Janela>
      )}
    </main>
  );
};

const JanelaDaTabela = ({
  save,
  clube,
  liga,
  aoAbrir,
}: Pick<PropsDaMesa, 'save' | 'clube' | 'liga' | 'aoAbrir'>) => {
  const [divisao, setDivisao] = useState(liga.divisao);
  const vista = Object.values(save.competicoes).find(
    (l) => l.piramide === liga.piramide && l.divisao === divisao,
  );
  return (
    <Janela
      titulo="Classificação"
      aoFechar={() => {
        aoAbrir(null);
      }}
    >
      <div className="abas">
        {[1, 2, 3, 4].map((d) => (
          <button
            key={d}
            type="button"
            className="botao"
            aria-pressed={d === divisao}
            onClick={() => {
              setDivisao(d);
            }}
          >
            {SERIE[d]}
          </button>
        ))}
      </div>
      {vista !== undefined && (
        <>
          <Classificacao
            save={save}
            liga={vista}
            linhas={tabelaDaLiga(save, vista)}
            meuId={clube.id}
          />
          <p style={{ marginTop: 8 }}>
            {[
              vista.sobem > 0 ? `Verde: ${String(vista.sobem)} sobem` : '',
              vista.caem > 0 ? `Vermelho: ${String(vista.caem)} caem` : '',
            ]
              .filter((x) => x !== '')
              .join(' · ')}
          </p>
        </>
      )}
    </Janela>
  );
};

// ---------- Rodada ao vivo ----------

type PropsDaRodada = {
  save: SaveFutebol;
  clube: ClubeFutebol;
  liga: CompeticaoLiga;
  inicial: Rodada;
  aoConcluir: (jogadas: readonly PartidaJogada[]) => void;
};

const AoVivo = ({ save, clube, liga, inicial, aoConcluir }: PropsDaRodada) => {
  const [rodada, setRodada] = useState(inicial);
  const [tabela, setTabela] = useState(false);
  const relogio = useRelogio(rodada);
  const { minha } = rodada;
  const vez = rodada.vezes[0];
  const fim = relogio.parada === 'fim';
  const nome = (id: string): string => save.jogadores[id]?.nome ?? '';
  const placar = placarAte(minha.resultado, relogio.chave);
  const lances = eventosAte(minha.resultado, relogio.chave);
  const deQuem = (lado: 0 | 1): string =>
    lances
      .flatMap(({ evento: e, relogio: r }) => {
        if (e.tipo === 'gol' && e.lado === lado)
          return [`${nome(e.jogadorId)} ${minutoNaTela(r)}'${e.penalti ? ' (p)' : ''}`];
        if (e.tipo === 'vermelho' && e.lado === lado)
          return [`${nome(e.jogadorId)} expulso ${minutoNaTela(r)}'`];
        return [];
      })
      .join(', ');

  const recentes = chaveNoInstante(
    relogio.t - Math.ceil(2500 / relogio.msPorLance),
    minha.resultado,
  );
  const ligas = Object.values(save.competicoes)
    .filter((l) => l.piramide === liga.piramide)
    .sort((a, b) => a.divisao - b.divisao);
  const daLiga = minha.partida.competicaoId === liga.id;
  const secoes = [
    ...(daLiga ? [] : [{ id: minha.partida.competicaoId, titulo: 'Copa' }]),
    ...ligas.map((l) => ({ id: l.id, titulo: SERIE[l.divisao] ?? '' })),
  ]
    .map((s) => ({
      ...s,
      jogos: rodada.jogadas.filter((j) => j.partida.competicaoId === s.id),
    }))
    .filter((s) => s.jogos.length > 0);

  const golDosOutros = secoes
    .flatMap((s) =>
      s.jogos
        .filter((j) => j !== minha)
        .flatMap((j) =>
          eventosAte(j.resultado, relogio.chave).flatMap((e) =>
            e.evento.tipo === 'gol'
              ? [
                  {
                    chave: e.chave,
                    minuto: minutoNaTela(e.relogio),
                    autor: e.evento.jogadorId,
                    j,
                    s,
                  },
                ]
              : [],
          ),
        ),
    )
    .reduce<{ chave: number; texto: string } | null>((u, g) => {
      if (u !== null && u.chave >= g.chave) return u;
      const [a, b] = placarAte(g.j.resultado, g.chave);
      const [m, v] = [save.clubes[g.j.partida.mandante], save.clubes[g.j.partida.visitante]];
      return {
        chave: g.chave,
        texto: `${g.minuto}' ${g.s.titulo}: ${m?.nome ?? ''} ${String(a)} x ${String(b)} ${v?.nome ?? ''}, ${nome(g.autor)}`,
      };
    }, null);

  const hora = fim
    ? 'Fim'
    : relogio.parada === 'intervalo'
      ? 'Intervalo'
      : relogio.t === 0
        ? "0'"
        : `${minutoNaTela(relogioDe(relogio.t - 1, minha.resultado.duracao))}'`;
  const renda = bilheteriaDoJogo(save, minha.partida.mandante, minha.partida.visitante);

  return (
    <main className="rodada">
      <header className="placar">
        <div className="tempo">
          <div>
            <strong>{hora}</strong>
            <small>
              {daLiga
                ? `${SERIE[liga.divisao] ?? ''}, rodada ${String(minha.partida.rodada + 1)}`
                : 'Copa'}
            </small>
          </div>
          {VELOCIDADES.map((v) => (
            <button
              key={v}
              type="button"
              className="botao"
              aria-pressed={relogio.velocidade === v}
              onClick={() => {
                relogio.setVelocidade(v);
              }}
            >
              {v}x
            </button>
          ))}
          <button
            type="button"
            className="botao"
            aria-label="Pular"
            disabled={fim}
            onClick={relogio.pular}
          >
            »
          </button>
        </div>
        <div className="meu">
          <Faixa clube={save.clubes[minha.partida.mandante]} dir />
          <span className="gols" aria-live="polite">
            {placar[0]} {placar[1]}
          </span>
          <Faixa clube={save.clubes[minha.partida.visitante]} />
          <p>{deQuem(0)}</p>
          <p>{deQuem(1)}</p>
        </div>
        <div className="ultimo">{golDosOutros?.texto ?? ''}</div>
      </header>

      <div className="divisoes">
        {secoes.map((s) => (
          <section
            key={s.id}
            className={s.id === minha.partida.competicaoId ? 'minhaDivisao' : undefined}
          >
            <h2>{s.titulo}</h2>
            <ul>
              {s.jogos.map((j) => {
                const [a, b] = placarAte(j.resultado, relogio.chave);
                const gols = eventosAte(j.resultado, relogio.chave).filter(
                  (e) => e.evento.tipo === 'gol',
                );
                const ultimo = gols[gols.length - 1];
                const autor = ultimo?.evento.tipo === 'gol' ? nome(ultimo.evento.jogadorId) : '';
                const pisca = !fim && ultimo !== undefined && ultimo.chave > recentes;
                return (
                  <li
                    key={j.partida.mandante}
                    className={`linha ${pisca ? 'gol' : ''} ${j === minha ? 'eu' : ''}`}
                  >
                    <Faixa clube={save.clubes[j.partida.mandante]} dir />
                    <span className="num">{a}</span>
                    <span className="num">{b}</span>
                    <Faixa clube={save.clubes[j.partida.visitante]} />
                    <span className="autor">
                      {ultimo === undefined ? '' : `${autor} ${minutoNaTela(ultimo.relogio)}'`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <footer>
        {fim ? (
          <>
            <p>
              Público {pessoas(renda.publico)} · Renda {dinheiro(renda.renda)}
              {minha.resultado.penaltis !== null &&
                ` · Pênaltis ${minha.resultado.penaltis.join(' x ')}`}
            </p>
            <button
              type="button"
              className="botao jogar"
              onClick={() => {
                aoConcluir(rodada.jogadas);
              }}
            >
              Voltar à mesa
            </button>
          </>
        ) : daLiga ? (
          <button
            type="button"
            className="botao"
            onClick={() => {
              setTabela(true);
            }}
          >
            Classificação ao vivo
          </button>
        ) : null}
      </footer>

      {tabela && relogio.parada !== 'intervalo' && (
        <Janela
          titulo={`Se acabasse agora (${hora})`}
          aoFechar={() => {
            setTabela(false);
          }}
        >
          <Classificacao
            save={save}
            liga={liga}
            linhas={tabelaDaLiga(
              save,
              liga,
              parciaisDaRodada(rodada.jogadas, relogio.chave, liga.id),
            )}
            meuId={clube.id}
          />
        </Janela>
      )}
      {relogio.parada === 'intervalo' && vez !== undefined && (
        <Intervalo
          save={save}
          clube={clube}
          jogada={minha}
          vez={vez}
          t={relogio.t}
          placar={placar}
          aoVoltar={(m) => {
            if (m !== null) setRodada(comMudanca(rodada, vez.jogada, m));
            relogio.continuar();
          }}
        />
      )}
    </main>
  );
};

const Intervalo = ({
  save,
  clube,
  jogada,
  vez,
  t,
  placar,
  aoVoltar,
}: {
  save: SaveFutebol;
  clube: ClubeFutebol;
  jogada: PartidaJogada;
  vez: VezNaRodada;
  t: number;
  placar: readonly [number, number];
  aoVoltar: (m: Mudanca | null) => void;
}) => {
  const { partida } = jogada;
  const { escalacao } = partida.times[vez.lado];
  const foto = situacaoNoInstante(
    partida.times,
    { mando: partida.opcoes.mando, mataMata: partida.opcoes.mataMata },
    new Rng(partida.semente),
    [],
    t,
  )?.[vez.lado];
  const [emCampo, setEmCampo] = useState<Titular[]>(foto?.emCampo ?? []);
  const [banco, setBanco] = useState<string[]>(foto?.banco ?? []);
  const [postura, setPostura] = useState(foto?.postura ?? escalacao.postura);
  const [trocas, setTrocas] = useState(0);
  const [saindo, setSaindo] = useState<string | null>(null);
  const restantes = PARTIDA.maxSubstituicoes - (foto?.substituicoes ?? 0) - trocas;

  const entrar = (id: string): void => {
    if (saindo === null || restantes <= 0) return;
    setEmCampo(emCampo.map((c) => (c.jogadorId === saindo ? { ...c, jogadorId: id } : c)));
    setBanco(banco.filter((b) => b !== id));
    setTrocas(trocas + 1);
    setSaindo(null);
  };
  const mudou = trocas > 0 || postura !== (foto?.postura ?? escalacao.postura);
  const item = (id: string, lugar?: Titular['lugar']) => {
    const j = save.jogadores[id];
    return (
      <li key={id}>
        <button
          type="button"
          className={lugar === undefined ? 'jogador' : 'jogador titular'}
          aria-pressed={saindo === id}
          disabled={restantes <= 0 || (lugar === undefined && saindo === null)}
          onClick={() => {
            if (lugar === undefined) entrar(id);
            else setSaindo(saindo === id ? null : id);
          }}
        >
          <b>{lugar ?? j?.posicao}</b>
          <span>
            {j?.nome}
            {foto?.amarelados.includes(id) === true && ' (amarelo)'}
          </span>
          <span className="num forca">{j?.forca}</span>
        </button>
      </li>
    );
  };
  return (
    <Janela
      titulo={`Intervalo: ${save.clubes[partida.mandante]?.nome ?? ''} ${String(placar[0])} x ${String(placar[1])} ${save.clubes[partida.visitante]?.nome ?? ''}`}
      rodape={
        <button
          type="button"
          className="botao jogar"
          onClick={() => {
            aoVoltar(
              mudou
                ? { t, lado: vez.lado, escalacao: { ...escalacao, postura, titulares: emCampo } }
                : null,
            );
          }}
        >
          Segundo tempo
        </button>
      }
    >
      <div style={pintura(clube.cores)}>
        <div className="posturas">
          {POSTURAS.map((p) => (
            <button
              key={p}
              type="button"
              className="botao"
              aria-pressed={postura === p}
              onClick={() => {
                setPostura(p);
              }}
            >
              {POSTURA[p]}
            </button>
          ))}
        </div>
        <p>
          {restantes <= 0
            ? 'Você já usou todas as trocas.'
            : saindo === null
              ? `Toque em quem sai. Restam ${String(restantes)} trocas.`
              : `Sai ${save.jogadores[saindo]?.nome ?? ''}. Quem entra?`}
        </p>
        <div className="trocas">
          <div>
            <h3>Em campo</h3>
            <ul>{emCampo.map((c) => item(c.jogadorId, c.lugar))}</ul>
          </div>
          <div>
            <h3>Banco</h3>
            <ul>{banco.map((id) => item(id))}</ul>
          </div>
        </div>
      </div>
    </Janela>
  );
};

// ---------- Protótipo ----------

const guardado = lerDoAparelho();

const Prototipo = () => {
  const lido = use(guardado);
  const [save, setSave] = useState(lido);
  const [rodada, setRodada] = useState<Rodada | null>(null);
  const [aberta, setAberta] = useState<Aberta>(null);

  const mudar = (s: SaveFutebol | null): void => {
    setSave(s);
    void gravar(s);
  };
  const recomecar = (): void => {
    setAberta(null);
    setRodada(null);
    mudar(null);
  };

  if (save === null) return <Inicio aoComecar={mudar} />;
  const clube = clubeDoTecnico(save, ID_HUMANO);
  const liga = clube === undefined ? undefined : ligaDoClube(save, clube);
  if (clube === undefined || liga === undefined)
    return (
      <Janela
        titulo="Demitido"
        rodape={
          <button type="button" className="botao jogar" onClick={recomecar}>
            Escolher outro time
          </button>
        }
      >
        <p>
          A diretoria agradece os serviços prestados. Os convites de outros clubes ficam no jogo
          completo.
        </p>
      </Janela>
    );
  if (save.situacao === 'fimDeTemporada') {
    const tabela = tabelaDaLiga(save, liga);
    return (
      <Janela
        titulo={`Fim da temporada ${String(save.temporada)}: ${String(posicaoNaTabela(tabela, clube.id))}º lugar`}
        rodape={
          <button
            type="button"
            className="botao jogar"
            onClick={() => {
              const s = iniciarNovaTemporada(save);
              mudar({ ...s, convites: s.convites.filter((c) => c.tecnicoId !== ID_HUMANO) });
            }}
          >
            Próxima temporada
          </button>
        }
      >
        <Classificacao save={save} liga={liga} linhas={tabela} meuId={clube.id} />
      </Janela>
    );
  }
  if (rodada !== null)
    return (
      <AoVivo
        save={save}
        clube={clube}
        liga={liga}
        inicial={rodada}
        aoConcluir={(jogadas) => {
          const daLiga = rodada.minha.partida.competicaoId === liga.id;
          mudar(concluirRodada(save, jogadas));
          setRodada(null);
          setAberta(daLiga ? 'tabela' : null);
        }}
      />
    );
  return (
    <Mesa
      save={save}
      clube={clube}
      liga={liga}
      aberta={aberta}
      aoAbrir={setAberta}
      aoMudar={mudar}
      aoRecomecar={recomecar}
      aoJogar={() => {
        setRodada(prepararAoVivo(save));
      }}
    />
  );
};

const raiz = document.getElementById('raiz');
if (raiz !== null)
  createRoot(raiz).render(
    <Suspense fallback={<p className="espera">Abrindo a prancheta…</p>}>
      <Prototipo />
    </Suspense>,
  );
