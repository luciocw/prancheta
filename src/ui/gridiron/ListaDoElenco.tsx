import { useTranslation } from 'react-i18next';
import { POSICOES_GRIDIRON, type JogadorGridiron } from '../../engine/gridiron/tipos';
import { titulares } from '../../engine/gridiron/unidades';
import comum from '../componentes/comum.module.css';
import gestao from './Gestao.module.css';
import estilos from './Quadro.module.css';
import { milhoes } from './nomes';

const TODOS = (): boolean => true;

const ordem = (j: JogadorGridiron): number => POSICOES_GRIDIRON.indexOf(j.posicao);

/** Titular em negrito; quem o técnico fixou à mão leva a marca. */
const Nome = ({ j, titular }: { j: JogadorGridiron; titular: boolean }) => {
  const { t } = useTranslation();
  return (
    <>
      {titular ? <strong>{j.nome}</strong> : j.nome}
      {j.escalacao !== 'auto' && (
        <span className={gestao.marca}>
          {' '}
          {t(j.escalacao === 'titular' ? 'gridiron.elenco.fixo' : 'gridiron.elenco.banco')}
        </span>
      )}
    </>
  );
};

/** Elenco numa tabela compacta, por posição: titulares em negrito, lesionados e fim de contrato marcados. */
export const ListaDoElenco = ({
  elenco,
  temporada,
  filtro = TODOS,
  aoTocar,
}: {
  elenco: readonly JogadorGridiron[];
  temporada: number;
  filtro?: (j: JogadorGridiron) => boolean;
  /** Com esta ação, a linha inteira vira um botão. */
  aoTocar?: (id: string) => void;
}) => {
  const { t } = useTranslation();
  const titular = new Set(titulares(elenco).map((j) => j.id));
  const lista = elenco.filter(filtro).sort((a, b) => ordem(a) - ordem(b) || b.forca - a.forca);
  return (
    <table
      className={aoTocar === undefined ? estilos.elenco : `${estilos.elenco} ${gestao.tocavel}`}
    >
      <thead>
        <tr>
          <th scope="col">{t('gridiron.quadro.colPos')}</th>
          <th scope="col">{t('gridiron.quadro.colNome')}</th>
          <th scope="col">{t('gridiron.quadro.colNac')}</th>
          <th scope="col" className={estilos.num}>
            {t('gridiron.quadro.colIdade')}
          </th>
          <th scope="col" className={estilos.num}>
            {t('gridiron.quadro.colForca')}
          </th>
          <th scope="col" className={estilos.num}>
            {t('gridiron.quadro.colSalario')}
          </th>
          <th scope="col" className={estilos.num}>
            {t('gridiron.quadro.colContrato')}
          </th>
        </tr>
      </thead>
      <tbody>
        {lista.map((j) => (
          // O botão leva o teclado e o leitor de tela; o toque nele sobe até a linha.
          <tr
            key={j.id}
            onClick={
              aoTocar === undefined
                ? undefined
                : () => {
                    aoTocar(j.id);
                  }
            }
          >
            <td>{j.posicao}</td>
            <td>
              {aoTocar === undefined ? (
                <Nome j={j} titular={titular.has(j.id)} />
              ) : (
                <button type="button" className={gestao.nome}>
                  <Nome j={j} titular={titular.has(j.id)} />
                </button>
              )}
              {j.lesao > 0 && (
                <span className={comum.aviso} title={t('gridiron.quadro.lesao', { n: j.lesao })}>
                  {' '}
                  ✚ {j.lesao}
                </span>
              )}
            </td>
            <td>{j.nacionalidade}</td>
            <td className={estilos.num}>{j.idade}</td>
            <td className={estilos.num}>{j.forca}</td>
            <td className={estilos.num}>{milhoes(j.salario)}</td>
            <td className={estilos.num}>
              {/* Importado sai todo ano e não renova: não pede atenção. */}
              {!j.importado && j.contratoAte <= temporada ? (
                <span className={comum.aviso} title={t('gridiron.quadro.ultimoAno')}>
                  {t('gridiron.quadro.ate', { n: j.contratoAte })}
                </span>
              ) : (
                t('gridiron.quadro.ate', { n: j.contratoAte })
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
