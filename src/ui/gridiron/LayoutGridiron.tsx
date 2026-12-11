import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { concluirSemana, meuJogo, pularSemanasSemJogo } from '../../engine/gridiron/jogo/semana';
import { useGridiron } from '../../state/gridiron';
import { Moldura, type Avancar } from '../telas/layout/Moldura';
import { Capacete } from './Capacete';
import { useMeuGridiron } from './contexto';

/** Moldura da carreira do gridiron: as mesmas quatro abas e o mesmo Avançar do futebol. */
export const LayoutGridiron = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const navegar = useNavigate();

  const avancar: Avancar =
    meuJogo(save) !== null
      ? { tipo: 'link', para: '/gridiron/rodada', rotulo: t('botao.jogar') }
      : {
          tipo: 'acao',
          rotulo: t('gridiron.rodada.avancarCurto'),
          aoTocar: () => {
            // Folga ou eliminado: a semana passa sozinha até o próximo jogo ou o fim da temporada.
            const depois = pularSemanasSemJogo(concluirSemana(save));
            definir(depois);
            if (depois.fase === 'fim') void navegar('/gridiron/fim');
          },
        };

  return (
    <Moldura
      marca={<Capacete cores={time.cores} tamanho={34} />}
      nome={time.nome}
      semana={t('gridiron.semana', { n: save.semana + 1 })}
      avancar={avancar}
      abas={[
        { para: '/gridiron', rotulo: t('abas.inicio'), icone: '⌂', fim: true, tecla: 'i' },
        {
          para: '/gridiron/elenco',
          rotulo: t('gridiron.abas.elenco'),
          icone: '◫',
          fim: false,
          tecla: 'e',
        },
        {
          para: '/gridiron/mercado',
          rotulo: t('abas.mercado'),
          icone: '⇄',
          fim: false,
          tecla: 'm',
        },
        {
          para: '/gridiron/tabela',
          rotulo: t('gridiron.abas.tabela'),
          icone: '☰',
          fim: false,
          tecla: 't',
        },
      ]}
    />
  );
};
