import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { pontosFortes, proximoAdversario } from '../../engine/gridiron/jogo/consultas';
import { definirPlano } from '../../engine/gridiron/jogo/semana';
import { ATAQUES, DEFESAS, QUARTAS, RITMOS, type PlanoDeJogo } from '../../engine/gridiron/tipos';
import { useGridiron } from '../../state/gridiron';
import { Escolha } from '../componentes/Escolha';
import comum from '../componentes/comum.module.css';
import { useMeuGridiron } from './contexto';

/** As quatro decisões do plano de jogo, com uma frase que resume o efeito (sem porcentagens). */
export const EscolhaDoPlano = ({
  plano,
  aoMudar,
}: {
  plano: PlanoDeJogo;
  aoMudar: (p: PlanoDeJogo) => void;
}) => {
  const { t } = useTranslation();
  return (
    <>
      <Escolha
        legenda={t('gridiron.plano.ataque')}
        valor={plano.ataque}
        aoMudar={(v) => {
          aoMudar({ ...plano, ataque: v });
        }}
        opcoes={ATAQUES.map((v) => ({ valor: v, rotulo: t(`gridiron.plano.opcao.${v}`) }))}
      />
      <Escolha
        legenda={t('gridiron.plano.ritmo')}
        valor={plano.ritmo}
        aoMudar={(v) => {
          aoMudar({ ...plano, ritmo: v });
        }}
        opcoes={RITMOS.map((v) => ({ valor: v, rotulo: t(`gridiron.plano.opcao.${v}`) }))}
      />
      <Escolha
        legenda={t('gridiron.plano.quarta')}
        valor={plano.quarta}
        aoMudar={(v) => {
          aoMudar({ ...plano, quarta: v });
        }}
        opcoes={QUARTAS.map((v) => ({ valor: v, rotulo: t(`gridiron.plano.opcao.${v}`) }))}
      />
      <Escolha
        legenda={t('gridiron.plano.defesa')}
        valor={plano.defesa}
        aoMudar={(v) => {
          aoMudar({ ...plano, defesa: v });
        }}
        opcoes={DEFESAS.map((v) => ({ valor: v, rotulo: t(`gridiron.plano.opcao.${v}`) }))}
      />
      <p aria-live="polite">
        {t(`gridiron.plano.resumo.ataque.${plano.ataque}`)}{' '}
        {t(`gridiron.plano.resumo.quarta.${plano.quarta}`)}{' '}
        {t(`gridiron.plano.resumo.defesa.${plano.defesa}`)}
      </p>
    </>
  );
};

/** Aba Plano: o plano vale para todos os jogos até ser trocado. */
export const Plano = () => {
  const { t } = useTranslation();
  const { save } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const proximo = proximoAdversario(save);
  const fortes = proximo === null ? null : pontosFortes(proximo.time);
  return (
    <div className={comum.pilha}>
      <Link to="/gridiron" className={comum.voltar}>
        ‹ {t('abas.inicio')}
      </Link>
      <h2 className={comum.rotulo}>{t('gridiron.plano.titulo')}</h2>
      {proximo !== null && fortes !== null && (
        <p className={comum.suave}>
          {t('gridiron.plano.dica', {
            nome: proximo.time.nome,
            ataque: t(`gridiron.quadro.forte.${fortes.ataque}`),
            defesa: t(`gridiron.quadro.defesaValor.${fortes.defesa}`),
          })}
        </p>
      )}
      <EscolhaDoPlano
        plano={save.plano}
        aoMudar={(p) => {
          definir(definirPlano(save, p));
        }}
      />
    </div>
  );
};
