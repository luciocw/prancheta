import { useState, type CSSProperties } from 'react';
import { piramideDoClube } from '../../../engine/futebol/mundo/piramide';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { humanosEmOrdem, ordemDaData } from '../../../engine/futebol/carreira/carreira';
import { useJogo } from '../../../state/jogo';
import { hashTexto } from '../../../data/escudo';
import { forcaDoClube, objetivoDoClube } from '../../../engine/futebol/jogo/consultas';
import { frase } from '../../../i18n/frases';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { NomeDaDivisao } from '../../jogo/NomeDaDivisao';
import { LinhasDeCampo } from '../../componentes/LinhasDeCampo';
import estilos from './Sorteio.module.css';

const ALTURA = 96;
const VOLTAS = 3;

/** Sorteio do time de cada técnico humano, um depois do outro. */
export const Sorteio = () => {
  const { tecnico } = useMeuJogo();
  return <SorteioDoTecnico key={tecnico.id} />;
};

/** Sorteio do time: os escudos passam como bobina e param no seu clube (doc 06). */
const SorteioDoTecnico = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const definir = useJogo((s) => s.definir);
  const { save, clube, tecnico, liga } = useMeuJogo();
  const fila = humanosEmOrdem(save);
  const proximo = fila[fila.findIndex((h) => h.id === tecnico.id) + 1];
  const sorteio = tecnico.controle.tipo === 'humano' && tecnico.controle.inicio === 'sorteio';
  const [revelado, setRevelado] = useState(!sorteio);

  // A bobina: os clubes da divisão em ordem embaralhada pela semente, algumas voltas, e o seu no fim.
  const outros = liga.clubes
    .filter((id) => id !== clube.id)
    .sort((a, b) => hashTexto(`${clube.id}:${a}`) - hashTexto(`${clube.id}:${b}`));
  const bobina = [...Array.from({ length: VOLTAS }, () => outros).flat(), clube.id];
  const objetivo = objetivoDoClube(save, clube);
  const estiloDaBobina: CSSProperties & Record<'--fim', string> = {
    '--fim': `-${(bobina.length - 1) * ALTURA}px`,
  };

  return (
    <main className={estilos.tela}>
      <LinhasDeCampo />
      <div className={estilos.conteudo}>
        {fila.length > 1 && <p className={estilos.chamada}>{tecnico.nome}</p>}
        <p className={estilos.chamada}>
          {sorteio ? t('sorteio.chamada') : t('sorteio.chamadaLivre')}
        </p>
        <div className={estilos.janela} style={{ height: ALTURA }} aria-hidden="true">
          {sorteio ? (
            <div
              className={estilos.bobina}
              style={estiloDaBobina}
              onAnimationEnd={() => {
                setRevelado(true);
              }}
            >
              {bobina.map((id, i) => {
                const c = save.clubes[id];
                return c === undefined ? null : (
                  <div key={i} className={estilos.casa} style={{ height: ALTURA }}>
                    <Escudo sigla={c.sigla} cores={c.cores} escudo={c.escudo} tamanho={72} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={estilos.casa} style={{ height: ALTURA }}>
              <Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} tamanho={72} />
            </div>
          )}
        </div>
        <section className={revelado ? estilos.ficha : estilos.escondida} aria-live="polite">
          {revelado && (
            <>
              <h1 className={estilos.nome}>{clube.nome}</h1>
              <p>
                {clube.cidade} ·{' '}
                <NomeDaDivisao
                  piramide={piramideDoClube(save.modo, clube)}
                  divisao={clube.divisao}
                />
              </p>
              <p className={comum.numero}>
                {t('sorteio.forca', { forca: Math.round(forcaDoClube(save, clube)) })}
              </p>
              <blockquote className={estilos.objetivo}>
                <span className={estilos.rotulo}>{t('sorteio.diretoria')}</span>
                {frase(`diretoria.objetivo_${objetivo}`, clube.id)}
              </blockquote>
              <button
                type="button"
                className={comum.principal}
                onClick={() => {
                  if (proximo !== undefined) {
                    definir({ ...save, vez: proximo.id });
                    return;
                  }
                  definir({ ...save, vez: ordemDaData(save)[0] ?? save.vez });
                  void navegar('/jogo');
                }}
              >
                {t('sorteio.assumir')}
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
};
