import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { TIMES_FUTEBOL } from '../../../data/gerado/futebol-times';
import { MAX_HUMANOS, novoJogo } from '../../../engine/futebol/jogo/novo';
import { useJogo } from '../../../state/jogo';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { NomeDaDivisao } from '../../jogo/NomeDaDivisao';
import estilos from './NovoJogo.module.css';

const PAIS = 'BR';
const DIVISOES = [1, 2, 3, 4] as const;

const novaSemente = (): number => {
  const v = new Uint32Array(1);
  crypto.getRandomValues(v);
  return v[0] ?? Date.now();
};

type Opcao<T extends string> = { valor: T; rotulo: string; emBreve?: boolean };

const Escolha = <T extends string>({
  legenda,
  opcoes,
  valor,
  aoMudar,
}: {
  legenda: string;
  opcoes: readonly Opcao<T>[];
  valor: T;
  aoMudar: (v: T) => void;
}) => {
  const { t } = useTranslation();
  return (
    <fieldset className={estilos.grupo}>
      <legend className={comum.rotulo}>{legenda}</legend>
      <div className={estilos.opcoes}>
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            className={comum.secundario}
            aria-pressed={valor === o.valor}
            disabled={o.emBreve === true}
            onClick={() => {
              aoMudar(o.valor);
            }}
          >
            {o.rotulo}
            {o.emBreve === true && (
              <small className={estilos.emBreve}>{t('abertura.emBreve')}</small>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
};

type Cadastro = { nome: string; inicio: 'sorteio' | 'livre'; clubeId: string | null };

const novoCadastro = (): Cadastro => ({ nome: '', inicio: 'sorteio', clubeId: null });

/** Um técnico humano no cadastro: nome, início por sorteio ou escolha livre do clube. */
const CadastroDeTecnico = ({
  indice,
  cadastro,
  ocupados,
  aoMudar,
  aoRemover,
}: {
  indice: number;
  cadastro: Cadastro;
  ocupados: ReadonlySet<string>;
  aoMudar: (c: Cadastro) => void;
  aoRemover: (() => void) | null;
}) => {
  const { t } = useTranslation();
  const [divisaoVista, setDivisaoVista] = useState<number>(4);
  const clubes = TIMES_FUTEBOL.filter((c) => c.pais === PAIS && c.divisao === divisaoVista);
  return (
    <fieldset className={estilos.grupo}>
      {indice > 0 && (
        <legend className={comum.rotulo}>{t('novo.tecnicoN', { n: indice + 1 })}</legend>
      )}
      <label className={estilos.grupo}>
        <span className={comum.rotulo}>
          {indice === 0 ? t('novo.nomeDoTecnico') : t('novo.nomeDoTecnicoN', { n: indice + 1 })}
        </span>
        <input
          className={estilos.campo}
          value={cadastro.nome}
          maxLength={24}
          autoComplete="off"
          required
          onChange={(e) => {
            aoMudar({ ...cadastro, nome: e.target.value });
          }}
        />
      </label>
      <Escolha
        legenda={t('novo.inicio')}
        valor={cadastro.inicio}
        aoMudar={(inicio) => {
          aoMudar({ ...cadastro, inicio });
        }}
        opcoes={[
          { valor: 'sorteio', rotulo: t('novo.sorteio') },
          { valor: 'livre', rotulo: t('novo.livre') },
        ]}
      />
      <p className={comum.suave}>
        {cadastro.inicio === 'sorteio' ? t('novo.explicaSorteio') : t('novo.explicaLivre')}
      </p>
      {cadastro.inicio === 'livre' && (
        <fieldset className={estilos.grupo}>
          <legend className={comum.rotulo}>{t('novo.escolhaOClube')}</legend>
          <div className={comum.abas} role="tablist">
            {DIVISOES.map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                className={comum.secundario}
                aria-selected={divisaoVista === d}
                onClick={() => {
                  setDivisaoVista(d);
                }}
              >
                <NomeDaDivisao pais={PAIS} divisao={d} />
              </button>
            ))}
          </div>
          <ul className={estilos.clubes}>
            {clubes.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={estilos.clube}
                  aria-pressed={cadastro.clubeId === c.id}
                  disabled={ocupados.has(c.id)}
                  onClick={() => {
                    aoMudar({ ...cadastro, clubeId: c.id });
                  }}
                >
                  <Escudo sigla={c.sigla} cores={c.cores} />
                  <span className={estilos.nomeClube}>{c.nome}</span>
                  <span className={comum.suave}>{c.cidade}</span>
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      {aoRemover !== null && (
        <button type="button" className={comum.secundario} onClick={aoRemover}>
          {t('novo.removerTecnico')}
        </button>
      )}
    </fieldset>
  );
};

/** Novo jogo: esporte, modo, país, técnicos (até 4), início e duração (doc 06, seção 1). */
export const NovoJogo = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const definir = useJogo((s) => s.definir);
  const [cadastros, setCadastros] = useState<Cadastro[]>([novoCadastro()]);
  const [duracao, setDuracao] = useState<'completa' | 'curta'>('completa');

  const podeComecar = cadastros.every(
    (c) => c.nome.trim().length > 0 && (c.inicio === 'sorteio' || c.clubeId !== null),
  );

  const comecar = (e: SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!podeComecar) return;
    const save = novoJogo({
      semente: novaSemente(),
      tecnicos: cadastros.map((c) => ({
        nome: c.nome.trim(),
        inicio:
          c.inicio === 'livre' && c.clubeId !== null
            ? { tipo: 'livre', clubeId: c.clubeId }
            : { tipo: 'sorteio' },
      })),
      pais: PAIS,
      duracao,
    });
    definir(save);
    void navegar('/sorteio');
  };

  return (
    <main className={estilos.tela}>
      <header className={estilos.topo}>
        <Link to="/" className={comum.voltar}>
          ‹ {t('comum.voltar')}
        </Link>
        <h1 className={comum.titulo}>{t('novo.titulo')}</h1>
      </header>
      <form onSubmit={comecar} className={estilos.formulario}>
        <Escolha
          legenda={t('novo.esporte')}
          valor="futebol"
          aoMudar={() => undefined}
          opcoes={[
            { valor: 'futebol', rotulo: t('novo.futebol') },
            { valor: 'gridiron', rotulo: t('novo.gridiron'), emBreve: true },
          ]}
        />
        <Escolha
          legenda={t('novo.modo')}
          valor="mundo"
          aoMudar={() => undefined}
          opcoes={[
            { valor: 'mundo', rotulo: t('novo.mundo') },
            { valor: 'classico', rotulo: t('novo.classico'), emBreve: true },
          ]}
        />
        <Escolha
          legenda={t('novo.pais')}
          valor={PAIS}
          aoMudar={() => undefined}
          opcoes={[
            { valor: PAIS, rotulo: t('pais.BR') },
            { valor: 'outros', rotulo: t('novo.outrosPaises'), emBreve: true },
          ]}
        />
        {cadastros.map((c, i) => (
          <CadastroDeTecnico
            key={i}
            indice={i}
            cadastro={c}
            ocupados={
              new Set(
                cadastros.flatMap((x, k) => (k !== i && x.clubeId !== null ? [x.clubeId] : [])),
              )
            }
            aoMudar={(novo) => {
              setCadastros(cadastros.map((x, k) => (k === i ? novo : x)));
            }}
            aoRemover={
              i === 0
                ? null
                : () => {
                    setCadastros(cadastros.filter((_, k) => k !== i));
                  }
            }
          />
        ))}
        {cadastros.length < MAX_HUMANOS && (
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              setCadastros([...cadastros, novoCadastro()]);
            }}
          >
            {t('novo.adicionarTecnico')}
          </button>
        )}
        {cadastros.length > 1 && <p className={comum.suave}>{t('novo.explicaVarios')}</p>}
        <Escolha
          legenda={t('novo.duracao')}
          valor={duracao}
          aoMudar={setDuracao}
          opcoes={[
            { valor: 'completa', rotulo: t('novo.completa') },
            { valor: 'curta', rotulo: t('novo.curta') },
          ]}
        />
        <p className={comum.suave}>
          {duracao === 'completa' ? t('novo.explicaCompleta') : t('novo.explicaCurta')}
        </p>
        <button type="submit" className={comum.principal} disabled={!podeComecar}>
          {t('novo.comecar')}
        </button>
        <p className={comum.suave}>{t('novo.avisoAutomatico')}</p>
      </form>
    </main>
  );
};
