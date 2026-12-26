import { useTranslation } from 'react-i18next';
import { CONQUISTAS_GRIDIRON, conquistasDoGridiron } from '../../engine/gridiron/jogo/conquistas';
import { chaveDaDivisao, MARCAS } from '../../engine/gridiron/jogo/recordes';
import { DIVISOES_GRIDIRON } from '../../engine/gridiron/ligas';
import { Recordes } from '../componentes/Recordes';
import { useMeuGridiron } from './contexto';
import { useNomeDaLiga } from './nomes';

/** Conquistas, retrospecto e recordes do gridiron. */
export const HistoriaGridiron = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const nomeDaLiga = useNomeDaLiga();
  const feitas = new Set(conquistasDoGridiron(save));
  const nomes = new Map(save.times.map((x) => [x.id, x.nome]));
  return (
    <Recordes
      historia={save.historia}
      retrospecto={save.retrospecto}
      conquistas={CONQUISTAS_GRIDIRON.map((c) => ({
        chave: c,
        nome: t(`conquistas.gridiron.${c}.nome`),
        como: t(`conquistas.gridiron.${c}.como`),
        feita: feitas.has(c),
      }))}
      competicoes={[...DIVISOES_GRIDIRON]
        .sort(
          (a, b) =>
            Number(b.liga === time.liga) - Number(a.liga === time.liga) || a.divisao - b.divisao,
        )
        .map((d) => ({ chave: chaveDaDivisao(d), nome: nomeDaLiga(d.liga, d.divisao) }))}
      marcas={MARCAS.map((m) => ({
        tipo: `${time.liga}:${m}`,
        nome: t(`recordes.marcas.${m}`),
      }))}
      nomeDe={(id) => nomes.get(id) ?? ''}
    />
  );
};
