import { Suspense, use, useState, useTransition, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import {
  comEdicao,
  edicaoDe,
  errosDaEdicao,
  LIMITE_CIDADE,
  LIMITE_NOME,
  type EdicaoDeTime,
  type EsporteDasEdicoes,
  type PacoteDeEdicoes,
} from '../../../data/edicoes';
import { TIMES_FUTEBOL } from '../../../data/gerado/futebol-times';
import { TIMES_GRIDIRON } from '../../../data/gerado/gridiron-times';
import {
  CORES_UNIFORME,
  FORMATOS_ESCUDO,
  PADROES_ESCUDO,
  type CorUniforme,
} from '../../../data/paleta';
import { LIGAS_GRIDIRON, PAISES_FUTEBOL, type TimeBase } from '../../../data/tipos';
import { esquecerEdicoes, lerEdicoesSalvas } from '../../../state/leitura';
import { salvarEdicoes, validarPacote } from '../../../state/persistencia';
import { Escolha } from '../../componentes/Escolha';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { baixarJson, lerArquivoJson } from '../../jogo/arquivo';
import {
  codificarPacote,
  decodificarPacote,
  esporteDoCodigo,
  extrairCodigo,
  linkDoCodigo,
} from '../../jogo/compartilhar';
import { Capacete } from '../../gridiron/Capacete';
import { useNomeDaLiga } from '../../gridiron/nomes';
import estilos from './Editor.module.css';

const CORES = Object.keys(CORES_UNIFORME).filter((c): c is CorUniforme => c in CORES_UNIFORME);

/** Editor de times: nome, sigla, cidade, cores e escudo, com prévia ao vivo (doc 06). */
export const Editor = () => {
  const { t } = useTranslation();
  const [escolhido, setEscolhido] = useState<EsporteDasEdicoes>('futebol');
  const [busca, setBusca] = useSearchParams();
  const recebido = busca.get('times');
  // Um link recebido abre direto no esporte do código, e o editor fica nele depois.
  const doCodigo = recebido === null ? null : esporteDoCodigo(recebido);
  if (doCodigo !== null && doCodigo !== escolhido) setEscolhido(doCodigo);
  const esporte = doCodigo ?? escolhido;
  return (
    <main className={estilos.tela}>
      <Link to="/" className={comum.voltar}>
        ‹ {t('comum.voltar')}
      </Link>
      <h1 className={comum.titulo}>{t('editor.titulo')}</h1>
      <p className={comum.suave}>{t('editor.aviso')}</p>
      <Escolha
        legenda={t('novo.esporte')}
        valor={esporte}
        aoMudar={(novo) => {
          setEscolhido(novo);
          if (recebido !== null) setBusca({}, { replace: true });
        }}
        opcoes={[
          { valor: 'futebol', rotulo: t('novo.futebol') },
          { valor: 'gridiron', rotulo: t('novo.gridiron') },
        ]}
      />
      <Suspense key={esporte} fallback={<p aria-busy="true">{t('comum.carregando')}</p>}>
        <ComPacote esporte={esporte} />
      </Suspense>
    </main>
  );
};

const ComPacote = ({ esporte }: { esporte: EsporteDasEdicoes }) => (
  <Edicao esporte={esporte} inicial={use(lerEdicoesSalvas(esporte))} />
);

/** Time da lista do editor: `regiao` é o país (futebol) ou a liga (gridiron). */
type TimeDaLista = TimeBase & { regiao: string };

const TIMES_DA_LISTA: Readonly<Record<EsporteDasEdicoes, readonly TimeDaLista[]>> = {
  futebol: TIMES_FUTEBOL.map((x) => ({ ...x, regiao: x.pais })),
  gridiron: TIMES_GRIDIRON.map((x) => ({ ...x, regiao: x.liga })),
};

/** Escudo no futebol, capacete no gridiron. */
const Insignia = ({
  esporte,
  time,
  tamanho,
  rotulo,
}: {
  esporte: EsporteDasEdicoes;
  time: Pick<TimeBase, 'sigla' | 'cores' | 'escudo'>;
  tamanho: number;
  rotulo?: string;
}) =>
  esporte === 'gridiron' ? (
    <Capacete cores={time.cores} tamanho={tamanho} rotulo={rotulo} />
  ) : (
    <Escudo
      sigla={time.sigla}
      cores={time.cores}
      escudo={time.escudo}
      tamanho={tamanho}
      rotulo={rotulo}
    />
  );

type Aviso =
  | 'salvo'
  | 'exportado'
  | 'importado'
  | 'importInvalido'
  | 'copiado'
  | 'codigoInvalido'
  | 'outroEsporte'
  | null;

/** Leitura de um código recebido, guardada para o Suspense não repetir a decodificação. */
const lidos = new Map<string, Promise<PacoteDeEdicoes | null>>();
const lerCodigo = (codigo: string): Promise<PacoteDeEdicoes | null> => {
  const ja = lidos.get(codigo);
  if (ja !== undefined) return ja;
  const promessa = decodificarPacote(codigo).then((dados) => {
    const lido = validarPacote(dados);
    return lido.ok ? lido.pacote : null;
  });
  lidos.set(codigo, promessa);
  return promessa;
};

const Edicao = ({ esporte, inicial }: { esporte: EsporteDasEdicoes; inicial: PacoteDeEdicoes }) => {
  const { t } = useTranslation();
  const nomeDaLiga = useNomeDaLiga();
  const [pacote, setPacote] = useState(inicial);
  const [regiao, setRegiao] = useState<string>(esporte === 'futebol' ? 'BR' : 'BR');
  const [divisao, setDivisao] = useState(esporte === 'futebol' ? 1 : 3);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [link, setLink] = useState<string | null>(null);
  const [colado, setColado] = useState('');
  const [busca, setBusca] = useSearchParams();
  const recebido = busca.get('times');
  const [, iniciar] = useTransition();

  const esquecerRecebido = (): void => {
    setBusca({}, { replace: true });
  };

  const compartilhar = (): void => {
    iniciar(async () => {
      const url = linkDoCodigo(await codificarPacote(pacote));
      setLink(url);
      try {
        await navigator.clipboard.writeText(url);
        setAviso('copiado');
      } catch {
        // Sem acesso à área de transferência: o link fica no campo para copiar à mão.
      }
    });
  };

  const usarColado = (): void => {
    const codigo = extrairCodigo(colado);
    if (codigo === null) {
      setAviso('codigoInvalido');
      return;
    }
    setColado('');
    setBusca({ times: codigo }, { replace: true });
  };

  const guardar = (novo: PacoteDeEdicoes, avisar: Aviso): void => {
    setPacote(novo);
    iniciar(async () => {
      await salvarEdicoes(novo);
      esquecerEdicoes();
      setAviso(avisar);
    });
  };

  const importar = (e: ChangeEvent<HTMLInputElement>): void => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (arquivo === undefined) return;
    iniciar(async () => {
      const lido = validarPacote(await lerArquivoJson(arquivo));
      if (!lido.ok) {
        setAviso('importInvalido');
        return;
      }
      if (lido.pacote.esporte !== esporte) {
        setAviso('outroEsporte');
        return;
      }
      guardar(lido.pacote, 'importado');
    });
  };

  const todos = TIMES_DA_LISTA[esporte];
  const daRegiao = todos.filter((x) => x.regiao === regiao);
  const divisoes = [...new Set(daRegiao.map((x) => x.divisao))].sort((a, b) => a - b);
  const times = daRegiao.filter((x) => x.divisao === divisao).sort((a, b) => a.ordem - b.ordem);
  const timeAberto = todos.find((x) => x.id === aberto);
  const regioes =
    esporte === 'futebol'
      ? PAISES_FUTEBOL.map((p) => ({ valor: p, rotulo: t(`pais.${p}`) }))
      : LIGAS_GRIDIRON.map((l) => ({ valor: l, rotulo: t(`gridiron.liga.${l}`) }));
  const nomeDaDivisao = (d: number): string => {
    const liga = LIGAS_GRIDIRON.find((l) => l === regiao);
    return esporte === 'gridiron' && liga !== undefined ? nomeDaLiga(liga, d) : String(d);
  };

  if (timeAberto !== undefined)
    return (
      <Ficha
        key={timeAberto.id}
        esporte={esporte}
        time={timeAberto}
        todos={todos}
        pacote={pacote}
        aoSalvar={(e) => {
          guardar({ ...pacote, times: { ...pacote.times, [timeAberto.id]: e } }, 'salvo');
          setAberto(null);
        }}
        aoRestaurar={() => {
          const resto = Object.fromEntries(
            Object.entries(pacote.times).filter(([id]) => id !== timeAberto.id),
          );
          guardar({ ...pacote, times: resto }, 'salvo');
          setAberto(null);
        }}
        aoVoltar={() => {
          setAberto(null);
        }}
      />
    );

  return (
    <>
      {recebido !== null && (
        <Suspense fallback={<p aria-busy="true">{t('comum.carregando')}</p>}>
          <Recebido
            promessa={lerCodigo(recebido)}
            aoUsar={(novo) => {
              guardar(novo, 'importado');
              esquecerRecebido();
            }}
            aoRecusar={esquecerRecebido}
          />
        </Suspense>
      )}
      <label className={estilos.campo}>
        <span className={comum.rotulo}>
          {t(esporte === 'futebol' ? 'editor.pais' : 'editor.liga')}
        </span>
        <select
          value={regiao}
          onChange={(e) => {
            const novo = e.target.value;
            setRegiao(novo);
            const primeira = Math.min(
              ...todos.filter((x) => x.regiao === novo).map((x) => x.divisao),
            );
            setDivisao(Number.isFinite(primeira) ? primeira : 1);
          }}
        >
          {regioes.map((r) => (
            <option key={r.valor} value={r.valor}>
              {r.rotulo}
            </option>
          ))}
        </select>
      </label>
      {divisoes.length > 1 && (
        <Escolha<string>
          legenda={t('editor.divisao')}
          opcoes={divisoes.map((d) => ({ valor: String(d), rotulo: nomeDaDivisao(d) }))}
          valor={String(divisao)}
          aoMudar={(d) => {
            setDivisao(Number(d));
          }}
        />
      )}
      <ul className={estilos.lista}>
        {times.map((x) => {
          const v = comEdicao(x, pacote);
          return (
            <li key={x.id}>
              <button
                type="button"
                className={estilos.time}
                onClick={() => {
                  setAberto(x.id);
                  setAviso(null);
                }}
              >
                <Insignia esporte={esporte} time={v} tamanho={36} />
                <span>
                  <strong>{v.nome}</strong>
                  <small className={comum.suave}>
                    {v.cidade}
                    {x.id in pacote.times ? ` · ${t('editor.editado')}` : ''}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <section className={`${comum.cartao} ${estilos.pacote}`}>
        <h2 className={comum.rotulo}>{t('editor.pacote')}</h2>
        <p className={comum.suave}>
          {t('editor.timesEditados', { count: Object.keys(pacote.times).length })}
        </p>
        <div className={estilos.acoes}>
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              baixarJson(
                pacote,
                esporte === 'futebol' ? 'prancheta-times.json' : 'prancheta-times-gridiron.json',
              );
              setAviso('exportado');
            }}
          >
            {t('editor.exportar')}
          </button>
          <label className={`${comum.secundario} ${estilos.arquivo}`}>
            {t('editor.importar')}
            <input type="file" accept="application/json,.json" onChange={importar} />
          </label>
        </div>
      </section>
      <section className={`${comum.cartao} ${estilos.pacote}`}>
        <h2 className={comum.rotulo}>{t('editor.compartilhar.titulo')}</h2>
        <p className={comum.suave}>{t('editor.compartilhar.explica')}</p>
        <div className={estilos.acoes}>
          <button
            type="button"
            className={comum.principal}
            disabled={Object.keys(pacote.times).length === 0}
            onClick={compartilhar}
          >
            {t('editor.compartilhar.gerar')}
          </button>
        </div>
        {link !== null && (
          <label className={estilos.campo}>
            <span className={comum.rotulo}>{t('editor.compartilhar.link')}</span>
            <input
              readOnly
              value={link}
              onFocus={(e) => {
                e.target.select();
              }}
            />
          </label>
        )}
        <label className={estilos.campo}>
          <span className={comum.rotulo}>{t('editor.compartilhar.colar')}</span>
          <input
            value={colado}
            placeholder={t('editor.compartilhar.colarDica')}
            onChange={(e) => {
              setColado(e.target.value);
            }}
          />
        </label>
        <div className={estilos.acoes}>
          <button
            type="button"
            className={comum.secundario}
            disabled={colado.trim().length === 0}
            onClick={usarColado}
          >
            {t('editor.compartilhar.abrir')}
          </button>
        </div>
        <p className={comum.suave}>{t('editor.compartilhar.aviso')}</p>
      </section>
      <p role="status" className={comum.suave}>
        {aviso === null ? '' : t(`editor.mensagem.${aviso}`)}
      </p>
    </>
  );
};

/** Times recebidos por link ou código: mostra uma prévia e pede confirmação antes de trocar. */
const Recebido = ({
  promessa,
  aoUsar,
  aoRecusar,
}: {
  promessa: Promise<PacoteDeEdicoes | null>;
  aoUsar: (p: PacoteDeEdicoes) => void;
  aoRecusar: () => void;
}) => {
  const { t } = useTranslation();
  const pacote = use(promessa);
  if (pacote === null)
    return (
      <section className={`${comum.cartao} ${estilos.pacote}`} role="alert">
        <p>{t('editor.mensagem.codigoInvalido')}</p>
        <div className={estilos.acoes}>
          <button type="button" className={comum.secundario} onClick={aoRecusar}>
            {t('editor.compartilhar.agoraNao')}
          </button>
        </div>
      </section>
    );
  const amostra = TIMES_DA_LISTA[pacote.esporte].filter((x) => x.id in pacote.times).slice(0, 6);
  return (
    <section className={`${comum.cartao} ${estilos.pacote}`} aria-labelledby="recebido">
      <h2 id="recebido" className={comum.rotulo}>
        {t('editor.compartilhar.recebido', { count: Object.keys(pacote.times).length })}
      </h2>
      <ul className={estilos.amostras}>
        {amostra.map((x) => {
          const v = comEdicao(x, pacote);
          return (
            <li key={x.id}>
              <Insignia esporte={pacote.esporte} time={v} tamanho={28} />
              <span>{v.nome}</span>
            </li>
          );
        })}
      </ul>
      <p className={comum.suave}>{t('editor.compartilhar.substitui')}</p>
      <div className={estilos.acoes}>
        <button
          type="button"
          className={comum.principal}
          onClick={() => {
            aoUsar(pacote);
          }}
        >
          {t('editor.compartilhar.usar')}
        </button>
        <button type="button" className={comum.secundario} onClick={aoRecusar}>
          {t('editor.compartilhar.agoraNao')}
        </button>
      </div>
    </section>
  );
};

const Ficha = ({
  esporte,
  time,
  todos,
  pacote,
  aoSalvar,
  aoRestaurar,
  aoVoltar,
}: {
  esporte: EsporteDasEdicoes;
  time: TimeBase;
  todos: readonly TimeBase[];
  pacote: PacoteDeEdicoes;
  aoSalvar: (e: EdicaoDeTime) => void;
  aoRestaurar: () => void;
  aoVoltar: () => void;
}) => {
  const { t } = useTranslation();
  const [e, setE] = useState<EdicaoDeTime>(() => edicaoDe(comEdicao(time, pacote)));
  const erros = errosDaEdicao(time.id, e, todos, pacote);
  const mudar = (parcial: Partial<EdicaoDeTime>): void => {
    setE({ ...e, ...parcial });
  };
  const cor = (i: 0 | 1, c: CorUniforme): void => {
    mudar({ cores: i === 0 ? [c, e.cores[1]] : [e.cores[0], c] });
  };

  return (
    <form
      className={estilos.ficha}
      onSubmit={(ev) => {
        ev.preventDefault();
        if (erros.length === 0) aoSalvar({ ...e, nome: e.nome.trim(), cidade: e.cidade.trim() });
      }}
    >
      <button type="button" className={comum.voltar} onClick={aoVoltar}>
        ‹ {t('editor.voltarALista')}
      </button>
      <div className={estilos.previa} aria-live="polite">
        <Insignia
          esporte={esporte}
          time={{
            sigla: e.sigla,
            cores: e.cores,
            escudo: { formato: e.formato, padrao: e.padrao },
          }}
          tamanho={112}
          rotulo={t(esporte === 'futebol' ? 'editor.escudoDe' : 'editor.capaceteDe', {
            nome: e.nome,
          })}
        />
        <p className={estilos.nomePrevia}>{e.nome}</p>
      </div>
      <label className={estilos.campo}>
        <span className={comum.rotulo}>{t('editor.nome')}</span>
        <input
          value={e.nome}
          maxLength={LIMITE_NOME}
          onChange={(ev) => {
            mudar({ nome: ev.target.value });
          }}
        />
      </label>
      <div className={estilos.dupla}>
        <label className={estilos.campo}>
          <span className={comum.rotulo}>{t('editor.sigla')}</span>
          <input
            value={e.sigla}
            maxLength={4}
            onChange={(ev) => {
              mudar({ sigla: ev.target.value.toUpperCase() });
            }}
          />
        </label>
        <label className={estilos.campo}>
          <span className={comum.rotulo}>{t('editor.cidade')}</span>
          <input
            value={e.cidade}
            maxLength={LIMITE_CIDADE}
            onChange={(ev) => {
              mudar({ cidade: ev.target.value });
            }}
          />
        </label>
      </div>
      {([0, 1] as const).map((i) => (
        <fieldset key={i} className={estilos.cores}>
          <legend className={comum.rotulo}>{t(i === 0 ? 'editor.cor1' : 'editor.cor2')}</legend>
          {CORES.map((c) => (
            <button
              key={c}
              type="button"
              className={estilos.amostra}
              style={{ background: CORES_UNIFORME[c] }}
              aria-pressed={e.cores[i] === c}
              aria-label={t(`cor.${c}`)}
              onClick={() => {
                cor(i, c);
              }}
            />
          ))}
        </fieldset>
      ))}
      {esporte === 'futebol' && (
        <>
          <Escolha
            legenda={t('editor.formato')}
            opcoes={FORMATOS_ESCUDO.map((f) => ({ valor: f, rotulo: t(`escudo.formato.${f}`) }))}
            valor={e.formato}
            aoMudar={(formato) => {
              mudar({ formato });
            }}
          />
          <Escolha
            legenda={t('editor.padrao')}
            opcoes={PADROES_ESCUDO.map((p) => ({ valor: p, rotulo: t(`escudo.padrao.${p}`) }))}
            valor={e.padrao}
            aoMudar={(padrao) => {
              mudar({ padrao });
            }}
          />
        </>
      )}
      {erros.length > 0 && (
        <ul className={comum.aviso} role="alert">
          {erros.map((er) => (
            <li key={er}>{t(`editor.erro.${er}`)}</li>
          ))}
        </ul>
      )}
      <div className={estilos.acoes}>
        <button type="submit" className={comum.principal} disabled={erros.length > 0}>
          {t('editor.salvar')}
        </button>
        {time.id in pacote.times && (
          <button type="button" className={comum.secundario} onClick={aoRestaurar}>
            {t('editor.restaurar')}
          </button>
        )}
      </div>
    </form>
  );
};
