import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { definirEscalacao } from '../../../engine/futebol/jogo/acoes';
import {
  elencoDe,
  forcaDoClube,
  ligaDoClube,
  objetivoDoClube,
  posicaoNaTabela,
  proximoJogo,
  tabelaDaLiga,
  ultimosResultados,
} from '../../../engine/futebol/jogo/consultas';
import { ehClassico } from '../../../engine/futebol/rivais';
import { restamNoLeilao } from '../../../engine/futebol/economia/leilao';
import { escalacaoValida } from '../../../engine/futebol/jogo/rodada';
import {
  disponivel,
  grupoNaEscalacao,
  MAX_BANCO,
  melhorEscalacao,
  reorganizarFormacao,
  trocarNaEscalacao,
} from '../../../engine/futebol/escalacao';
import {
  FORMACOES,
  POSTURAS,
  type Escalacao,
  type Formacao,
  type JogadorFutebol,
} from '../../../engine/futebol/tipos';
import { frase } from '../../../i18n/frases';
import { useJogo } from '../../../state/jogo';
import { Bolinhas } from '../../componentes/Bolinhas';
import comum from '../../componentes/comum.module.css';
import { useDicas } from '../../../state/dicas';
import { DicaDoAuxiliar } from '../../componentes/DicaDoAuxiliar';
import { Faixa } from '../../componentes/Faixa';
import { TabelaLiga } from '../../componentes/TabelaLiga';
import { linhasComNomes } from '../../jogo/apoio';
import { useMeuJogo } from '../../jogo/contexto';
import { dinheiro, pessoas } from '../../jogo/dinheiro';
import { manchete } from '../../jogo/manchete';
import { useNomeDaCompeticao } from '../../jogo/NomeDaCompeticao';
import { useNomeDaDivisao } from '../../jogo/NomeDaDivisao';
import { CampoEmMiniatura } from './CampoEmMiniatura';
import estilos from './Mesa.module.css';
import { useRecados } from './recados';

const ehFormacao = (v: string): v is Formacao => FORMACOES.some((f) => f === v);

/** Abaixo disto, o cansaço já pesa: hora de falar em rodar o elenco. */
const CONDICAO_BAIXA = 75;

const ORDEM = { G: 0, D: 1, M: 2, A: 3 } as const;

