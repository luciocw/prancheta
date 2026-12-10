import { useTranslation } from 'react-i18next';
import { POSICOES_GRIDIRON, type JogadorGridiron } from '../../engine/gridiron/tipos';
import { titulares } from '../../engine/gridiron/unidades';
import comum from '../componentes/comum.module.css';
import estilos from '../telas/escritorio/Escritorio.module.css';
import { milhoes } from './nomes';

const ordem = (j: JogadorGridiron): number => POSICOES_GRIDIRON.indexOf(j.posicao);

/** Elenco numa tabela compacta, por posição: titulares em negrito, lesionados marcados. */
export const ListaDoElenco = ({ elenco }: { elenco: readonly JogadorGridiron[] }) => {
  const { t } = useTranslation();
  const titular = new Set(titulares(elenco).map((j) => j.id));
  const lista = [...elenco].sort((a, b) => ordem(a) - ordem(b) || b.forca - a.forca);
  return (
    <table className={estilos.elenco}>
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
          <tr key={j.id}>
            <td>{j.posicao}</td>
            <td>
              {titular.has(j.id) ? <strong>{j.nome}</strong> : j.nome}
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
            <td className={estilos.num}>{j.contratoAte}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
