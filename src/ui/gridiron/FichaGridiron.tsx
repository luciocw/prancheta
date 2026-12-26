import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  aceitarTroca,
  custoDaDispensa,
  dispensar,
  escalar,
  mercadoAberto,
  pedidoDaRenovacao,
  podeDispensar,
  podeRenovar,
  prazoDeTroca,
  propostasDeTroca,
  renovar,
  trocasAbertas,
  type Anos,
} from '../../engine/gridiron/jogo/mercado';
import { JOVEM_QUE_JOGA } from '../../engine/gridiron/entressafra';
import type { JogadorGridiron } from '../../engine/gridiron/tipos';
import { titulares } from '../../engine/gridiron/unidades';
import { useGridiron } from '../../state/gridiron';
import comum from '../componentes/comum.module.css';
import { Escolha } from '../componentes/Escolha';
import { Janela } from '../componentes/Janela';
import { Capacete } from './Capacete';
import { CarreiraDoJogador } from './Numeros';
import { useMeuGridiron } from './contexto';
import estilos from './Gestao.module.css';
import { milhoes } from './nomes';
import { useRecusa } from './recusa';

export const DadosDoJogador = ({ j, contrato }: { j: JogadorGridiron; contrato: boolean }) => {
  const { t } = useTranslation();
  return (
    <dl className={estilos.dados}>
      <dt>{t('gridiron.gestao.posicao')}</dt>
      <dd>
        {t(`gridiron.gestao.posicoes.${j.posicao}`)}
        {j.importado && ` · ${t('gridiron.gestao.importado')}`}
      </dd>
      <dt>{t('gridiron.quadro.forca')}</dt>
      <dd className={comum.numero}>{j.forca}</dd>
      <dt>{t('gridiron.gestao.idade')}</dt>
      <dd className={comum.numero}>{j.idade}</dd>
      {contrato && (
        <>
          <dt>{t('gridiron.quadro.colSalario')}</dt>
          <dd className={comum.numero}>{milhoes(j.salario)}</dd>
          <dt>{t('gridiron.gestao.contrato')}</dt>
          <dd>{t('gridiron.gestao.ateTemporada', { n: j.contratoAte })}</dd>
        </>
      )}
    </dl>
  );
};

const ANOS = [
  { valor: '1', anos: 1 },
  { valor: '2', anos: 2 },
  { valor: '3', anos: 3 },
] as const satisfies readonly { valor: string; anos: Anos }[];

/** Escolha dos anos de contrato, com o salário que ele pede em cada um. */
export const EscolhaDeAnos = ({
  legenda,
  anos,
  possiveis,
  salario,
  aoMudar,
}: {
  legenda: string;
  anos: Anos;
  possiveis: readonly Anos[];
  salario: (a: Anos) => number;
  aoMudar: (a: Anos) => void;
}) => {
  const { t } = useTranslation();
  return (
    <Escolha
      legenda={legenda}
      valor={ANOS.find((a) => a.anos === anos)?.valor ?? '1'}
      opcoes={ANOS.filter((a) => possiveis.includes(a.anos)).map((a) => ({
        valor: a.valor,
        rotulo: t('gridiron.gestao.anos', { count: a.anos, salario: milhoes(salario(a.anos)) }),
      }))}
      aoMudar={(v) => {
        const a = ANOS.find((x) => x.valor === v);
        if (a !== undefined) aoMudar(a.anos);
      }}
    />
  );
};

/** Propostas dos outros clubes por um jogador meu: um toque aceita. */
const Trocas = ({ j, aoFechar }: { j: JogadorGridiron; aoFechar: () => void }) => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const propostas = propostasDeTroca(save, j.id).slice(0, 12);
  if (propostas.length === 0)
    return (
      <p className={comum.suave}>
        {t(
          !trocasAbertas(save)
            ? 'gridiron.gestao.trocasFechadas'
            : j.importado
              ? 'gridiron.gestao.importadoNaoTroca'
              : j.lesao > 0
                ? 'gridiron.gestao.lesionadoNaoTroca'
                : 'gridiron.gestao.semPropostas',
          { n: prazoDeTroca(save, time) },
        )}
      </p>
    );
  return (
    <ul className={estilos.lista}>
      {propostas.map((p) => {
        const clube = save.times.find((x) => x.id === p.timeId);
        const ganho = Math.round(p.ganho * 10) / 10;
        return (
          <li key={p.recebe.id} className={estilos.proposta}>
            {clube !== undefined && <Capacete cores={clube.cores} tamanho={28} />}
            <div>
              <p>
                <strong>{p.recebe.nome}</strong>{' '}
                {t('gridiron.gestao.resumo', {
                  posicao: p.recebe.posicao,
                  forca: p.recebe.forca,
                  idade: p.recebe.idade,
                  salario: milhoes(p.recebe.salario),
                })}
              </p>
              <p className={comum.suave}>
                {clube?.nome} ·{' '}
                {ganho > 0
                  ? t('gridiron.gestao.timeMelhora', { n: ganho.toLocaleString('pt-BR') })
                  : ganho < 0
                    ? t('gridiron.gestao.timePiora', { n: (-ganho).toLocaleString('pt-BR') })
                    : t('gridiron.gestao.timeIgual')}
              </p>
            </div>
            <button
              type="button"
              className={comum.secundario}
              aria-label={t('gridiron.gestao.trocarPor', { nome: p.recebe.nome })}
              onClick={() => {
                definir(aceitarTroca(save, j.id, p.timeId, p.recebe.id));
                aoFechar();
              }}
            >
              {t('gridiron.gestao.trocar')}
            </button>
          </li>
        );
      })}
    </ul>
  );
};

