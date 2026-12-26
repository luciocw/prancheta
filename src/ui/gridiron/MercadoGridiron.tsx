import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  anosPossiveis,
  cobrir,
  contratarLivre,
  ganhoNaPosicao,
  mercadoAberto,
  pedidoDoLivre,
  perderLivre,
  podeContratar,
  prazoDeTroca,
  quemCobre,
  rivaisPor,
  situacaoDoElenco,
  trocasAbertas,
  type Anos,
} from '../../engine/gridiron/jogo/mercado';
import { POSICOES_GRIDIRON, type JogadorGridiron } from '../../engine/gridiron/tipos';
import { useGridiron } from '../../state/gridiron';
import { DicaDoAuxiliar } from '../componentes/DicaDoAuxiliar';
import comum from '../componentes/comum.module.css';
import { Escolha } from '../componentes/Escolha';
import { Janela } from '../componentes/Janela';
import { BarraDaFolha } from './BarraDaFolha';
import { useMeuGridiron } from './contexto';
import { DadosDoJogador, EscolhaDeAnos, FichaGridiron } from './FichaGridiron';
import estilos from './Gestao.module.css';
import { ListaDoElenco } from './ListaDoElenco';
import { milhoes } from './nomes';
import quadro from './Quadro.module.css';
import { useRecusa } from './recusa';

const Contratar = ({ id, aoFechar }: { id: string; aoFechar: () => void }) => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const recusa = useRecusa();
  const [anos, setAnos] = useState<Anos>(1);
  const j = save.livres.find((x) => x.id === id);
  // Sem lance ainda, vale o que ele pede. O rival que cobrir aparece depois da primeira oferta.
  const [disputa, setDisputa] = useState<{ timeId: string; lance: number } | null>(null);
  const rivais = j === undefined ? [] : rivaisPor(save, j);
  if (j === undefined) return null;
  const oferta = disputa === null ? null : cobrir(j.salario, disputa.lance);
  const permissao = podeContratar(save, id, anos, oferta);
  const nomeDe = (timeId: string): string => save.times.find((x) => x.id === timeId)?.nome ?? '';
  const ofertar = (): void => {
    const resposta = quemCobre(rivais, j.salario, oferta ?? j.salario);
    if (resposta !== null) {
      setDisputa(resposta);
      return;
    }
    definir(contratarLivre(save, id, anos, oferta));
    aoFechar();
  };
  // Sair no meio da disputa é desistir: ele assina com quem deu o último lance.
  const desistir = (): void => {
    if (disputa !== null) definir(perderLivre(save, id, disputa.timeId, disputa.lance));
    aoFechar();
  };
  const ganho = ganhoNaPosicao(time, j);
  return (
    <Janela titulo={j.nome} modal aoFechar={desistir}>
      <div className={comum.pilha}>
        <DadosDoJogador j={j} contrato={false} />
        <p className={ganho > 0 ? undefined : comum.suave}>
          {ganho > 0
            ? t('gridiron.gestao.entraNoTime', { n: ganho })
            : t('gridiron.gestao.seriaReserva')}
        </p>
        <EscolhaDeAnos
          legenda={t('gridiron.gestao.contratarPor')}
          anos={anos}
          possiveis={anosPossiveis(j)}
          salario={(a) => pedidoDoLivre(j, a, oferta)}
          aoMudar={setAnos}
        />
        {rivais.length > 0 && disputa === null && (
          <p className={comum.aviso}>
            {t('gridiron.gestao.disputado', {
              clubes: rivais.map((r) => nomeDe(r.timeId)).join(', '),
            })}
          </p>
        )}
        {disputa !== null && (
          <p className={comum.aviso} role="status">
            {t('gridiron.gestao.cobriu', {
              clube: nomeDe(disputa.timeId),
              valor: milhoes(disputa.lance),
            })}
          </p>
        )}
        {!permissao.ok && <p className={comum.aviso}>{recusa(permissao)}</p>}
        <button
          type="button"
          className={comum.principal}
          disabled={!permissao.ok}
          onClick={ofertar}
        >
          {disputa === null
            ? t('gridiron.gestao.contratar')
            : t('gridiron.gestao.cobrir', { valor: milhoes(pedidoDoLivre(j, anos, oferta)) })}
        </button>
        {disputa !== null && (
          <button type="button" className={comum.secundario} onClick={desistir}>
            {t('gridiron.gestao.desistir')}
          </button>
        )}
      </div>
    </Janela>
  );
};

