import { useTranslation } from 'react-i18next';
import { retrospectoVazio } from '../../../engine/core/historia';
import { CONQUISTAS_FUTEBOL, conquistasDoTecnico } from '../../../engine/futebol/jogo/conquistas';
import { chaveDaCopa, chaveDaLiga } from '../../../engine/futebol/jogo/recordes';
import { Recordes } from '../../componentes/Recordes';
import { useMeuJogo } from '../../jogo/contexto';
import { useNomeDaCopa } from '../../jogo/NomeDaCompeticao';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';

/** Conquistas, retrospecto e recordes do futebol. */
export const Historia = () => {
  const { t } = useTranslation();
  const { save, tecnico, liga } = useMeuJogo();
  const nomeDaDivisao = useNomeDaDivisao();
  const nomeDaCopa = useNomeDaCopa();
  const feitas = new Set(conquistasDoTecnico(save, tecnico.id));
  // A pirâmide do técnico vem primeiro; depois as copas e os outros países.
  const ligas = Object.values(save.competicoes).sort(
    (a, b) =>
      Number(b.piramide === liga.piramide) - Number(a.piramide === liga.piramide) ||
      a.divisao - b.divisao,
  );
  const item = (l: (typeof ligas)[number]) => ({
    chave: chaveDaLiga(l),
    nome: nomeDaDivisao(l.piramide, l.divisao),
  });
  return (
    <Recordes
      historia={save.historia}
      retrospecto={save.retrospectos[tecnico.id] ?? retrospectoVazio()}
      conquistas={CONQUISTAS_FUTEBOL.map((c) => ({
        chave: c,
        nome: t(`conquistas.futebol.${c}.nome`),
        como: t(`conquistas.futebol.${c}.como`),
        feita: feitas.has(c),
      }))}
      competicoes={[
        ...ligas.filter((l) => l.piramide === liga.piramide).map(item),
        ...Object.values(save.copas).map((c) => ({ chave: chaveDaCopa(c), nome: nomeDaCopa(c) })),
        ...ligas.filter((l) => l.piramide !== liga.piramide).map(item),
      ]}
      marcas={[{ tipo: 'gols', nome: t('recordes.artilheiros') }]}
      nomeDe={(id) => save.clubes[id]?.nome ?? ''}
    />
  );
};