type Painel = 'ficha' | 'renovar' | 'dispensar' | 'trocar';

/** Ficha de um jogador meu: escalar, renovar, procurar troca ou dispensar. */
export const FichaGridiron = ({
  id,
  inicio = 'ficha',
  aoFechar,
}: {
  id: string;
  inicio?: Painel;
  aoFechar: () => void;
}) => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const recusa = useRecusa();
  const [painel, setPainel] = useState<Painel>(inicio);
  const [anos, setAnos] = useState<Anos>(1);
  const j = time.elenco.find((x) => x.id === id);
  if (j === undefined) return null;
  const titular = titulares(time.elenco).some((x) => x.id === j.id);
  const permissaoRenovar = podeRenovar(save, j.id, anos);
  const permissaoDispensar = podeDispensar(save, j.id);
  const custo = custoDaDispensa(save, j);
  const ultimoAno = !j.importado && j.contratoAte <= save.ano;

  return (
    <Janela titulo={j.nome} modal aoFechar={aoFechar}>
      <div className={comum.pilha}>
        <DadosDoJogador j={j} contrato />
        {painel === 'ficha' && (
          <>
            {j.lesao > 0 && (
              <p className={comum.aviso}>{t('gridiron.quadro.lesao', { n: j.lesao })}</p>
            )}
            <p className={comum.suave}>
              {t(titular ? 'gridiron.gestao.ehTitular' : 'gridiron.gestao.ehReserva')}
              {j.idade <= JOVEM_QUE_JOGA.idade &&
                ` ${t('gridiron.gestao.jovem', { n: JOVEM_QUE_JOGA.jogos })}`}
            </p>
            <CarreiraDoJogador save={save} jogadorId={j.id} jogos={j.jogos} />
            <div className={comum.acoes}>
              <button
                type="button"
                className={comum.secundario}
                disabled={!titular && j.lesao > 0}
                onClick={() => {
                  definir(escalar(save, j.id, titular ? 'reserva' : 'titular'));
                  aoFechar();
                }}
              >
                {t(titular ? 'gridiron.gestao.porNoBanco' : 'gridiron.gestao.porNoTime')}
              </button>
              {ultimoAno && (
                <button
                  type="button"
                  className={comum.secundario}
                  onClick={() => {
                    setPainel('renovar');
                  }}
                >
                  {t('gridiron.gestao.renovar')}
                </button>
              )}
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  setPainel('trocar');
                }}
              >
                {t('gridiron.gestao.procurarTroca')}
              </button>
              <button
                type="button"
                className={comum.secundario}
                disabled={!mercadoAberto(save)}
                onClick={() => {
                  setPainel('dispensar');
                }}
              >
                {t('gridiron.gestao.dispensar')}
              </button>
            </div>
          </>
        )}
        {painel === 'renovar' && (
          <>
            <EscolhaDeAnos
              legenda={t('gridiron.gestao.renovarPor')}
              anos={anos}
              possiveis={[1, 2, 3]}
              salario={(a) => pedidoDaRenovacao(time, j, a)}
              aoMudar={setAnos}
            />
            {!permissaoRenovar.ok && <p className={comum.aviso}>{recusa(permissaoRenovar)}</p>}
            <button
              type="button"
              className={comum.principal}
              disabled={!permissaoRenovar.ok}
              onClick={() => {
                definir(renovar(save, j.id, anos));
                aoFechar();
              }}
            >
              {t('gridiron.gestao.assinar')}
            </button>
          </>
        )}
        {painel === 'dispensar' && (
          <>
            <p>
              {permissaoDispensar.ok
                ? custo === 0
                  ? t('gridiron.gestao.dispensaGratis')
                  : t('gridiron.gestao.dispensaCusta', { valor: milhoes(custo) })
                : recusa(permissaoDispensar)}
            </p>
            <button
              type="button"
              className={comum.principal}
              disabled={!permissaoDispensar.ok}
              onClick={() => {
                definir(dispensar(save, j.id));
                aoFechar();
              }}
            >
              {t('gridiron.gestao.confirmarDispensa')}
            </button>
          </>
        )}
        {painel === 'trocar' && <Trocas j={j} aoFechar={aoFechar} />}
        {painel !== 'ficha' && inicio === 'ficha' && (
          <button
            type="button"
            className={comum.voltar}
            onClick={() => {
              setPainel('ficha');
            }}
          >
            ‹ {t('gridiron.gestao.voltar')}
          </button>
        )}
      </div>
    </Janela>
  );
};
