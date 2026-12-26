import { Suspense, use, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { PacoteDeEdicoes } from '../../../data/edicoes';
import { useDicas } from '../../../state/dicas';
import { lerEdicoesSalvas } from '../../../state/leitura';
import { Link, useNavigate } from 'react-router';
import { PAISES_FUTEBOL, type PaisFutebol } from '../../../data/tipos';
import { clubesDoModo, MAX_HUMANOS, novoJogo } from '../../../engine/futebol/jogo/novo';
import type { ModoFutebol } from '../../../engine/futebol/jogo/tipos';
import { useJogo } from '../../../state/jogo';
import { Escudo } from '../../componentes/Escudo';
import { Escolha } from '../../componentes/Escolha';
import comum from '../../componentes/comum.module.css';
import { RespiroDoRodape, Rodape } from '../../componentes/Rodape';
import { NomeDaDivisao } from '../../jogo/NomeDaDivisao';
import estilos from './NovoJogo.module.css';
import { NovoGridiron } from '../../gridiron/NovoGridiron';

const novaSemente = (): number => {
  const v = new Uint32Array(1);
  crypto.getRandomValues(v);
  return v[0] ?? Date.now();
};

type Cadastro = { nome: string; inicio: 'sorteio' | 'livre'; clubeId: string | null };

const novoCadastro = (): Cadastro => ({ nome: '', inicio: 'sorteio', clubeId: null });

/** Um técnico humano no cadastro: nome, início por sorteio ou escolha livre do clube. */
const CadastroDeTecnico = ({
  indice,
  cadastro,
  modo,
  edicoes,
  ocupados,
  aoMudar,
  aoRemover,
}: {
  indice: number;
  cadastro: Cadastro;
  modo: ModoFutebol;
  edicoes: PacoteDeEdicoes;
  ocupados: ReadonlySet<string>;
  aoMudar: (c: Cadastro) => void;
  aoRemover: (() => void) | null;
}) => {
  const { t } = useTranslation();
  const piramide = modo.tipo === 'classico' ? 'CLASSICO' : modo.pais;
  const todos = clubesDoModo(modo, edicoes).filter(
    (c) => modo.tipo === 'classico' || c.dados.pais === modo.pais,
  );
  const divisoes = [...new Set(todos.map((c) => c.divisao))].sort((a, b) => a - b);
  const [divisaoEscolhida, setDivisaoVista] = useState<number | null>(null);
  const ultima = divisoes[divisoes.length - 1] ?? 1;
  const divisaoVista =
    divisaoEscolhida !== null && divisoes.includes(divisaoEscolhida) ? divisaoEscolhida : ultima;
  const clubes = todos
    .filter((c) => c.divisao === divisaoVista)
    .sort((a, b) => a.ordem - b.ordem)
    .map((c) => c.dados);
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
            {divisoes.map((d) => (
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
                <NomeDaDivisao piramide={piramide} divisao={d} />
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
                  <Escudo sigla={c.sigla} cores={c.cores} escudo={c.escudo} />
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
/** As edições do editor de times valem para novos jogos (doc 06). */
export const NovoJogo = () => (
  <Suspense fallback={<main aria-busy="true" />}>
    <ComEdicoes />
  </Suspense>
);

const ComEdicoes = () => <Formulario edicoes={use(lerEdicoesSalvas())} />;

const Formulario = ({ edicoes }: { edicoes: PacoteDeEdicoes }) => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const definir = useJogo((s) => s.definir);
  const [esporte, setEsporte] = useState<'futebol' | 'gridiron'>('futebol');
  const [cadastros, setCadastros] = useState<Cadastro[]>([novoCadastro()]);
  const [duracao, setDuracao] = useState<'completa' | 'curta'>('completa');
  const [tipo, setTipo] = useState<ModoFutebol['tipo']>('mundo');
  const [pais, setPais] = useState<PaisFutebol>('BR');
  const [divisoes, setDivisoes] = useState<4 | 8>(4);
  const [continental, setContinental] = useState(false);
  const modo: ModoFutebol =
    tipo === 'classico'
      ? { tipo: 'classico', divisoes, continental: continental && duracao === 'completa' }
      : { tipo: 'mundo', pais };
  // Trocar de modo ou de país desfaz as escolhas livres de clube.
  const semClubes = (): void => {
    setCadastros(cadastros.map((c) => ({ ...c, clubeId: null })));
  };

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
      modo,
      duracao,
      edicoes,
    });
    useDicas.getState().zerar();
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
      <div className={estilos.formulario}>
        <Escolha
          legenda={t('novo.esporte')}
          valor={esporte}
          aoMudar={setEsporte}
          opcoes={[
            { valor: 'futebol', rotulo: t('novo.futebol') },
            { valor: 'gridiron', rotulo: t('novo.gridiron') },
          ]}
        />
      </div>
      {esporte === 'gridiron' ? (
        <Suspense fallback={<p aria-busy="true">{t('comum.carregando')}</p>}>
          <NovoGridiron />
        </Suspense>
      ) : (
        <form onSubmit={comecar} className={estilos.formulario}>
          <Escolha
            legenda={t('novo.modo')}
            valor={tipo}
            aoMudar={(v) => {
              setTipo(v);
              semClubes();
            }}
            opcoes={[
              { valor: 'mundo', rotulo: t('novo.mundo') },
              { valor: 'classico', rotulo: t('novo.classico') },
            ]}
          />
          <p className={comum.suave}>
            {tipo === 'mundo' ? t('novo.explicaMundo') : t('novo.explicaClassico')}
          </p>
          {tipo === 'mundo' ? (
            <Escolha
              legenda={t('novo.pais')}
              valor={pais}
              aoMudar={(v) => {
                setPais(v);
                semClubes();
              }}
              opcoes={PAISES_FUTEBOL.map((p) => ({ valor: p, rotulo: t(`pais.${p}`) }))}
            />
          ) : (
            <Escolha
              legenda={t('novo.divisoes')}
              valor={divisoes === 8 ? 'oito' : 'quatro'}
              aoMudar={(v) => {
                setDivisoes(v === 'oito' ? 8 : 4);
                semClubes();
              }}
              opcoes={[
                { valor: 'quatro', rotulo: t('novo.quatro') },
                { valor: 'oito', rotulo: t('novo.oito') },
              ]}
            />
          )}
          {tipo === 'classico' && duracao === 'completa' && (
            <>
              <Escolha
                legenda={t('novo.continentais')}
                valor={continental ? 'com' : 'sem'}
                aoMudar={(v) => {
                  setContinental(v === 'com');
                }}
                opcoes={[
                  { valor: 'sem', rotulo: t('novo.semContinentais') },
                  { valor: 'com', rotulo: t('novo.comContinentais') },
                ]}
              />
              {continental && <p className={comum.suave}>{t('novo.explicaContinentais')}</p>}
            </>
          )}
          {cadastros.map((c, i) => (
            <CadastroDeTecnico
              key={i}
              indice={i}
              cadastro={c}
              modo={modo}
              edicoes={edicoes}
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
          <p className={comum.suave}>{t('novo.avisoAutomatico')}</p>
          <RespiroDoRodape />
          <Rodape>
            <button type="submit" className={comum.principal} disabled={!podeComecar}>
              {t('novo.comecar')}
            </button>
          </Rodape>
        </form>
      )}
    </main>
  );
};
