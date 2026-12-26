import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import {
  dispensar,
  multaDeDispensa,
  porAVenda,
  renovarContrato,
  salarioParaRenovar,
  valorNoExterior,
  venderParaExterior,
  type Acao,
} from '../../../engine/futebol/economia/acoes';
import { valorDoJogador } from '../../../engine/futebol/economia/mercado';
import { useJogo } from '../../../state/jogo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import estilos from './Ficha.module.css';
import { dinheiro, lerValor } from '../../jogo/dinheiro';

type Confirmar = 'fora' | 'dispensa' | null;

/** Ficha do jogador (doc 06, Elenco): dados, contrato, temporada e ações de gestão. */
export const Ficha = () => {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const j = save.jogadores[id];
  const [preco, setPreco] = useState(() =>
    String(j?.aVenda ?? (j === undefined ? 0 : valorDoJogador(j))),
  );
  const [confirmar, setConfirmar] = useState<Confirmar>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const voltar = (
    <button
      type="button"
      className={comum.voltar}
      onClick={() => {
        void navegar(-1);
      }}
    >
      {t('ficha.voltar')}
    </button>
  );
  if (j === undefined) return voltar;
  const passadas = [...(save.carreiras[j.id] ?? [])].reverse();
  const meu = clube.elenco.includes(j.id);

  const aplicar = (r: Acao, ok: string, sair = false): void => {
    if (!r.ok) {
      setMensagem(t(`motivo.${r.motivo}`));
      return;
    }
    definir(r.save);
    setMensagem(ok);
    setConfirmar(null);
    if (sair) void navegar('/jogo');
  };

  return (
    <div className={comum.pilha}>
      {voltar}
      <section className={comum.cartao}>
        <h2 className={comum.titulo}>{j.nome}</h2>
        <p className={comum.numero}>
          {t('ficha.dados', { posicao: t(`posicao.${j.posicao}`), idade: j.idade, forca: j.forca })}
        </p>
        <p>{t('ficha.contrato', { n: j.contratoAte })}</p>
        <p className={comum.numero}>{t('ficha.salario', { valor: dinheiro(j.salario) })}</p>
        <p className={comum.numero}>{t('ficha.valor', { valor: dinheiro(valorDoJogador(j)) })}</p>
        <h3 className={comum.rotulo}>{t('ficha.temporadas')}</h3>
        <ul className={estilos.carreira}>
          <li>{t('ficha.temporada', { jogos: j.jogos, gols: j.gols })}</li>
          {passadas.map((c) => (
            <li key={c.temporada}>
              {t('ficha.temporadaPassada', {
                n: c.temporada,
                clube: save.clubes[c.clubeId]?.nome ?? '',
                forca: c.forca,
                jogos: c.jogos,
                gols: c.gols,
              })}
              {c.titulo && ` · ${t('ficha.campeao')}`}
            </li>
          ))}
        </ul>
        {passadas.length > 0 && (
          <p className={comum.numero}>
            {t('ficha.total', {
              jogos: passadas.reduce((s, c) => s + c.jogos, j.jogos),
              gols: passadas.reduce((s, c) => s + c.gols, j.gols),
            })}
          </p>
        )}
      </section>

      {!meu ? (
        <p className={comum.suave}>{t('ficha.naoEhSeu')}</p>
      ) : (
        <section className={`${comum.cartao} ${comum.pilha}`}>
          <h3 className={comum.rotulo}>{t('ficha.acoes')}</h3>
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              aplicar(renovarContrato(save, j.id, 3), t('ficha.renovado'));
            }}
          >
            {t('ficha.renovar', { n: 3, valor: dinheiro(salarioParaRenovar(j)) })}
          </button>

          {j.deLeilao ? (
            <p>{t('ficha.deLeilao')}</p>
          ) : (
            <div className={comum.acoes}>
              <label className={comum.campo}>
                <span className={comum.rotulo}>{t('ficha.precoDeVenda')}</span>
                <input
                  inputMode="numeric"
                  value={preco}
                  onChange={(e) => {
                    setPreco(e.target.value);
                  }}
                />
              </label>
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  const v = lerValor(preco);
                  if (v === null || v <= 0) {
                    setMensagem(t('motivo.foraDoLimite'));
                    return;
                  }
                  aplicar(porAVenda(save, j.id, v), t('ficha.aVenda', { valor: dinheiro(v) }));
                }}
              >
                {t('ficha.porAVenda')}
              </button>
              {j.aVenda !== null && (
                <button
                  type="button"
                  className={comum.secundario}
                  onClick={() => {
                    aplicar(porAVenda(save, j.id, null), t('clube.feito'));
                  }}
                >
                  {t('ficha.tirarDaVenda')}
                </button>
              )}
            </div>
          )}

          {confirmar === null ? (
            <div className={comum.acoes}>
              {!j.deLeilao && (
                <button
                  type="button"
                  className={comum.secundario}
                  onClick={() => {
                    setConfirmar('fora');
                  }}
                >
                  {t('ficha.venderFora', { valor: dinheiro(valorNoExterior(j)) })}
                </button>
              )}
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  setConfirmar('dispensa');
                }}
              >
                {t('ficha.dispensar', { valor: dinheiro(multaDeDispensa(j)) })}
              </button>
            </div>
          ) : (
            <div className={comum.acoes} role="group">
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  aplicar(
                    confirmar === 'fora' ? venderParaExterior(save, j.id) : dispensar(save, j.id),
                    t('clube.feito'),
                    true,
                  );
                }}
              >
                {t('ficha.confirmar')}
              </button>
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  setConfirmar(null);
                }}
              >
                {t('ficha.cancelar')}
              </button>
            </div>
          )}
          {mensagem !== null && <p role="status">{mensagem}</p>}
        </section>
      )}
    </div>
  );
};
