import { Suspense, use, useState, useTransition, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  comEdicao,
  edicaoDe,
  errosDaEdicao,
  LIMITE_CIDADE,
  LIMITE_NOME,
  type EdicaoDeTime,
  type PacoteDeEdicoes,
} from '../../../data/edicoes';
import { TIMES_FUTEBOL } from '../../../data/gerado/futebol-times';
import {
  CORES_UNIFORME,
  FORMATOS_ESCUDO,
  PADROES_ESCUDO,
  type CorUniforme,
} from '../../../data/paleta';
import { PAISES_FUTEBOL, type PaisFutebol, type TimeFutebolDados } from '../../../data/tipos';
import { esquecerEdicoes, lerEdicoesSalvas } from '../../../state/leitura';
import { salvarEdicoes, validarPacote } from '../../../state/persistencia';
import { Escolha } from '../../componentes/Escolha';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { baixarJson, lerArquivoJson } from '../../jogo/arquivo';
import estilos from './Editor.module.css';

const CORES = Object.keys(CORES_UNIFORME).filter((c): c is CorUniforme => c in CORES_UNIFORME);

/** Editor de times: nome, sigla, cidade, cores e escudo, com prévia ao vivo (doc 06). */
export const Editor = () => {
  const { t } = useTranslation();
  return (
    <main className={estilos.tela}>
      <Link to="/" className={comum.voltar}>
        ‹ {t('comum.voltar')}
      </Link>
      <h1 className={comum.titulo}>{t('editor.titulo')}</h1>
      <p className={comum.suave}>{t('editor.aviso')}</p>
      <Suspense fallback={<p aria-busy="true">{t('comum.carregando')}</p>}>
        <ComPacote />
      </Suspense>
    </main>
  );
};

const ComPacote = () => <Edicao inicial={use(lerEdicoesSalvas())} />;

type Aviso = 'salvo' | 'exportado' | 'importado' | 'importInvalido' | null;

const Edicao = ({ inicial }: { inicial: PacoteDeEdicoes }) => {
  const { t } = useTranslation();
  const [pacote, setPacote] = useState(inicial);
  const [pais, setPais] = useState<PaisFutebol>('BR');
  const [divisao, setDivisao] = useState(1);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [, iniciar] = useTransition();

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
      guardar(lido.pacote, 'importado');
    });
  };

  const doPais = TIMES_FUTEBOL.filter((x) => x.pais === pais);
  const divisoes = [...new Set(doPais.map((x) => x.divisao))].sort((a, b) => a - b);
  const times = doPais.filter((x) => x.divisao === divisao).sort((a, b) => a.ordem - b.ordem);
  const timeAberto = TIMES_FUTEBOL.find((x) => x.id === aberto);

  if (timeAberto !== undefined)
    return (
      <Ficha
        key={timeAberto.id}
        time={timeAberto}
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
      <label className={estilos.campo}>
        <span className={comum.rotulo}>{t('editor.pais')}</span>
        <select
          value={pais}
          onChange={(e) => {
            const novo = PAISES_FUTEBOL.find((p) => p === e.target.value);
            if (novo === undefined) return;
            setPais(novo);
            setDivisao(1);
          }}
        >
          {PAISES_FUTEBOL.map((p) => (
            <option key={p} value={p}>
              {t(`pais.${p}`)}
            </option>
          ))}
        </select>
      </label>
      {divisoes.length > 1 && (
        <Escolha<string>
          legenda={t('editor.divisao')}
          opcoes={divisoes.map((d) => ({ valor: String(d), rotulo: String(d) }))}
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
                <Escudo sigla={v.sigla} cores={v.cores} escudo={v.escudo} tamanho={36} />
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
          {t('editor.timesEditados', { n: Object.keys(pacote.times).length })}
        </p>
        <div className={estilos.acoes}>
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              baixarJson(pacote, 'prancheta-times.json');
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
      <p role="status" className={comum.suave}>
        {aviso === null ? '' : t(`editor.mensagem.${aviso}`)}
      </p>
    </>
  );
};

const Ficha = ({
  time,
  pacote,
  aoSalvar,
  aoRestaurar,
  aoVoltar,
}: {
  time: TimeFutebolDados;
  pacote: PacoteDeEdicoes;
  aoSalvar: (e: EdicaoDeTime) => void;
  aoRestaurar: () => void;
  aoVoltar: () => void;
}) => {
  const { t } = useTranslation();
  const [e, setE] = useState<EdicaoDeTime>(() => edicaoDe(comEdicao(time, pacote)));
  const erros = errosDaEdicao(time.id, e, TIMES_FUTEBOL, pacote);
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
        <Escudo
          sigla={e.sigla}
          cores={e.cores}
          escudo={{ formato: e.formato, padrao: e.padrao }}
          tamanho={112}
          rotulo={t('editor.escudoDe', { nome: e.nome })}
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
