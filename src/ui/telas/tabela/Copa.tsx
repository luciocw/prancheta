import { useTranslation } from 'react-i18next';
import { tabelaDoGrupo } from '../../../engine/futebol/copas/copas';
import type { CompeticaoCopa, Confronto, SaveFutebol } from '../../../engine/futebol/jogo/tipos';
import { Faixa } from '../../componentes/Faixa';
import { TabelaLiga } from '../../componentes/TabelaLiga';
import comum from '../../componentes/comum.module.css';
import { linhasComNomes } from '../../jogo/apoio';
import { useNomeDaFase } from '../../jogo/NomeDaCompeticao';
import estilos from './Tabela.module.css';

const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const Placar = ({ c }: { c: Confronto }) => {
  const { t } = useTranslation();
  if (c.placares.length === 0) return <span className={comum.suave}>×</span>;
  // Os placares ficam do ponto de vista do confronto: mandante da ida à esquerda.
  const textos = c.placares.map((p) => `${String(p[0])}×${String(p[1])}`);
  return (
    <span className={`${comum.numero} ${estilos.placar}`}>
      {textos.join(' · ')}
      {c.penaltis !== null && (
        <small>{t('copa.penaltisCurto', { casa: c.penaltis[0], fora: c.penaltis[1] })}</small>
      )}
    </span>
  );
};

/** Uma copa: grupos (se houver), fases com os confrontos e o campeão. */
export const CopaVista = ({
  save,
  copa,
  destaque,
}: {
  save: SaveFutebol;
  copa: CompeticaoCopa;
  destaque: string;
}) => {
  const { t } = useTranslation();
  const nomeDaFase = useNomeDaFase();
  const nome = (id: string): string => save.clubes[id]?.nome ?? '';
  const campeao = copa.campeao;
  return (
    <div className={estilos.tela}>
      {campeao !== null && (
        <p className={comum.cartao}>
          🏆 <strong>{t('copa.campeao', { clube: nome(campeao) })}</strong>
        </p>
      )}
      {copa.grupos.map((g, i) => (
        <section key={i} className={estilos.tela}>
          <h3 className={comum.rotulo}>{t('copa.grupo', { letra: LETRAS[i] ?? '' })}</h3>
          <TabelaLiga
            linhas={linhasComNomes(save, tabelaDoGrupo(copa, g))}
            sobem={2}
            caem={0}
            destaque={destaque}
          />
        </section>
      ))}
      {copa.fases.map((f, i) => (
        <section key={i} className={comum.cartao}>
          <h3 className={comum.rotulo}>{nomeDaFase(f, i)}</h3>
          {f.confrontos.length === 0 ? (
            <p className={comum.suave}>{t('copa.aSortear')}</p>
          ) : (
            <ul className={estilos.confrontos}>
              {f.confrontos.map((c, k) => {
                const meu = c.mandante === destaque || c.visitante === destaque;
                return (
                  <li key={k} className={meu ? estilos.eu : undefined}>
                    <span
                      className={
                        c.vencedor !== null && c.vencedor !== c.mandante
                          ? estilos.eliminado
                          : undefined
                      }
                    >
                      <Faixa time={save.clubes[c.mandante]} direita tamanho="pequena" />
                    </span>
                    <Placar c={c} />
                    <span
                      className={
                        c.vencedor !== null && c.vencedor !== c.visitante
                          ? estilos.eliminado
                          : undefined
                      }
                    >
                      <Faixa time={save.clubes[c.visitante]} tamanho="pequena" />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
};
