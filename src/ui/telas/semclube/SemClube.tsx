import { useTranslation } from 'react-i18next';
import { piramideDoClube } from '../../../engine/futebol/mundo/piramide';
import { Link, Navigate, useNavigate } from 'react-router';
import {
  aceitarConvite,
  ordemDaData,
  proximoNaFila,
  recusarConvite,
} from '../../../engine/futebol/carreira/carreira';
import { forcaDoClube } from '../../../engine/futebol/jogo/consultas';
import { pularDatasSemHumanos } from '../../../engine/futebol/jogo/rodada';
import { useJogo } from '../../../state/jogo';
import { Escudo } from '../../componentes/Escudo';
import { calcular as noMotor } from '../../../worker/motor';
import { BotaoDeAvancar } from '../../componentes/BotaoDeAvancar';
import { useCalculoFutebol } from '../../jogo/useCalculo';
import comum from '../../componentes/comum.module.css';
import { RespiroDoRodape, Rodape } from '../../componentes/Rodape';
import { useSave } from '../../jogo/contexto';
import { NomeDaDivisao } from '../../jogo/NomeDaDivisao';
import estilos from './SemClube.module.css';

/** Técnico demitido: os convites que chegaram e a opção de esperar a próxima rodada. */
export const SemClube = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const save = useSave();
  const definir = useJogo((s) => s.definir);
  const { ocupado, calcular } = useCalculoFutebol();
  const tecnico = save.tecnicos[save.vez];
  if (tecnico === undefined) return <Navigate to="/" replace />;
  // No desafio, a demissão encerra a partida: não há convites.
  if (save.desafio !== null) return <Navigate to="/desafio" replace />;
  if (tecnico.clubeId !== null) return <Navigate to="/jogo" replace />;
  const convites = save.convites.filter((c) => c.tecnicoId === tecnico.id);
  const ultimo = [...save.carreira].reverse().find((e) => e.tecnicoId === tecnico.id);
  const antigo = ultimo === undefined ? undefined : save.clubes[ultimo.clubeId];

  const esperar = (): void => {
    if (proximoNaFila(save) !== null) {
      void navegar('/passe');
      return;
    }
    const comClube = ordemDaData(save).find((id) => save.tecnicos[id]?.clubeId !== null);
    if (comClube !== undefined) {
      definir({ ...save, vez: comClube });
      void navegar('/rodada');
      return;
    }
    // Ninguém com time: a rodada corre sem humanos, e chegam convites novos.
    calcular(() =>
      noMotor(
        (m) => m.dataInteira(save),
        (aqui) => aqui.dataInteira(save),
      ),
    );
  };

  return (
    <main className={estilos.tela}>
      <header className={comum.pilha}>
        <p className={comum.rotulo}>{t('semClube.titulo')}</p>
        <h1 className={comum.titulo}>{tecnico.nome}</h1>
        <p className={comum.numero}>{t('clube.reputacao', { n: Math.round(tecnico.reputacao) })}</p>
        {ultimo !== undefined && ultimo.tipo !== 'contratado' && antigo !== undefined && (
          <p className={comum.aviso}>{t(`semClube.${ultimo.tipo}`, { clube: antigo.nome })}</p>
        )}
      </header>

      <section className={comum.pilha} aria-labelledby="convites">
        <h2 id="convites" className={comum.rotulo}>
          {t('semClube.convites')}
        </h2>
        {convites.length === 0 ? (
          <p className={comum.suave}>{t('semClube.nenhum')}</p>
        ) : (
          <ul className={estilos.lista}>
            {convites.map((c) => {
              const clube = save.clubes[c.clubeId];
              if (clube === undefined) return null;
              return (
                <li key={c.clubeId} className={`${comum.cartao} ${estilos.convite}`}>
                  <Escudo
                    sigla={clube.sigla}
                    cores={clube.cores}
                    escudo={clube.escudo}
                    tamanho={40}
                  />
                  <div className={estilos.dados}>
                    <strong>{clube.nome}</strong>
                    <span className={comum.suave}>
                      <NomeDaDivisao
                        piramide={piramideDoClube(save.modo, clube)}
                        divisao={clube.divisao}
                      />{' '}
                      · {t('mesa.forca', { n: Math.round(forcaDoClube(save, clube)) })}
                    </span>
                  </div>
                  <div className={comum.acoes}>
                    <button
                      type="button"
                      className={comum.secundario}
                      onClick={() => {
                        definir(pularDatasSemHumanos(aceitarConvite(save, tecnico.id, c.clubeId)));
                        void navegar('/jogo');
                      }}
                    >
                      {t('semClube.aceitar')}
                    </button>
                    <button
                      type="button"
                      className={comum.secundario}
                      onClick={() => {
                        definir(recusarConvite(save, tecnico.id, c.clubeId));
                      }}
                    >
                      {t('semClube.recusar')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className={comum.suave}>{t('semClube.explica')}</p>
      <Link to="/" className={comum.voltar}>
        {t('clube.sair')}
      </Link>
      <RespiroDoRodape />
      <Rodape>
        {save.situacao === 'fimDeTemporada' ? (
          <Link to="/fim" className={comum.principal}>
            {t('layout.fimDeTemporada')}
          </Link>
        ) : (
          <BotaoDeAvancar ocupado={ocupado} aguarde="semana" aoTocar={esperar}>
            {t('semClube.esperar')}
          </BotaoDeAvancar>
        )}
      </Rodape>
    </main>
  );
};
