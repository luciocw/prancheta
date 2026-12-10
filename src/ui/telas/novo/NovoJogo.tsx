import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { TIMES_FUTEBOL } from '../../../data/gerado/futebol-times';
import { novoJogo } from '../../../engine/futebol/jogo/novo';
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

/** Novo jogo: esporte, modo, país, técnico, início e duração (doc 06, seção 1). */
export const NovoJogo = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const definir = useJogo((s) => s.definir);
  const [nome, setNome] = useState('');
  const [inicio, setInicio] = useState<'sorteio' | 'livre'>('sorteio');
  const [duracao, setDuracao] = useState<'completa' | 'curta'>('completa');
  const [clubeId, setClubeId] = useState<string | null>(null);
  const [divisaoVista, setDivisaoVista] = useState<number>(4);

  const nomeLimpo = nome.trim();
  const podeComecar = nomeLimpo.length > 0 && (inicio === 'sorteio' || clubeId !== null);

  const comecar = (e: SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!podeComecar) return;
    const save = novoJogo({
      semente: novaSemente(),
      nomeTecnico: nomeLimpo,
      pais: PAIS,
      inicio:
        inicio === 'livre' && clubeId !== null ? { tipo: 'livre', clubeId } : { tipo: 'sorteio' },
      duracao,
    });
    definir(save);
    void navegar('/sorteio');
  };

  const clubes = TIMES_FUTEBOL.filter((c) => c.pais === PAIS && c.divisao === divisaoVista);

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
        <label className={estilos.grupo}>
          <span className={comum.rotulo}>{t('novo.nomeDoTecnico')}</span>
          <input
            className={estilos.campo}
            value={nome}
            maxLength={24}
            autoComplete="off"
            required
            onChange={(e) => {
              setNome(e.target.value);
            }}
          />
        </label>
        <Escolha
          legenda={t('novo.inicio')}
          valor={inicio}
          aoMudar={setInicio}
          opcoes={[
            { valor: 'sorteio', rotulo: t('novo.sorteio') },
            { valor: 'livre', rotulo: t('novo.livre') },
          ]}
        />
        <p className={comum.suave}>
          {inicio === 'sorteio' ? t('novo.explicaSorteio') : t('novo.explicaLivre')}
        </p>
        {inicio === 'livre' && (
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
                    aria-pressed={clubeId === c.id}
                    onClick={() => {
                      setClubeId(c.id);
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
