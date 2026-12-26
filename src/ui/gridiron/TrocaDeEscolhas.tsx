import { useTranslation } from 'react-i18next';
import { rodadaDaEscolha, trocarEscolhas } from '../../engine/gridiron/jogo/escolhas';
import { minhasEscolhas, ofertasDeEscolha } from '../../engine/gridiron/jogo/trocaDeEscolhas';
import { useGridiron } from '../../state/gridiron';
import comum from '../componentes/comum.module.css';
import { Janela } from '../componentes/Janela';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';
import estilos from './Gestao.module.css';

/** "1ª (13)": rodada e número da escolha. */
const useTextoDaEscolha = (): ((i: number) => string) => {
  const { t } = useTranslation();
  const { save } = useMeuGridiron();
  const porRodada = save.entressafra?.ordem.length ?? 32;
  return (i) => {
    const { rodada, slot } = rodadaDaEscolha(i, porRodada);
    return t('gridiron.escolhas.numero', { rodada, n: slot });
  };
};

export const MinhasEscolhas = () => {
  const { t } = useTranslation();
  const { save } = useMeuGridiron();
  const texto = useTextoDaEscolha();
  return (
    <p>{t('gridiron.escolhas.suas', { lista: minhasEscolhas(save).map(texto).join(', ') })}</p>
  );
};

/** Ofertas dos outros clubes para descer ou subir no draft; um toque fecha a troca. */
export const TrocaDeEscolhas = ({ aoFechar }: { aoFechar: () => void }) => {
  const { t } = useTranslation();
  const { save } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const texto = useTextoDaEscolha();
  const ofertas = ofertasDeEscolha(save);
  return (
    <Janela titulo={t('gridiron.escolhas.trocarEscolha')} modal aoFechar={aoFechar}>
      <div className={comum.pilha}>
        <MinhasEscolhas />
        {ofertas.length === 0 && <p className={comum.suave}>{t('gridiron.escolhas.semOfertas')}</p>}
        {(['descer', 'subir'] as const).map((tipo) => {
          const lista = ofertas.filter((o) => o.tipo === tipo);
          return (
            lista.length > 0 && (
              <section key={tipo} aria-label={t(`gridiron.escolhas.${tipo}`)}>
                <h3 className={comum.rotulo}>{t(`gridiron.escolhas.${tipo}`)}</h3>
                <ul className={estilos.lista}>
                  {lista.map((o) => {
                    const clube = save.times.find((x) => x.id === o.timeId);
                    return (
                      <li key={o.timeId} className={estilos.proposta}>
                        {clube !== undefined && <Capacete cores={clube.cores} tamanho={28} />}
                        <div>
                          <p>
                            <strong>
                              {t('gridiron.escolhas.recebe', {
                                lista: o.recebo.map(texto).join(' + '),
                              })}
                            </strong>
                          </p>
                          <p className={comum.suave}>
                            {t('gridiron.escolhas.entrega', {
                              time: clube?.sigla ?? '',
                              lista: o.dou.map(texto).join(' + '),
                            })}
                          </p>
                        </div>
                        <button
                          type="button"
                          className={comum.secundario}
                          aria-label={t('gridiron.escolhas.trocarCom', { time: clube?.nome ?? '' })}
                          onClick={() => {
                            definir(trocarEscolhas(save, o));
                            aoFechar();
                          }}
                        >
                          {t('gridiron.gestao.trocar')}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )
          );
        })}
      </div>
    </Janela>
  );
};
