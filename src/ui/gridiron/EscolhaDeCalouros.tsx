import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { pedirRelatorio, podePedirRelatorio, relatorios } from '../../engine/gridiron/jogo/caixa';
import {
  comecarDraft,
  daVez,
  escolherNoDraft,
  faixaDe,
  necessidades,
  POSICOES_DE_CALOURO,
} from '../../engine/gridiron/jogo/escolhas';
import type { Candidato } from '../../engine/gridiron/jogo/tipos';
import type { CalouroEscolhido } from '../../engine/gridiron/entressafra';
import { useGridiron } from '../../state/gridiron';
import { calcular as noMotor } from '../../worker/motor';
import { BotaoDeAvancar } from '../componentes/BotaoDeAvancar';
import { useCalculoGridiron } from '../jogo/useCalculo';
import comum from '../componentes/comum.module.css';
import { RespiroDoRodape, Rodape } from '../componentes/Rodape';
import fim from '../telas/fim/FimDeTemporada.module.css';
import { useMeuGridiron } from './contexto';
import estilos from './EscolhaDeCalouros.module.css';
import gestao from './Gestao.module.css';
import { milhoes } from './nomes';
import quadro from './Quadro.module.css';
import { MinhasEscolhas, TrocaDeEscolhas } from './TrocaDeEscolhas';

const textoDaFaixa = (centro: number, margem: number): string =>
  faixaDe(centro, margem).map(String).join('–');