/** Mesa única (doc 06): manchete, recados, próximo jogo, tática e o elenco inteiro numa tela. */
export const Mesa = () => {
  const { t } = useTranslation();
  const meu = useMeuJogo();
  const { save, clube, tecnico, liga } = meu;
  const recados = useRecados(meu);
  const noLeilao = restamNoLeilao(save, tecnico.id);
  const verNovas = useJogo((s) => s.verNovas);
  const novas = useJogo((s) => s.novas).filter((n) => n.tecnicoId === tecnico.id);
  const elenco = elencoDe(save, clube);
  // Uma dica por vez, quando o assunto aparece no jogo (a primeira semana tem as próprias).
  const lidas = useDicas((d) => d.lidas);
  const proximo = proximoJogo(save, clube.id);
  const cansado = clube.escalacao?.titulares.some(
    (x) => (save.jogadores[x.jogadorId]?.condicao ?? 100) < CONDICAO_BAIXA,
  );
  const dica =
    cansado === true && !lidas.includes('condicao')
      ? 'condicao'
      : proximo !== null && ehClassico(proximo.mandante, proximo.visitante)
        ? 'classico'
        : null;
  const folha = elenco.reduce((soma, j) => soma + j.salario, 0);

  return (
    <div className={estilos.mesa}>
      <div className={estilos.painel}>
        <section aria-label={t('mesa.manchete')}>
          <h2 className={estilos.manchete}>
            {manchete(meu, (pro, contra) => t('mesa.placar', { pro, contra }))}
          </h2>
        </section>
        {save.desafio !== null && (
          <p className={comum.rotulo}>{t('desafio.naMesa.futebol', { semana: save.desafio })}</p>
        )}
        {novas.length > 0 && (
          <Link
            to="/jogo/historia"
            className={`${estilos.recado} ${estilos.leilao}`}
            onClick={verNovas}
          >
            <span aria-hidden="true">★</span>
            <span>
              {t('recordes.nova', {
                nomes: novas.map((n) => t(`conquistas.futebol.${n.conquista}.nome`)).join(', '),
              })}
            </span>
            <span aria-hidden="true">›</span>
          </Link>
        )}
        {noLeilao > 0 && (
          <Link to="/jogo/leilao" className={`${estilos.recado} ${estilos.leilao}`}>
            <span aria-hidden="true">$</span>
            <span>{t('leilao.aviso', { count: noLeilao })}</span>
            <span aria-hidden="true">›</span>
          </Link>
        )}
        {save.peneiras[clube.id] !== undefined && (
          <Link to="/jogo/base" className={`${estilos.recado} ${estilos.leilao}`}>
            <span aria-hidden="true">✎</span>
            <span>{t('base.aviso')}</span>
            <span aria-hidden="true">›</span>
          </Link>
        )}
        {recados.length > 0 && (
          <ul className={estilos.recados} aria-label={t('mesa.recados')}>
            {recados.slice(0, 3).map((r) => (
              <li key={r.texto}>
                <Link to={r.para} className={estilos.recado} onClick={r.aoTocar}>
                  <span aria-hidden="true">{r.icone}</span>
                  <span>{r.texto}</span>
                  <span aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {dica !== null && <DicaDoAuxiliar dica={dica} temporada={save.temporada} />}
        <ProximoJogo />
        <Tatica />
      </div>

      <Relacao />

      <section className={estilos.clube} aria-label={t('mesa.clube')}>
        <dl className={estilos.dados}>
          <dt>{t('mesa.tecnico')}</dt>
          <dd>{tecnico.nome}</dd>
          <dt>{t('mesa.temporada')}</dt>
          <dd className={comum.numero}>{save.temporada}</dd>
          <dt>{t('mesa.ultimos')}</dt>
          <dd>
            <Bolinhas resultados={ultimosResultados(save, clube.id)} />
          </dd>
          <dt>{t('mesa.folha')}</dt>
          <dd className={comum.numero}>{t('mesa.porSemana', { valor: dinheiro(folha) })}</dd>
          <dt>{t('mesa.confianca')}</dt>
          <dd className={comum.numero}>
            {t('mesa.deCem', { n: Math.round(clube.diretoria.confianca) })}
          </dd>
          <dt>{t('mesa.estadio')}</dt>
          <dd className={comum.numero}>
            {t('mesa.lugares', { n: pessoas(clube.financas.capacidade) })}
          </dd>
        </dl>
        <p className={estilos.objetivo}>{t(`objetivo.${objetivoDoClube(save, clube)}`)}</p>
        <div className={estilos.classificacao}>
          <TabelaLiga
            compacta
            linhas={linhasComNomes(save, tabelaDaLiga(save, liga))}
            sobem={liga.sobem}
            caem={liga.caem}
            destaque={clube.id}
          />
        </div>
      </section>
    </div>
  );
};

/** O adversário na cor dele e o que orienta a postura: Força, posição e estilo do técnico. */
const ProximoJogo = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const nomeDaCompeticao = useNomeDaCompeticao();
  const nomeDaDivisao = useNomeDaDivisao();
  const jogo = proximoJogo(save, clube.id);
  const rival =
    jogo === null
      ? undefined
      : save.clubes[jogo.mandante === clube.id ? jogo.visitante : jogo.mandante];
  if (jogo === null || rival === undefined)
    return <p className={comum.suave}>{t('mesa.semProximo')}</p>;
  // O adversário de copa pode ser de outra divisão ou de outro país: a posição é na liga dele.
  const ligaDele = ligaDoClube(save, rival);
  const estilo = save.tecnicos[rival.tecnicoId]?.estilo;
  const mando =
    jogo.copa?.neutro === true ? 'neutro' : jogo.mandante === clube.id ? 'emCasa' : 'fora';
  return (
    <section className={estilos.jogo} aria-label={t('mesa.proximoJogo')}>
      <Faixa time={rival} tamanho="media" />
      <strong>
        {t(`mesa.${mando}`)}
        {ehClassico(clube.id, rival.id) && ` · ${t('mesa.classico')}`}
      </strong>
      <p>
        {nomeDaCompeticao(save, jogo.competicaoId, jogo.rodada)}
        {ligaDele !== undefined &&
          ` · ${t(ligaDele.id === jogo.competicaoId ? 'mesa.lugar' : 'mesa.lugarDele', {
            n: posicaoNaTabela(tabelaDaLiga(save, ligaDele), rival.id),
            divisao: nomeDaDivisao(ligaDele.piramide, ligaDele.divisao),
          })}`}
      </p>
      <p>
        {t('mesa.comparacao', {
          dele: Math.round(forcaDoClube(save, rival)),
          minha: Math.round(forcaDoClube(save, clube)),
        })}
        {estilo !== undefined &&
          ` · ${frase(`estilo_tecnico.${estilo.postura}`, '0')} ${estilo.formacao}`}
      </p>
      <Bolinhas resultados={ultimosResultados(save, rival.id)} />
    </section>
  );
};

/** A escalação em vigor (ou a melhor, antes da primeira escolha) e como gravá-la. */
const useEscalacao = () => {
  const { save, clube } = useMeuJogo();
  const definir = useJogo((s) => s.definir);
  const elenco = elencoDe(save, clube);
  return {
    elenco,
    escalacao: clube.escalacao ?? melhorEscalacao(elenco, '4-4-2', 'equilibrada'),
    mudar: (e: Escalacao): void => {
      definir(definirEscalacao(save, clube.id, e));
    },
  };
};

const Tatica = () => {
  const { t } = useTranslation();
  const { elenco, escalacao, mudar } = useEscalacao();
  return (
    <div className={estilos.tatica}>
      <select
        className={comum.secundario}
        aria-label={t('elenco.formacao')}
        value={escalacao.formacao}
        onChange={(e) => {
          const v = e.target.value;
          if (ehFormacao(v)) mudar(reorganizarFormacao(elenco, escalacao, v));
        }}
      >
        {FORMACOES.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>
      <div role="group" aria-label={t('elenco.postura')} className={estilos.posturas}>
        {POSTURAS.map((p) => (
          <button
            key={p}
            type="button"
            className={comum.secundario}
            aria-pressed={escalacao.postura === p}
            onClick={() => {
              mudar({ ...escalacao, postura: p });
            }}
          >
            {t(`postura.${p}`)}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`${comum.secundario} ${estilos.melhor}`}
        onClick={() => {
          mudar(melhorEscalacao(elenco, escalacao.formacao, escalacao.postura));
        }}
      >
        {t('botao.melhorEscalacao')}
      </button>
    </div>
  );
};

/** O elenco inteiro: titulares nas cores do clube, banco e fora da lista em papel. */
const Relacao = () => {
  const { t } = useTranslation();
  const { save, clube } = useMeuJogo();
  const { elenco, escalacao, mudar } = useEscalacao();
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const porId = new Map(elenco.map((j) => [j.id, j]));

  const tocar = (id: string): void => {
    if (selecionado === null) {
      setSelecionado(id);
      return;
    }
    const nova = trocarNaEscalacao(escalacao, selecionado, id);
    // Mandar alguém de "fora" para o banco cheio não cabe: a troca só vale entre os dois.
    if (nova.banco.length <= MAX_BANCO) mudar(nova);
    setSelecionado(null);
  };

  const indisponiveis = escalacao.titulares
    .map((x) => porId.get(x.jogadorId))
    .filter((j): j is JogadorFutebol => j !== undefined && !disponivel(j));
  const fora = elenco
    .filter((j) => grupoNaEscalacao(escalacao, j.id) === 'fora')
    .sort((a, b) => ORDEM[a.posicao] - ORDEM[b.posicao] || b.forca - a.forca);

  const linha = (id: string, lugar?: JogadorFutebol['posicao']) => {
    const j = porId.get(id);
    if (j === undefined) return null;
    const tipo = !disponivel(j) ? estilos.ausente : lugar === undefined ? '' : estilos.titular;
    return (
      <li key={id} className={`${estilos.linha} ${tipo ?? ''}`} data-marcado={selecionado === id}>
        <button
          type="button"
          className={estilos.jogador}
          aria-pressed={selecionado === id}
          onClick={() => {
            tocar(id);
          }}
        >
          <span className={estilos.posicao}>{t(`posicao.${lugar ?? j.posicao}`)}</span>
          <span className={estilos.nome}>
            {j.nome}
            <small>
              {lugar !== undefined &&
                lugar !== j.posicao &&
                ` ${t('elenco.foraDePosicao', { posicao: t(`posicao.${j.posicao}`) })}`}
              {j.situacao.tipo === 'lesionado' &&
                ` ✚ ${t('elenco.lesionado', { n: j.situacao.semanas })}`}
              {j.situacao.tipo === 'suspenso' && ` ▮ ${t('elenco.suspenso')}`}
              {j.amarelos % 3 === 2 && ` ${t('elenco.pendurado')}`}
            </small>
          </span>
          <span className={estilos.num}>{j.nacionalidade}</span>
          <span className={`${estilos.num} ${estilos.largo}`}>{j.idade}</span>
          <span
            className={estilos.num}
            aria-label={t('elenco.condicao', { valor: Math.round(j.condicao) })}
          >
            {Math.round(j.condicao)}%
          </span>
          <span className={`${estilos.num} ${estilos.forca}`}>{j.forca}</span>
          <span className={estilos.num}>{dinheiro(j.salario)}</span>
          <span className={`${estilos.num} ${estilos.largo}`}>{j.gols}</span>
        </button>
        <Link
          to={`/jogo/jogador/${id}`}
          className={estilos.abrirFicha}
          aria-label={t('ficha.abrir', { nome: j.nome })}
        >
          {j.aVenda !== null ? '$' : '›'}
        </Link>
      </li>
    );
  };

  return (
    <section className={estilos.elenco} aria-label={t('elenco.titulo')}>
      <div className={estilos.cabecalho} aria-hidden="true">
        <span />
        <span>{t('elenco.titulares')}</span>
        <span>{t('mesa.colNac')}</span>
        <span className={estilos.largo}>{t('mesa.colIdade')}</span>
        <span>{t('mesa.colFisico')}</span>
        <span>{t('mesa.colForca')}</span>
        <span>{t('mesa.colSalario')}</span>
        <span className={estilos.largo}>{t('mesa.colGols')}</span>
      </div>
      {!escalacaoValida(save, clube, escalacao) && (
        <p role="alert" className={estilos.alerta}>
          {indisponiveis.length > 0
            ? t('elenco.avisoIndisponiveis', { nomes: indisponiveis.map((j) => j.nome).join(', ') })
            : t('elenco.avisoIncompleta')}
        </p>
      )}
      <ul className={estilos.lista} aria-label={t('elenco.titulares')}>
        {escalacao.titulares.map((x) => linha(x.jogadorId, x.lugar))}
      </ul>
      <h2 className={estilos.divisa}>
        {t('elenco.banco', { n: escalacao.banco.length, max: MAX_BANCO })}
      </h2>
      <ul className={estilos.lista}>{escalacao.banco.map((id) => linha(id))}</ul>
      <h2 className={estilos.divisa}>{t('elenco.fora')}</h2>
      {fora.length === 0 ? (
        <p className={estilos.dica}>{t('elenco.ninguemFora')}</p>
      ) : (
        <ul className={estilos.lista}>{fora.map((j) => linha(j.id))}</ul>
      )}
      <p className={estilos.dica}>
        {selecionado === null ? t('elenco.dicaTroca') : t('elenco.dicaTrocaSegundo')}
      </p>
      <details className={estilos.verCampo}>
        <summary>{t('elenco.verCampo')}</summary>
        <CampoEmMiniatura
          escalacao={escalacao}
          jogadores={porId}
          selecionado={selecionado}
          aoTocar={tocar}
        />
      </details>
    </section>
  );
};
