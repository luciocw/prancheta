import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';
import {
  aceitarConvite,
  meuTime,
  recusarConvites,
  resumosDaTemporada,
  virarTemporada,
} from '../../engine/gridiron/jogo/semana';
import { useGridiron } from '../../state/gridiron';
import comum from '../componentes/comum.module.css';
import estilos from '../telas/escritorio/Escritorio.module.css';
import { Capacete } from './Capacete';
import { useSaveGridiron } from './contexto';
import proprio from './Gridiron.module.css';
import { milhoes, useNomeDaLiga } from './nomes';

/**
 * Fim de temporada do gridiron: campeões de cada divisão e a sua campanha; depois de virar a
 * temporada, o que a entressafra fez e os convites (obrigatórios para quem foi demitido).
 */
export const FimGridiron = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const save = useSaveGridiron();
  const definir = useGridiron((s) => s.definir);
  const nomeDaLiga = useNomeDaLiga();
  const porId = new Map(save.times.map((x) => [x.id, x]));
  const eu = meuTime(save);

  if (save.fase === 'fim') {
    const resumos = resumosDaTemporada(save);
    const meu =
      eu === undefined
        ? undefined
        : resumos.find((r) => r.liga === eu.liga && r.divisao === eu.divisao);
    const grupo = meu?.grupos.find((g) => g.classificacao.some((l) => l.timeId === eu?.id));
    const posicao = (grupo?.classificacao.findIndex((l) => l.timeId === eu?.id) ?? -1) + 1;
    const linha = grupo?.classificacao.find((l) => l.timeId === eu?.id);
    return (
      <main className={`${estilos.jornal} ${proprio.solta}`}>
        <h1 className={comum.titulo}>{t('gridiron.fim.titulo', { n: save.ano })}</h1>
        {linha !== undefined && (
          <p className={comum.numero}>
            {t('gridiron.fim.minha', {
              posicao,
              registro: `${String(linha.vitorias)}-${String(linha.derrotas)}`,
            })}
          </p>
        )}
        <section className={comum.cartao}>
          <h2 className={comum.rotulo}>{t('gridiron.fim.campeoes')}</h2>
          <ul className={proprio.lista}>
            {resumos.map((r) => {
              const campeao = r.campeao === null ? undefined : porId.get(r.campeao);
              return (
                <li key={`${r.liga}-${String(r.divisao)}`}>
                  {nomeDaLiga(r.liga, r.divisao)}:{' '}
                  {campeao?.id === eu?.id ? <strong>{campeao?.nome} ★</strong> : campeao?.nome}
                </li>
              );
            })}
          </ul>
        </section>
        <button
          type="button"
          className={comum.principal}
          onClick={() => {
            const depois = virarTemporada(save);
            definir(depois);
            if (depois.tecnico.convites.length === 0 && meuTime(depois) !== undefined)
              void navegar('/gridiron');
          }}
        >
          {t('gridiron.fim.virar')}
        </button>
      </main>
    );
  }

  const { convites } = save.tecnico;
  if (convites.length === 0 && eu !== undefined) return <Navigate to="/gridiron" replace />;
  const relatorio = save.relatorio;
  return (
    <main className={`${estilos.jornal} ${proprio.solta}`}>
      <h1 className={comum.titulo}>{t('gridiron.fim.convites')}</h1>
      {relatorio !== null && (
        <section className={comum.cartao}>
          <h2 className={comum.rotulo}>{t('gridiron.fim.entressafra')}</h2>
          <p>
            {t('gridiron.quadro.relatorio', {
              calouros: relatorio.calouros.length,
              importados: relatorio.importados.length,
              aposentados: relatorio.aposentados.length,
            })}
          </p>
          <p className={comum.numero}>
            {t('gridiron.fim.saldo', { valor: milhoes(relatorio.saldo) })}
          </p>
        </section>
      )}
      {eu === undefined && (
        <p role="alert" className={comum.aviso}>
          {convites.length > 0 ? t('gridiron.fim.demitido') : t('gridiron.fim.semNada')}
        </p>
      )}
      <ul className={proprio.lista}>
        {convites.map((c) => {
          const x = porId.get(c.timeId);
          if (x === undefined) return null;
          return (
            <li key={c.timeId} className={estilos.cabeca}>
              <Capacete cores={x.cores} tamanho={32} />
              <div>
                <strong>{x.nome}</strong>
                <p className={comum.suave}>
                  {nomeDaLiga(x.liga, x.divisao)} · {t(`gridiron.fim.motivo.${c.motivo}`)}
                </p>
              </div>
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  definir(aceitarConvite(save, c.timeId));
                  void navegar('/gridiron');
                }}
              >
                {t('gridiron.fim.aceitar')}
              </button>
            </li>
          );
        })}
      </ul>
      {eu !== undefined ? (
        <button
          type="button"
          className={comum.principal}
          onClick={() => {
            definir(recusarConvites(save));
            void navegar('/gridiron');
          }}
        >
          {t('gridiron.fim.recusar')}
        </button>
      ) : (
        convites.length === 0 && (
          <Link to="/" className={comum.principal}>
            {t('gridiron.fim.voltar')}
          </Link>
        )
      )}
    </main>
  );
};
