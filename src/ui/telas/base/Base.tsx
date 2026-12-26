import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import {
  escolhaDoAuxiliar,
  faixaDoGaroto,
  promoverDaBase,
} from '../../../engine/futebol/economia/base';
import { ECONOMIA } from '../../../engine/futebol/economia/parametros';
import { useJogo } from '../../../state/jogo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import estilos from './Base.module.css';

/** Peneira da base: o técnico fica com dois dos garotos, ou deixa com o auxiliar. */
export const Base = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const [marcados, setMarcados] = useState<readonly string[]>([]);
  const garotos = save.peneiras[clube.id];
  if (garotos === undefined) return <Navigate to="/jogo" replace />;
  const vagas = ECONOMIA.juvenis;

  const subir = (ids: readonly string[]): void => {
    definir(promoverDaBase(save, clube.id, ids));
    void navegar('/jogo');
  };
  const tocar = (id: string): void => {
    if (marcados.includes(id)) setMarcados(marcados.filter((x) => x !== id));
    else if (marcados.length < vagas) setMarcados([...marcados, id]);
  };

  return (
    <div className={comum.pilha}>
      <p>{t('base.explica', { total: garotos.length, vagas })}</p>
      <table className={estilos.garotos}>
        <thead>
          <tr>
            <th scope="col">{t('base.posicao')}</th>
            <th scope="col">{t('base.nome')}</th>
            <th scope="col">{t('base.idade')}</th>
            <th scope="col">{t('base.faixa')}</th>
          </tr>
        </thead>
        <tbody>
          {garotos.map((g) => {
            const marcado = marcados.includes(g.jogador.id);
            const [min, max] = faixaDoGaroto(g);
            return (
              <tr key={g.jogador.id} data-marcado={marcado}>
                <td>{t(`posicao.${g.jogador.posicao}`)}</td>
                <td>
                  <button
                    type="button"
                    aria-pressed={marcado}
                    disabled={!marcado && marcados.length >= vagas}
                    onClick={() => {
                      tocar(g.jogador.id);
                    }}
                  >
                    {g.jogador.nome}
                  </button>
                </td>
                <td>{g.jogador.idade}</td>
                <td>
                  {min}–{max}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button
        type="button"
        className={comum.principal}
        disabled={marcados.length < vagas}
        onClick={() => {
          subir(marcados);
        }}
      >
        {t('base.subir', { n: marcados.length, vagas })}
      </button>
      <button
        type="button"
        className={comum.secundario}
        onClick={() => {
          subir(escolhaDoAuxiliar(garotos));
        }}
      >
        {t('base.auxiliar')}
      </button>
    </div>
  );
};
