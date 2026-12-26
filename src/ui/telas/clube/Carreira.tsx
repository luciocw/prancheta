import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { retrospectoVazio } from '../../../engine/core/historia';
import { posicaoNaTabela, tabelaDaLiga } from '../../../engine/futebol/jogo/consultas';
import { BotaoDeImagem } from '../../componentes/BotaoDeImagem';
import { Escudo } from '../../componentes/Escudo';
import { piramideDoClube, piramideDoClubeId } from '../../../engine/futebol/mundo/piramide';
import { aceitarConvite, recusarConvite } from '../../../engine/futebol/carreira/carreira';
import { pularDatasSemHumanos } from '../../../engine/futebol/jogo/rodada';
import { useJogo } from '../../../state/jogo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
import estilos from './Clube.module.css';

/** Carreira (doc 02, seção 7): convites, reputação, sala de troféus e histórico. */
export const Carreira = () => {
  const { t } = useTranslation();
  const nomeDaDivisao = useNomeDaDivisao();
  const { save, tecnico, clube, liga } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const historico = save.historico.filter((h) => h.tecnicoId === tecnico.id);
  const titulos = historico.filter((h) => h.posicao === 1);
  const acessos = historico.filter((h) => h.desfecho === 'acesso' && h.posicao !== 1);
  const copas = historico.reduce((n, h) => n + h.copas.length, 0);
  const retrospecto = save.retrospectos[tecnico.id] ?? retrospectoVazio();
  const convites = save.convites.filter((c) => c.tecnicoId === tecnico.id);
  const eventos = save.carreira.filter((e) => e.tecnicoId === tecnico.id);
  const nome = (id: string): string => save.clubes[id]?.nome ?? '';

  return (
    <>
      {convites.length > 0 && (
        <section className={`${comum.cartao} ${comum.pilha}`} aria-labelledby="convites">
          <h2 id="convites" className={comum.rotulo}>
            {t('carreira.convites')}
          </h2>
          <p className={comum.suave}>{t('carreira.explicaConvites')}</p>
          <ul className={estilos.historico}>
            {convites.map((c) => {
              const clube = save.clubes[c.clubeId];
              if (clube === undefined) return null;
              return (
                <li key={c.clubeId} className={comum.pilha}>
                  <span>
                    <strong>{clube.nome}</strong> ·{' '}
                    {nomeDaDivisao(piramideDoClube(save.modo, clube), clube.divisao)}
                  </span>
                  <div className={comum.acoes}>
                    <button
                      type="button"
                      className={comum.secundario}
                      onClick={() => {
                        definir(pularDatasSemHumanos(aceitarConvite(save, tecnico.id, c.clubeId)));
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
        </section>
      )}
      <section className={`${comum.cartao} ${comum.pilha}`}>
        <h2 className={comum.rotulo}>{t('clube.carreira')}</h2>
        <p>
          <strong>{tecnico.nome}</strong> ·{' '}
          {t('clube.reputacao', { n: Math.round(tecnico.reputacao) })}
        </p>
        <div className={comum.acoes}>
          <Link to="/jogo/historia" className={comum.secundario}>
            {t('recordes.titulo')}
          </Link>
          <BotaoDeImagem
            escudo={<Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} />}
            cartao={{
              titulo: t('imagem.carreira', { nome: tecnico.nome }),
              nome: clube.nome,
              cores: clube.cores,
              linhas: [
                t('imagem.agora', {
                  divisao: nomeDaDivisao(liga.piramide, liga.divisao),
                  posicao: posicaoNaTabela(tabelaDaLiga(save, liga), clube.id),
                }),
                ...[...titulos].reverse().map((h) =>
                  t('carreira.titulo', {
                    divisao: nomeDaDivisao(piramideDoClubeId(save, h.clubeId), h.divisao),
                    temporada: h.temporada,
                    clube: nome(h.clubeId),
                  }),
                ),
              ],
              numeros: [
                { rotulo: t('imagem.temporadas'), valor: String(historico.length + 1) },
                { rotulo: t('imagem.vitorias'), valor: String(retrospecto.vitorias) },
                { rotulo: t('imagem.titulos'), valor: String(titulos.length + copas) },
                { rotulo: t('imagem.reputacao'), valor: String(Math.round(tecnico.reputacao)) },
              ],
            }}
          />
        </div>
        <h3 className={comum.rotulo}>{t('carreira.trofeus')}</h3>
        {titulos.length + acessos.length === 0 ? (
          <p className={comum.suave}>{t('carreira.semTrofeus')}</p>
        ) : (
          <ul className={estilos.trofeus}>
            {titulos.map((h) => (
              <li key={`t${String(h.temporada)}`}>
                🏆{' '}
                {t('carreira.titulo', {
                  divisao: nomeDaDivisao(piramideDoClubeId(save, h.clubeId), h.divisao),
                  temporada: h.temporada,
                  clube: nome(h.clubeId),
                })}
              </li>
            ))}
            {acessos.map((h) => (
              <li key={`a${String(h.temporada)}`}>
                ▲{' '}
                {t('carreira.acesso', {
                  temporada: h.temporada,
                  clube: nome(h.clubeId),
                })}
              </li>
            ))}
          </ul>
        )}
        <h3 className={comum.rotulo}>{t('carreira.historico')}</h3>
        {historico.length === 0 && eventos.length === 0 ? (
          <p className={comum.suave}>{t('clube.semHistorico')}</p>
        ) : (
          <ul className={estilos.historico}>
            {historico.map((h) => (
              <li key={`h${String(h.temporada)}${h.clubeId}`}>
                {t('clube.linhaHistorico', {
                  temporada: h.temporada,
                  clube: nome(h.clubeId),
                  divisao: nomeDaDivisao(piramideDoClubeId(save, h.clubeId), h.divisao),
                  posicao: h.posicao,
                })}
                {h.artilheiro !== null &&
                  ` · ${t('carreira.artilheiro', { nome: h.artilheiro.nome, gols: h.artilheiro.gols })}`}
              </li>
            ))}
            {eventos.map((e, i) => (
              <li key={`e${String(i)}`}>
                {t(`carreira.evento.${e.tipo}`, { temporada: e.temporada, clube: nome(e.clubeId) })}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
};
