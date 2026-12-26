import { useState } from 'react';
import { piramideDoClube } from '../../../engine/futebol/mundo/piramide';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { humanosEmOrdem } from '../../../engine/futebol/carreira/carreira';
import { objetivoDoClube } from '../../../engine/futebol/jogo/consultas';
import {
  desfechoDoClube,
  fimDasLigas,
  objetivoCumprido,
  previaDaReputacao,
} from '../../../engine/futebol/jogo/temporada';
import { notaDoDesafio } from '../../../engine/futebol/jogo/desafio';
import { useDesafio } from '../../../state/desafio';
import { BotaoDeImagem } from '../../componentes/BotaoDeImagem';
import { frase } from '../../../i18n/frases';
import { calcular as noMotor } from '../../../worker/motor';
import { BotaoDeAvancar } from '../../componentes/BotaoDeAvancar';
import { useCalculoFutebol } from '../../jogo/useCalculo';
import { Escudo } from '../../componentes/Escudo';
import comum from '../../componentes/comum.module.css';
import { RespiroDoRodape, Rodape } from '../../componentes/Rodape';
import { useSave } from '../../jogo/contexto';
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
  const save = useSave();
  const { ocupado, calcular } = useCalculoFutebol();
  const [folha, setFolha] = useState(0);
  if (save.situacao !== 'fimDeTemporada') return <Navigate to="/jogo" replace />;

  const fim = fimDasLigas(save);
  const previa = previaDaReputacao(save);
  const semente = `${save.temporada}`;
  const humanos = humanosEmOrdem(save);

  const proximaTemporada = (): void => {
    if (save.desafio !== null) {
      useDesafio.getState().registrar({
        semana: save.desafio,
        esporte: 'futebol',
        nota: notaDoDesafio(save) ?? 0,
        clube: save.clubes[humanos[0]?.clubeId ?? '']?.nome ?? '',
      });
      void navegar('/desafio');
      return;
    }
    calcular(
      () =>
        noMotor(
          (m) => m.novaTemporada(save),
          (aqui) => aqui.novaTemporada(save),
        ),
      () => {
        void navegar('/jogo');
      },
    );
  };

  const folhaDoClube = (tecnicoId: string) => {
    const tecnico = save.tecnicos[tecnicoId];
    const clube = tecnico?.clubeId == null ? undefined : save.clubes[tecnico.clubeId];
    if (tecnico === undefined || clube === undefined) return null;
    const minhaLiga = fim.find((f) => f.liga.clubes.includes(clube.id));
    const desfecho = desfechoDoClube(fim, clube.id);
    const posicao = (minhaLiga?.tabela.findIndex((l) => l.clubeId === clube.id) ?? 0) + 1;
    const linha = minhaLiga?.tabela[posicao - 1];
    const divisaoNova =
      desfecho === 'campeao' || desfecho === 'acesso'
        ? clube.divisao - (minhaLiga?.sobem.includes(clube.id) === true ? 1 : 0)
        : desfecho === 'rebaixado'
          ? clube.divisao + 1
          : clube.divisao;
    return (
      <section
        key={tecnicoId}
        className={desfecho === 'campeao' ? `${estilos.folha} ${estilos.festa}` : estilos.folha}
      >
        <p className={comum.rotulo}>
          {t('fim.temporada', { n: save.temporada })}
          {humanos.length > 1 && ` · ${tecnico.nome}`}
        </p>
        <Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} tamanho={72} />
        <h1 className={estilos.manchete}>
          {desfecho === 'meio' && posicao <= 12
            ? frase('fim_de_temporada.meio', semente)
            : frase(`manchete.${MANCHETE[desfecho]}`, semente, {
                time: clube.nome,
                divisao: nomeDaDivisao(piramideDoClube(save.modo, clube), divisaoNova),
              })}
        </h1>
        <p className={comum.numero}>
          {t('fim.posicao', {
            posicao,
            divisao: nomeDaDivisao(piramideDoClube(save.modo, clube), clube.divisao),
            pontos: minhaLiga?.tabela[posicao - 1]?.pontos ?? 0,
          })}
        </p>
        <p>{frase(`fim_de_temporada.${desfecho}`, semente)}</p>
        {linha !== undefined && (
          <BotaoDeImagem
            escudo={<Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} />}
            cartao={{
              titulo: t('fim.temporada', { n: save.temporada }),
              nome: clube.nome,
              cores: clube.cores,
              linhas: [
                nomeDaDivisao(piramideDoClube(save.modo, clube), clube.divisao),
                t(`imagem.desfecho.${desfecho}`),
                t('imagem.tecnico', { nome: tecnico.nome }),
              ],
              numeros: [
                { rotulo: t('imagem.posicao'), valor: t('mesa.posicao', { n: posicao }) },
                { rotulo: t('imagem.pontos'), valor: String(linha.pontos) },
                {
                  rotulo: t('imagem.campanha'),
                  valor: t('recordes.registro', {
                    v: linha.vitorias,
                    e: linha.empates,
                    d: linha.derrotas,
                  }),
                },
                {
                  rotulo: t('imagem.gols'),
                  valor: `${String(linha.golsPro)}-${String(linha.golsContra)}`,
                },
              ],
            }}
          />
        )}
      </section>
    );
  };

  const carreira = (
    <section key="carreira" className={estilos.folha}>
      <p className={comum.rotulo}>{t('fim.carreira')}</p>
      <ul className={estilos.divisoes}>
        {humanos.map((h) => {
          const clube = h.clubeId === null ? undefined : save.clubes[h.clubeId];
          const liga = fim.find((f) => clube !== undefined && f.liga.clubes.includes(clube.id));
          const posicao =
            clube === undefined
              ? 0
              : (liga?.tabela.findIndex((l) => l.clubeId === clube.id) ?? 0) + 1;
          const cumpriu =
            clube !== undefined &&
            objetivoCumprido(
              objetivoDoClube(save, clube),
              posicao,
              liga?.tabela.length ?? 1,
              desfechoDoClube(fim, clube.id),
            );
          const nova = Math.round(Math.max(1, Math.min(99, h.reputacao + (previa.get(h.id) ?? 0))));
          return (
            <li key={h.id}>
              <strong>{h.nome}</strong>
              <span className={comum.numero}>
                {t('fim.reputacao', { antes: Math.round(h.reputacao), depois: nova })}
              </span>
              {clube !== undefined && (
                <span>
                  {frase(cumpriu ? 'diretoria.renovacao' : 'diretoria.confianca_baixa', semente)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p className={comum.suave}>{t('fim.explicaConvites')}</p>
    </section>
  );

  // Passos um por tela: resumo do meu time, campeões do país e, por fim, a carreira.
  const folhas = [
    ...humanos.map((h) => folhaDoClube(h.id)).filter((f) => f !== null),
    <section key="todas" className={estilos.folha}>
      <p className={comum.rotulo}>{t('fim.resumoDoPais')}</p>
      <ul className={estilos.divisoes}>
        {fim.map((f) => {
          const campeao = save.clubes[f.tabela[0]?.clubeId ?? ''];
          return (
            <li key={f.liga.id}>
              <strong>{nomeDaDivisao(f.liga.piramide, f.liga.divisao)}</strong>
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
    carreira,
  ];

  const ultima = folha >= folhas.length - 1;
  return (
    <main className={estilos.tela}>
      <p className={estilos.passo}>{t('fim.passo', { n: folha + 1, total: folhas.length })}</p>
      {folhas[folha]}
      <RespiroDoRodape />
      <Rodape>
        <BotaoDeAvancar
          ocupado={ocupado}
          aguarde="temporada"
          aoTocar={() => {
            if (ultima) proximaTemporada();
            else setFolha(folha + 1);
          }}
        >
          {ultima
            ? t(save.desafio === null ? 'fim.proximaTemporada' : 'desafio.verNota')
            : t('fim.virarPagina')}
        </BotaoDeAvancar>
      </Rodape>
    </main>
  );
};
