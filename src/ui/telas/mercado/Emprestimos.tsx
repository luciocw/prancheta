import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  cedidosPor,
  janelaDeEmprestimo,
  ofertasDeEmprestimo,
  pegarEmprestado,
  recebidosPor,
  taxaDoEmprestimo,
} from '../../../engine/futebol/economia/emprestimos';
import { ECONOMIA } from '../../../engine/futebol/economia/parametros';
import { useJogo } from '../../../state/jogo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro } from '../../jogo/dinheiro';
import estilos from './Mercado.module.css';

/** Jovens que dá para trazer emprestados e os meus que estão jogando fora. */
export const Emprestimos = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const cedidos = cedidosPor(save, clube.id);
  const ofertas = ofertasDeEmprestimo(save, clube);
  return (
    <>
      <p className={comum.suave}>
        {t('emprestimo.explica', {
          n: recebidosPor(save, clube).length,
          limite: ECONOMIA.emprestimo.limite,
        })}
      </p>
      {mensagem !== null && <p role="status">{mensagem}</p>}
      {ofertas.length === 0 ? (
        <p>{t(janelaDeEmprestimo(save) ? 'emprestimo.nenhum' : 'motivo.janelaFechada')}</p>
      ) : (
        <ul className={estilos.lista}>
          {ofertas.map(({ jogador: j, clube: dono }) => (
            <li key={j.id} className={`${estilos.linha ?? ''} ${estilos.emprestimo ?? ''}`}>
              <span className={estilos.posicao}>{t(`posicao.${j.posicao}`)}</span>
              <span className={estilos.nome}>
                {j.nome}
                <small className={comum.suave}>
                  {dono.nome} · {t('mesa.porSemana', { valor: dinheiro(j.salario) })}
                </small>
              </span>
              <span className={comum.suave}>{t('elenco.idade', { n: j.idade })}</span>
              <span className={estilos.forca}>{j.forca}</span>
              <button
                type="button"
                className={comum.secundario}
                aria-label={t('emprestimo.trazerNome', { nome: j.nome })}
                onClick={() => {
                  const r = pegarEmprestado(save, clube.id, j.id);
                  if (!r.ok) {
                    setMensagem(t(`motivo.${r.motivo}`));
                    return;
                  }
                  definir(r.save);
                  setMensagem(t('emprestimo.chegou', { nome: j.nome }));
                }}
              >
                {t('emprestimo.trazer', { valor: dinheiro(taxaDoEmprestimo(j)) })}
              </button>
            </li>
          ))}
        </ul>
      )}
      <h2 className={comum.rotulo}>{t('emprestimo.cedidos')}</h2>
      {cedidos.length === 0 ? (
        <p className={comum.suave}>{t('emprestimo.comoCeder')}</p>
      ) : (
        <ul className={estilos.lista}>
          {cedidos.map(({ jogador: j, clube: onde }) => (
            <li key={j.id}>
              <Link to={`/jogo/jogador/${j.id}`} className={estilos.linha}>
                <span className={estilos.posicao}>{t(`posicao.${j.posicao}`)}</span>
                <span className={estilos.nome}>
                  {j.nome}
                  <small className={comum.suave}>{onde.nome}</small>
                </span>
                <span className={comum.suave}>{t('emprestimo.jogos', { count: j.jogos })}</span>
                <span className={estilos.forca}>{j.forca}</span>
                <span />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
