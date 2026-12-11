import { useTranslation } from 'react-i18next';
import { proximoNaFila } from '../../../engine/futebol/carreira/carreira';
import { escalacaoValida } from '../../../engine/futebol/jogo/rodada';
import { Escudo } from '../../componentes/Escudo';
import { useMeuJogo } from '../../jogo/contexto';
import { Moldura, type Avancar } from './Moldura';

/** Moldura do futebol: Início, Elenco, [JOGAR], Mercado e Tabela. O Clube abre pelo Início. */
export const LayoutDoJogo = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const pronta = clube.escalacao !== null && escalacaoValida(save, clube, clube.escalacao);
  const data = save.calendario[save.dataAtual] ?? save.calendario.at(-1);
  // Com vários técnicos, o JOGAR passa o aparelho para o próximo; o último começa a rodada.
  const destino = proximoNaFila(save) === null ? '/rodada' : '/passe';
  const avancar: Avancar =
    save.situacao === 'fimDeTemporada'
      ? { tipo: 'link', para: '/fim', rotulo: t('layout.fimDeTemporada') }
      : pronta
        ? { tipo: 'link', para: destino, rotulo: t('botao.jogar') }
        : {
            tipo: 'bloqueado',
            para: '/jogo/elenco',
            rotulo: t('botao.jogar'),
            aviso: t('layout.escalacaoInvalida'),
          };
  return (
    <Moldura
      marca={<Escudo sigla={clube.sigla} cores={clube.cores} escudo={clube.escudo} tamanho={30} />}
      nome={clube.nome}
      semana={t(data?.meio === true ? 'layout.semanaMeio' : 'layout.semana', {
        n: data?.semana ?? 0,
      })}
      avancar={avancar}
      abas={[
        { para: '/jogo', rotulo: t('abas.inicio'), icone: '⌂', fim: true, tecla: 'i' },
        { para: '/jogo/elenco', rotulo: t('abas.elenco'), icone: '◫', fim: false, tecla: 'e' },
        { para: '/jogo/mercado', rotulo: t('abas.mercado'), icone: '⇄', fim: false, tecla: 'm' },
        { para: '/jogo/tabela', rotulo: t('abas.tabela'), icone: '☰', fim: false, tecla: 't' },
      ]}
    />
  );
};