const ListaDeCandidatos = ({
  candidatos,
  marcados,
  aoTocar,
}: {
  candidatos: readonly Candidato[];
  marcados: readonly string[];
  aoTocar: (id: string) => void;
}) => {
  const { t } = useTranslation();
  return (
    <table className={`${quadro.elenco} ${gestao.tocavel}`}>
      <thead>
        <tr>
          <th scope="col">{t('gridiron.quadro.colPos')}</th>
          <th scope="col">{t('gridiron.quadro.colNome')}</th>
          <th scope="col" className={quadro.num}>
            {t('gridiron.quadro.colIdade')}
          </th>
          <th scope="col" className={quadro.num}>
            {t('gridiron.escolhas.colFaixa')}
          </th>
        </tr>
      </thead>
      <tbody>
        {candidatos.map(({ jogador: j, centro, margem }) => {
          const marcado = marcados.includes(j.id);
          return (
            <tr key={j.id} className={marcado ? estilos.marcado : undefined}>
              <td>{j.posicao}</td>
              <td>
                <button
                  type="button"
                  className={gestao.nome}
                  aria-pressed={marcado}
                  onClick={() => {
                    aoTocar(j.id);
                  }}
                >
                  {marcado && <span aria-hidden="true">✓ </span>}
                  {j.nome}
                </button>
              </td>
              <td className={quadro.num}>{j.idade}</td>
              <td className={quadro.num}>{textoDaFaixa(centro, margem)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

/** Draft da Liga Nacional, peneira ou dispensados: o técnico escolhe os calouros. */
export const EscolhaDeCalouros = ({ aoConcluir }: { aoConcluir: () => void }) => {
  const { t } = useTranslation();
  const { save, time } = useMeuGridiron();
  const definir = useGridiron((s) => s.definir);
  const [marcados, setMarcados] = useState<readonly string[]>([]);
  const [posicao, setPosicao] = useState('');
  const [trocando, setTrocando] = useState(false);
  const { ocupado, calcular } = useCalculoGridiron();
  const escolha = save.entressafra?.escolha;
  if (escolha === null || escolha === undefined) return null;

  const { tipo, vagas, candidatos, ultimas } = escolha;
  const draft = tipo === 'draft';
  const vez = daVez(save);
  const meus = save.relatorio?.escolhidos ?? [];
  const cheio = !draft && marcados.length >= vagas;
  const acabou = draft && vez === null;
  // Antes do primeiro "Começar", dá para trocar escolhas com calma.
  const esperando = draft && vez !== null && vez.timeId !== time.id;

  const tocar = (id: string): void => {
    if (marcados.includes(id)) setMarcados(marcados.filter((x) => x !== id));
    else if (draft) setMarcados([id]);
    else if (!cheio) setMarcados([...marcados, id]);
  };
  const concluir = (ids: readonly string[] | null): void => {
    calcular(
      () =>
        noMotor(
          (m) => m.concluirEscolhas(save, ids),
          (aqui) => aqui.concluirEscolhas(save, ids),
        ),
      aoConcluir,
    );
  };
  // O relatório vale para o último nome tocado.
  const ultimoMarcado = marcados.at(-1);
  const relatorio = relatorios(save);
  const alvo = candidatos.find((c) => c.jogador.id === marcados[0]);

  return (
    <main className={`${fim.tela} ${estilos.tela}`}>
      {trocando && (
        <TrocaDeEscolhas
          aoFechar={() => {
            setTrocando(false);
            setMarcados([]);
          }}
        />
      )}
      <h1 className={comum.titulo}>{t(`gridiron.escolhas.titulo.${tipo}`)}</h1>
      <div className={estilos.vez}>
        <strong className={comum.numero}>
          {acabou
            ? t('gridiron.escolhas.acabou')
            : vez === null
              ? t('gridiron.escolhas.marcados', { n: marcados.length, total: vagas })
              : esperando
                ? t('gridiron.escolhas.antes')
                : t('gridiron.escolhas.vez', { rodada: vez.rodada, n: vez.slot })}
        </strong>
        <span>{t('gridiron.escolhas.precisa', { posicoes: necessidades(time).join(' · ') })}</span>
      </div>
      {esperando && <MinhasEscolhas />}
      {draft && meus.length > 0 && (
        <p>
          {t('gridiron.escolhas.meus', {
            nomes: meus.map((e) => `${e.nome} (${e.posicao})`).join(', '),
          })}
        </p>
      )}
      {ultimas.length > 0 && (
        <p className={comum.suave}>
          {t('gridiron.escolhas.ultimas', {
            nomes: ultimas
              .slice(-4)
              .map((u) => `${u.nome} (${u.posicao})`)
              .join(', '),
          })}
        </p>
      )}
      {!acabou && (
        <>
          {meus.length === 0 && (
            <p className={comum.suave}>{t(`gridiron.escolhas.explica.${tipo}`, { n: vagas })}</p>
          )}
          <div className={estilos.acoes}>
            {draft && (
              <label className={comum.campo}>
                <span className={comum.rotulo}>{t('gridiron.gestao.posicao')}</span>
                <select
                  value={posicao}
                  onChange={(e) => {
                    setPosicao(e.target.value);
                    setMarcados([]);
                  }}
                >
                  <option value="">{t('gridiron.gestao.todas')}</option>
                  {POSICOES_DE_CALOURO.map((p) => (
                    <option key={p} value={p}>
                      {p} · {t(`gridiron.gestao.posicoes.${p}`)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              className={comum.secundario}
              disabled={ocupado}
              onClick={() => {
                concluir(null);
              }}
            >
              {t(draft ? 'gridiron.escolhas.auxiliarTermina' : 'gridiron.escolhas.auxiliar')}
            </button>
            {draft && (
              <button
                type="button"
                className={comum.secundario}
                onClick={() => {
                  setTrocando(true);
                }}
              >
                {t('gridiron.escolhas.trocarEscolha')}
              </button>
            )}
            <button
              type="button"
              className={comum.secundario}
              disabled={ultimoMarcado === undefined || !podePedirRelatorio(save, ultimoMarcado)}
              onClick={() => {
                if (ultimoMarcado !== undefined) definir(pedirRelatorio(save, ultimoMarcado));
              }}
            >
              {t('gridiron.escolhas.relatorio', { valor: milhoes(relatorio.custo) })}
            </button>
          </div>
          <p className={comum.suave}>
            {t('gridiron.escolhas.relatorios', { count: relatorio.restam })}
          </p>
          <ListaDeCandidatos
            candidatos={candidatos.filter((c) => posicao === '' || c.jogador.posicao === posicao)}
            marcados={marcados}
            aoTocar={tocar}
          />
        </>
      )}
      <RespiroDoRodape />
      <Rodape>
        {acabou ? (
          <BotaoDeAvancar
            ocupado={ocupado}
            aguarde="escolhas"
            aoTocar={() => {
              concluir(null);
            }}
          >
            {t('gridiron.escolhas.verCalouros')}
          </BotaoDeAvancar>
        ) : esperando ? (
          <button
            type="button"
            className={comum.principal}
            onClick={() => {
              definir(comecarDraft(save));
              setMarcados([]);
            }}
          >
            {t('gridiron.escolhas.comecar')}
          </button>
        ) : draft ? (
          <button
            type="button"
            className={comum.principal}
            disabled={alvo === undefined}
            onClick={() => {
              if (alvo === undefined) return;
              definir(escolherNoDraft(save, alvo.jogador.id));
              setMarcados([]);
              window.scrollTo(0, 0);
            }}
          >
            {alvo === undefined
              ? t('gridiron.escolhas.toque')
              : t('gridiron.escolhas.escolher', { nome: alvo.jogador.nome })}
          </button>
        ) : (
          <BotaoDeAvancar
            ocupado={ocupado}
            aguarde="escolhas"
            aoTocar={() => {
              concluir(marcados);
            }}
          >
            {marcados.length === 0
              ? t('gridiron.escolhas.ninguem')
              : t('gridiron.escolhas.ficarCom', { count: marcados.length })}
          </BotaoDeAvancar>
        )}
      </Rodape>
    </main>
  );
};

/** Os escolhidos com a Força de verdade ao lado da faixa do olheiro. */
export const CalourosRevelados = ({ escolhidos }: { escolhidos: readonly CalouroEscolhido[] }) => {
  const { t } = useTranslation();
  return (
    <table className={quadro.elenco}>
      <thead>
        <tr>
          <th scope="col">{t('gridiron.quadro.colPos')}</th>
          <th scope="col">{t('gridiron.quadro.colNome')}</th>
          <th scope="col" className={quadro.num}>
            {t('gridiron.escolhas.colFaixa')}
          </th>
          <th scope="col" className={quadro.num}>
            {t('gridiron.quadro.colForca')}
          </th>
        </tr>
      </thead>
      <tbody>
        {escolhidos.map((e) => (
          <tr key={`${String(e.rodada)}-${e.nome}`}>
            <td>{e.posicao}</td>
            <td>{e.nome}</td>
            <td className={quadro.num}>{textoDaFaixa(e.centro, e.margem)}</td>
            <td className={`${quadro.num} ${e.forca > e.centro ? gestao.ganho : ''}`}>{e.forca}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
