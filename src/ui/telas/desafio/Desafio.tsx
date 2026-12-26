import { Suspense, use, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import type { CorUniforme } from '../../../data/paleta';
import {
  notaDoDesafio as notaDoFutebol,
  novoDesafio as novoDoFutebol,
} from '../../../engine/futebol/jogo/desafio';
import { ID_HUMANO } from '../../../engine/futebol/jogo/novo';
import {
  notaDoDesafio as notaDoGridiron,
  novoDesafio as novoDoGridiron,
} from '../../../engine/gridiron/jogo/desafio';
import { meuTime } from '../../../engine/gridiron/jogo/semana';
import { useDesafio, type EsporteDoDesafio } from '../../../state/desafio';
import { useGridiron } from '../../../state/gridiron';
import { useJogo } from '../../../state/jogo';
import { lerDesafiosSalvos } from '../../../state/leitura';
import { semanaDoDesafio } from '../../../state/semana';
import { BotaoDeImagem } from '../../componentes/BotaoDeImagem';
import comum from '../../componentes/comum.module.css';
import { Escudo } from '../../componentes/Escudo';
import { Capacete } from '../../gridiron/Capacete';
import estilos from './Desafio.module.css';

type Time = { nome: string; cores: readonly [CorUniforme, CorUniforme]; escudo: ReactNode };

type PropsDoCartao = {
  esporte: EsporteDoDesafio;
  semana: string;
  /** O time do desafio já começado nesta semana. */
  time: Time | null;
  nota: number | null;
  podeComecar: boolean;
  aoComecar: () => void;
  aoContinuar: () => void;
};

const CartaoDoDesafio = ({
  esporte,
  semana,
  time,
  nota,
  podeComecar,
  aoComecar,
  aoContinuar,
}: PropsDoCartao) => {
  const { t } = useTranslation();
  const notas = useDesafio((s) => s.notas);
  const guardada = notas.find((n) => n.semana === semana && n.esporte === esporte)?.nota ?? null;
  const melhor = nota === null ? guardada : Math.max(nota, guardada ?? 0);
  const emCurso = time !== null && nota === null;
  return (
    <section className={`${comum.cartao} ${comum.pilha}`} aria-label={t(`desafio.${esporte}`)}>
      <h2 className={comum.rotulo}>{t(`desafio.${esporte}`)}</h2>
      <p>{time === null ? t(`desafio.sobre.${esporte}`) : <strong>{time.nome}</strong>}</p>
      <p className={comum.suave}>{t(`desafio.conta.${esporte}`)}</p>
      {melhor !== null && <p className={estilos.nota}>{t('desafio.nota', { count: melhor })}</p>}
      {emCurso && (
        <button type="button" className={comum.principal} onClick={aoContinuar}>
          {t('desafio.continuar')}
        </button>
      )}
      <button
        type="button"
        className={emCurso ? comum.secundario : comum.principal}
        disabled={!podeComecar}
        onClick={aoComecar}
      >
        {t(time === null ? 'desafio.comecar' : 'desafio.deNovo')}
      </button>
      {melhor !== null && time !== null && (
        <BotaoDeImagem
          escudo={time.escudo}
          cartao={{
            titulo: t('desafio.titulo'),
            nome: time.nome,
            cores: time.cores,
            linhas: [t(`desafio.${esporte}`), t('desafio.convite')],
            numeros: [
              { rotulo: t('desafio.rotuloNota'), valor: String(melhor) },
              { rotulo: t('desafio.rotuloSemana'), valor: semana },
            ],
          }}
        />
      )}
    </section>
  );
};

const Desafios = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const { nome: guardado, chamar, notas } = useDesafio();
  const [nome, setNome] = useState(guardado);
  const [semana] = useState(() => semanaDoDesafio(Date.now()));
  const lidos = use(lerDesafiosSalvos());
  const jogo = useJogo();
  const jogoGridiron = useGridiron();
  // O que está aberto na memória é mais novo do que o que foi lido do aparelho.
  const futebol = [jogo.save, lidos.futebol].find((s) => s?.desafio === semana) ?? null;
  const gridiron = [jogoGridiron.save, lidos.gridiron].find((s) => s?.desafio === semana) ?? null;
  const pronto = nome.trim() !== '';

  // O clube que começou: quem foi demitido no caminho continua vendo o time do desafio.
  const clube =
    futebol === null
      ? undefined
      : futebol.clubes[
          futebol.tecnicos[ID_HUMANO]?.clubeId ??
            [...futebol.carreira].reverse().find((e) => e.tecnicoId === ID_HUMANO)?.clubeId ??
            ''
        ];
  const time = gridiron === null ? undefined : meuTime(gridiron);

  return (
    <>
      <label className={comum.campo}>
        <span className={comum.rotulo}>{t('desafio.nome')}</span>
        <input
          type="text"
          maxLength={24}
          autoComplete="off"
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
          }}
        />
      </label>
      <CartaoDoDesafio
        esporte="futebol"
        semana={semana}
        podeComecar={pronto}
        nota={futebol === null ? null : notaDoFutebol(futebol)}
        time={
          clube === undefined
            ? null
            : {
                nome: clube.nome,
                cores: clube.cores,
                escudo: <Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} />,
              }
        }
        aoComecar={() => {
          chamar(nome.trim());
          jogo.definir(novoDoFutebol(semana, nome.trim()));
          void navegar('/sorteio');
        }}
        aoContinuar={() => {
          if (futebol === null) return;
          jogo.carregar(futebol);
          void navegar('/jogo');
        }}
      />
      <CartaoDoDesafio
        esporte="gridiron"
        semana={semana}
        podeComecar={pronto}
        nota={gridiron === null ? null : notaDoGridiron(gridiron)}
        time={
          time === undefined
            ? null
            : { nome: time.nome, cores: time.cores, escudo: <Capacete cores={time.cores} /> }
        }
        aoComecar={() => {
          chamar(nome.trim());
          jogoGridiron.definir(novoDoGridiron(semana, nome.trim()));
          void navegar('/gridiron');
        }}
        aoContinuar={() => {
          if (gridiron === null) return;
          jogoGridiron.carregar(gridiron);
          void navegar('/gridiron');
        }}
      />
      {notas.some((n) => n.semana !== semana) && (
        <section className={comum.cartao} aria-labelledby="desafio-antigos">
          <h2 id="desafio-antigos" className={comum.rotulo}>
            {t('desafio.anteriores')}
          </h2>
          <ul className={estilos.lista}>
            {notas
              .filter((n) => n.semana !== semana)
              .map((n) => (
                <li key={`${n.semana}-${n.esporte}`}>
                  <span>
                    {n.semana} · {n.clube}
                  </span>
                  <strong className={comum.numero}>{n.nota}</strong>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
};

/** Desafio da semana: o mesmo time e a mesma sorte para todos, uma temporada. */
export const Desafio = () => {
  const { t } = useTranslation();
  return (
    <main className={estilos.tela}>
      <header className={comum.pilha}>
        <Link to="/" className={comum.voltar}>
          {t('desafio.voltar')}
        </Link>
        <h1 className={comum.titulo}>{t('desafio.titulo')}</h1>
        <p>{t('desafio.explica')}</p>
      </header>
      <Suspense
        fallback={
          <p className={comum.suave} aria-busy="true">
            {t('desafio.abrindo')}
          </p>
        }
      >
        <Desafios />
      </Suspense>
    </main>
  );
};