const Livres = ({ lista }: { lista: readonly JogadorGridiron[] }) => {
  const { t } = useTranslation();
  const { time } = useMeuGridiron();
  const [aberto, setAberto] = useState<string | null>(null);
  const ordenados = lista
    .map((j) => ({ j, ganho: ganhoNaPosicao(time, j) }))
    .sort((a, b) => b.ganho - a.ganho);
  return (
    <>
      {aberto !== null && (
        <Contratar
          id={aberto}
          aoFechar={() => {
            setAberto(null);
          }}
        />
      )}
      {lista.length === 0 ? (
        <p className={comum.suave}>{t('gridiron.gestao.ninguem')}</p>
      ) : (
        <table className={`${quadro.elenco} ${estilos.tocavel}`}>
          <thead>
            <tr>
              <th scope="col">{t('gridiron.quadro.colPos')}</th>
              <th scope="col">{t('gridiron.quadro.colNome')}</th>
              <th scope="col" className={quadro.num}>
                {t('gridiron.quadro.colIdade')}
              </th>
              <th scope="col" className={quadro.num}>
                {t('gridiron.quadro.colForca')}
              </th>
              <th scope="col" className={quadro.num}>
                {t('gridiron.gestao.colTitular')}
              </th>
              <th scope="col" className={quadro.num}>
                {t('gridiron.gestao.colPede')}
              </th>
            </tr>
          </thead>
          <tbody>
            {ordenados.map(({ j, ganho }) => (
              <tr key={j.id}>
                <td>{j.posicao}</td>
                <td>
                  <button
                    type="button"
                    className={estilos.nome}
                    onClick={() => {
                      setAberto(j.id);
                    }}
                  >
                    {j.nome}
                  </button>
                </td>
                <td className={quadro.num}>{j.idade}</td>
                <td className={quadro.num}>{j.forca}</td>
                <td className={`${quadro.num} ${ganho > 0 ? estilos.ganho : comum.suave}`}>
                  {ganho > 0 ? `+${String(ganho)}` : ganho === 0 ? '0' : `−${String(-ganho)}`}
                </td>
                <td className={quadro.num}>{milhoes(j.salario)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
};

type Aba = 'livres' | 'importados' | 'trocas';

/** Mercado do gridiron: agentes livres, importados e trocas, com a folha sempre à vista. */
export const MercadoGridiron = () => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const [aba, setAba] = useState<Aba>('livres');
  const [posicao, setPosicao] = useState('');
  const [trocar, setTrocar] = useState<string | null>(null);
  const temImportados = situacaoDoElenco(save, time).vagasImportados > 0;
  const abas: readonly Aba[] = temImportados
    ? ['livres', 'importados', 'trocas']
    : ['livres', 'trocas'];
  const aberto = aba === 'trocas' ? trocasAbertas(save) : mercadoAberto(save);
  const daPosicao = (j: JogadorGridiron): boolean => posicao === '' || j.posicao === posicao;
  return (
    <div>
      {trocar !== null && (
        <FichaGridiron
          id={trocar}
          inicio="trocar"
          aoFechar={() => {
            setTrocar(null);
          }}
        />
      )}
      <DicaDoAuxiliar dica="gridiron_mercado" temporada={save.ano} />
      <BarraDaFolha />
      <Escolha
        legenda={t('gridiron.abas.mercado')}
        valor={aba}
        aoMudar={setAba}
        opcoes={abas.map((a) => ({ valor: a, rotulo: t(`gridiron.gestao.aba.${a}`) }))}
      />
      {!aberto ? (
        <p>
          {t(
            aba === 'trocas' ? 'gridiron.gestao.trocasFechadas' : 'gridiron.gestao.recusa.fechado',
            { n: prazoDeTroca(save, time) },
          )}
        </p>
      ) : (
        <>
          <div className={estilos.filtros}>
            <label className={comum.campo}>
              <span className={comum.rotulo}>{t('gridiron.gestao.posicao')}</span>
              <select
                value={posicao}
                onChange={(e) => {
                  setPosicao(e.target.value);
                }}
              >
                <option value="">{t('gridiron.gestao.todas')}</option>
                {POSICOES_GRIDIRON.map((p) => (
                  <option key={p} value={p}>
                    {p} · {t(`gridiron.gestao.posicoes.${p}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className={comum.suave}>
            {t(`gridiron.gestao.explica.${aba}`, { n: prazoDeTroca(save, time) })}
          </p>
          {aba === 'trocas' ? (
            <ListaDoElenco
              elenco={time.elenco}
              filtro={(j) => !j.importado && daPosicao(j)}
              aoTocar={setTrocar}
            />
          ) : (
            <Livres
              lista={save.livres.filter(
                (j) => j.importado === (aba === 'importados') && daPosicao(j),
              )}
            />
          )}
        </>
      )}
    </div>
  );
};
