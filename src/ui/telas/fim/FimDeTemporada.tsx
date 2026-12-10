import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import {
  desfechoDoClube,
  fimDasLigas,
  iniciarNovaTemporada,
} from '../../../engine/futebol/jogo/temporada';
import { frase } from '../../../i18n/frases';
import { useJogo } from '../../../state/jogo';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { useMeuJogo } from '../../jogo/contexto';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
import estilos from './FimDeTemporada.module.css';

const MANCHETE = {
  campeao: 'titulo',
  acesso: 'acesso',
  meio: 'permanencia',
  rebaixado: 'rebaixamento',
} as const;

/** Fim de temporada: folhas que se passam com um toque (doc 02, seção 9). */
export const FimDeTemporada = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const nomeDaDivisao = useNomeDaDivisao();
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const [folha, setFolha] = useState(0);
  if (save.situacao !== 'fimDeTemporada') return <Navigate to="/jogo" replace />;

  const fim = fimDasLigas(save);
  const minhaLiga = fim.find((f) => f.liga.clubes.includes(clube.id));
  const desfecho = desfechoDoClube(fim, clube.id);
  const posicao = (minhaLiga?.tabela.findIndex((l) => l.clubeId === clube.id) ?? 0) + 1;
  const divisaoNova =
    desfecho === 'campeao' || desfecho === 'acesso'
      ? clube.divisao - (minhaLiga?.sobem.includes(clube.id) === true ? 1 : 0)
      : desfecho === 'rebaixado'
        ? clube.divisao + 1
        : clube.divisao;
  const semente = `${save.temporada}`;

  const proximaTemporada = (): void => {
    definir(iniciarNovaTemporada(save));
    void navegar('/jogo');
  };

  const folhas = [
    <section
      key="eu"
      className={desfecho === 'campeao' ? `${estilos.folha} ${estilos.festa}` : estilos.folha}
    >
      <p className={comum.rotulo}>{t('fim.temporada', { n: save.temporada })}</p>
      <Escudo sigla={clube.sigla} cores={clube.cores} tamanho={72} />
      <h1 className={estilos.manchete}>
        {desfecho === 'meio' && posicao <= 12
          ? frase('fim_de_temporada.meio', semente)
          : frase(`manchete.${MANCHETE[desfecho]}`, semente, {
              time: clube.nome,
              divisao: nomeDaDivisao(clube.pais, divisaoNova),
            })}
      </h1>
      <p className={comum.numero}>
        {t('fim.posicao', {
          posicao,
          divisao: nomeDaDivisao(clube.pais, clube.divisao),
          pontos: minhaLiga?.tabela[posicao - 1]?.pontos ?? 0,
        })}
      </p>
      <p>{frase(`fim_de_temporada.${desfecho}`, semente)}</p>
    </section>,
    <section key="todas" className={estilos.folha}>
      <p className={comum.rotulo}>{t('fim.resumoDoPais')}</p>
      <ul className={estilos.divisoes}>
        {fim.map((f) => {
          const campeao = save.clubes[f.tabela[0]?.clubeId ?? ''];
          return (
            <li key={f.liga.id}>
              <strong>{nomeDaDivisao(f.liga.pais, f.liga.divisao)}</strong>
              <span>{t('fim.campeao', { nome: campeao?.nome ?? '' })}</span>
              {f.sobem.length > 0 && (
                <span>
                  {t('fim.sobem', {
                    nomes: f.sobem.map((id) => save.clubes[id]?.nome ?? '').join(', '),
                  })}
                </span>
              )}
              {f.caem.length > 0 && (
                <span>
                  {t('fim.caem', {
                    nomes: f.caem.map((id) => save.clubes[id]?.nome ?? '').join(', '),
                  })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>,
  ];

  const ultima = folha >= folhas.length - 1;
  return (
    <main className={estilos.tela}>
      {folhas[folha]}
      <button
        type="button"
        className={comum.principal}
        onClick={() => {
          if (ultima) proximaTemporada();
          else setFolha(folha + 1);
        }}
      >
        {ultima ? t('fim.proximaTemporada') : t('fim.virarPagina')}
      </button>
    </main>
  );
};
