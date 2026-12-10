import { useTranslation } from 'react-i18next';
import type { LinhaDepuracao } from '../../engine/futebol/depuracao';
import { Escudo } from './Escudo';
import estilos from './TabelaLiga.module.css';

type Props = { linhas: readonly LinhaDepuracao[]; sobem: number; caem: number; destaque?: string };

const zona = (i: number, total: number, sobem: number, caem: number): string | undefined => {
  if (i < sobem) return estilos.acesso;
  if (i >= total - caem) return estilos.rebaixamento;
  return undefined;
};

export const TabelaLiga = ({ linhas, sobem, caem, destaque }: Props) => {
  const { t } = useTranslation();
  return (
    <div className={estilos.moldura}>
      <table className={estilos.tabela}>
        <thead>
          <tr>
            <th scope="col" className={estilos.num}>
              {t('tabela.posicao')}
            </th>
            <th scope="col" className={estilos.time}>
              {t('tabela.time')}
            </th>
            <th scope="col" className={estilos.num}>
              {t('tabela.pontos')}
            </th>
            <th scope="col" className={estilos.num}>
              {t('tabela.jogos')}
            </th>
            <th scope="col" className={estilos.num}>
              {t('tabela.vitorias')}
            </th>
            <th scope="col" className={estilos.num}>
              {t('tabela.empates')}
            </th>
            <th scope="col" className={estilos.num}>
              {t('tabela.derrotas')}
            </th>
            <th scope="col" className={estilos.num}>
              {t('tabela.saldo')}
            </th>
            <th scope="col" className={estilos.num}>
              {t('tabela.golsPro')}
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l, i) => (
            <tr
              key={l.clubeId}
              className={[
                zona(i, linhas.length, sobem, caem),
                l.clubeId === destaque ? estilos.destaque : undefined,
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <td className={estilos.num}>{i + 1}</td>
              <td className={estilos.time}>
                <Escudo sigla={l.sigla} cores={l.cores} escudo={l.escudo} tamanho={22} />
                <span className={estilos.nome}>{l.nome}</span>
              </td>
              <td className={`${estilos.num} ${estilos.pontos}`}>{l.pontos}</td>
              <td className={estilos.num}>{l.jogos}</td>
              <td className={estilos.num}>{l.vitorias}</td>
              <td className={estilos.num}>{l.empates}</td>
              <td className={estilos.num}>{l.derrotas}</td>
              <td className={estilos.num}>{l.saldo > 0 ? `+${l.saldo}` : l.saldo}</td>
              <td className={estilos.num}>{l.golsPro}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={estilos.legenda}>
        {sobem > 0 && <span className={estilos.marcaAcesso}>{t('tabela.acesso')}</span>}
        {caem > 0 && <span className={estilos.marcaRebaixamento}>{t('tabela.rebaixamento')}</span>}
      </p>
    </div>
  );
};
