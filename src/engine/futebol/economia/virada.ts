import { Rng } from '../../core/rng';
import { melhorEscalacao } from '../escalacao';
import { criarJogador, PLANO_ELENCO, POSICOES, XI_REFERENCIA } from '../geracao';
import {
  faixaDaDivisao,
  faixaDoClube,
  nivelDaDivisao,
  semanasDaTemporada,
} from '../mundo/piramide';
import type { ClubeFutebol, Noticia, Piramide, SaveFutebol } from '../jogo/tipos';
import type { JogadorFutebol, PosicaoFutebol } from '../tipos';
import { forcaPelaOrdem, salarioPedido } from '../valores';
import { capacidadePeloPrestigio, lancarAvulso } from './financas';
import { ehHumano } from './mercado';
import { ECONOMIA, premioDoCampeao } from './parametros';
import { devolverEmprestados } from './emprestimos';
import { garotosDaBase } from './base';
import { fecharSemanas } from './semana';

/** Classificação final de cada divisão, já com quem sobe e quem cai. */
export type Classificacao = {
  piramide: Piramide;
  divisao: number;
  ordem: string[];
  sobem: string[];
};

/** Variação de Força por idade (doc 02, seção 2, "Evolução"). */
export const evoluir = (rng: Rng, j: JogadorFutebol, titular: boolean): number => {
  if (j.idade <= 21) return rng.inteiro(1, 4) + (titular && rng.chance(0.5) ? 1 : 0);
  if (j.idade <= 23) return rng.inteiro(0, 3);
  if (j.idade <= 27) return rng.inteiro(-1, 2);
  if (j.idade <= 30) return rng.inteiro(-2, 1);
  if (j.idade <= 33) return rng.inteiro(-3, 0);
  return rng.inteiro(-5, -1);
};

export const aposenta = (rng: Rng, idade: number): boolean =>
  idade >= 40 || (idade >= 35 && rng.chance(0.25));

/** Custo da próxima ampliação: blocos de 10% (mínimo de mil lugares), $1.500 × (1 + capacidade/40 mil) por lugar. */
export const proximaAmpliacao = (capacidade: number): { lugares: number; custo: number } | null => {
  const lugares = Math.round(
    Math.min(ECONOMIA.capacidadeMaxima - capacidade, Math.max(1000, capacidade * 0.1)),
  );
  if (lugares <= 0) return null;
  return {
    lugares,
    custo: Math.round(lugares * ECONOMIA.obraCustoPorLugar * (1 + capacidade / 40_000)),
  };
};

/** Estrutura sobe com o aporte, em proporção à receita anual, até +4. */
export const estruturaComAporte = (
  estrutura: number,
  aporte: number,
  receitaAnual: number,
): number =>
  Math.min(ECONOMIA.estruturaMaxima, estrutura + (2 * aporte) / Math.max(1, receitaAnual));

/**
 * Fim de temporada da economia (doc 02, seção 6): contas até a última semana e prêmios,
 * prestígio, destino do caixa excedente (IA), evolução, aposentadoria, juvenis e contratos.
 * Recebe as divisões novas já com acesso e rebaixamento aplicados.
 */
export const viradaEconomica = (
  save: SaveFutebol,
  classificacao: readonly Classificacao[],
  novaDivisao: ReadonlyMap<string, number>,
): SaveFutebol => {
  const rng = new Rng(save.rng).derivar(`virada:${save.temporada}`);
  const escala = save.duracao === 'curta' ? 0.5 : 1;
  const premios = new Map<string, { premios: number }>();
  for (const c of classificacao) {
    const n = c.ordem.length;
    c.ordem.forEach((id, i) => {
      let premio =
        premioDoCampeao(nivelDaDivisao(save.modo, c.piramide, c.divisao)) *
        (1 - (0.85 * i) / Math.max(1, n - 1));
      if (c.sobem.includes(id))
        premio +=
          premioDoCampeao(nivelDaDivisao(save.modo, c.piramide, c.divisao - 1)) *
          ECONOMIA.bonusAcesso;
      premios.set(id, { premios: Math.round(premio * escala) });
    });
  }
  const contas = fecharSemanas(save, semanasDaTemporada(save.modo, save.duracao), premios);
  const pago = devolverEmprestados(contas);
  const clubes: Record<string, ClubeFutebol> = {};
  const jogadores: Record<string, JogadorFutebol> = { ...pago.jogadores };
  const noticias: Noticia[] = [];
  const peneiras: SaveFutebol['peneiras'] = {};
  let contador = pago.contador;
  const metadeDosJogos =
    Math.max(1, ...Object.values(pago.competicoes).map((l) => l.rodadas.length)) / 2;

  for (const c of classificacao) {
    const faixa = faixaDaDivisao(c.piramide, c.divisao);
    c.ordem.forEach((id, i) => {
      const clube = pago.clubes[id];
      if (clube === undefined) return;
      const desempenho = forcaPelaOrdem(i, c.ordem.length, faixa[0], faixa[1]);
      let prestigio =
        (1 - ECONOMIA.prestigioVelocidade) * clube.prestigio +
        ECONOMIA.prestigioVelocidade * desempenho;
      const divisao = novaDivisao.get(id) ?? clube.divisao;
      if (divisao < clube.divisao) {
        const piso = faixaDaDivisao(c.piramide, divisao)[0];
        prestigio = Math.max(prestigio, piso + ECONOMIA.prestigioAcesso);
      }
      clubes[id] = { ...clube, prestigio, divisao };
    });
  }

  for (const [id, c0] of Object.entries(pago.clubes)) {
    let c = clubes[id] ?? c0;
    const humano = ehHumano(pago, c);
    let f = c.financas;
    // Destino do caixa excedente: a IA amplia o estádio e investe em estrutura.
    const excedente = f.saldo - ECONOMIA.reservaDeCaixa * f.receitaNaTemporada;
    if (!humano && excedente > 0) {
      let sobra = excedente;
      const alvo = Math.min(ECONOMIA.capacidadeMaxima, capacidadePeloPrestigio(c.prestigio) * 1.25);
      while (f.capacidade < alvo) {
        const obra = proximaAmpliacao(f.capacidade);
        if (obra === null || obra.custo > sobra) break;
        const lugares = Math.min(obra.lugares, Math.round(alvo - f.capacidade));
        f = { ...lancarAvulso(f, { obras: -obra.custo }), capacidade: f.capacidade + lugares };
        sobra -= obra.custo;
      }
      const aporte = sobra * ECONOMIA.estruturaFracao;
      f = lancarAvulso(f, { estrutura: -Math.round(aporte) });
      f = {
        ...f,
        estrutura: estruturaComAporte(
          f.estrutura * ECONOMIA.estruturaPerda,
          aporte,
          f.receitaNaTemporada,
        ),
      };
    } else if (!(humano && f.investiuNaTemporada)) {
      f = { ...f, estrutura: f.estrutura * ECONOMIA.estruturaPerda };
    }
    f = {
      ...f,
      saldoNoInicio: f.saldo,
      receitaNaTemporada: 0,
      investiuNaTemporada: false,
      semanasNoVermelho: f.saldo < 0 ? f.semanasNoVermelho : 0,
    };

    // Evolução, aposentadoria e contratos.
    const elenco: string[] = [];
    for (const jid of c.elenco) {
      const j = jogadores[jid];
      if (j === undefined) continue;
      const forca = Math.max(1, Math.min(99, j.forca + evoluir(rng, j, j.jogos >= metadeDosJogos)));
      const idade = j.idade + 1;
      if (aposenta(rng, idade)) {
        Reflect.deleteProperty(jogadores, jid);
        if (humano)
          noticias.push({
            tecnicoId: c.tecnicoId,
            chave: 'fim_de_temporada.aposentadoria',
            vars: { jogador: j.nome },
            para: '/jogo',
          });
        continue;
      }
      const venceu = j.contratoAte < save.temporada + 1;
      if (humano && venceu) {
        Reflect.deleteProperty(jogadores, jid);
        noticias.push({
          tecnicoId: c.tecnicoId,
          chave: 'recado.saiu_de_graca',
          vars: { jogador: j.nome },
          para: '/jogo',
        });
        continue;
      }
      if (humano && save.emprestimos[jid] === id)
        noticias.push({
          tecnicoId: c.tecnicoId,
          chave: 'recado.voltou',
          vars: { jogador: j.nome, jogos: j.jogos, forca },
          para: `/jogo/jogador/${jid}`,
        });
      jogadores[jid] = {
        ...j,
        forca,
        idade,
        aVenda: humano ? j.aVenda : null,
        salario: humano ? j.salario : Math.round(salarioPedido(forca)),
        contratoAte: !humano && venceu ? save.temporada + rng.inteiro(1, 3) : j.contratoAte,
      };
      elenco.push(jid);
    }

    // Juvenis e reposição mínima por posição.
    const faixa = faixaDoClube(save, c);
    const alvo = ((faixa[0] + faixa[1]) / 2) * 0.5 + c.prestigio * 0.5;
    const novo = (posicao: PosicaoFutebol, forca: number, idade: number): JogadorFutebol => {
      contador += 1;
      const j = criarJogador({
        rng,
        id: `j${contador}`,
        pais: c.pais,
        posicao,
        forca,
        idade,
        temporada: save.temporada + 1,
        apelidos: new Set(),
      });
      const comContrato = { ...j, contratoAte: save.temporada + 3 };
      jogadores[j.id] = comContrato;
      elenco.push(j.id);
      return comContrato;
    };
    const contar = (p: PosicaoFutebol): number =>
      elenco.filter((x) => jogadores[x]?.posicao === p).length;
    if (humano)
      // O técnico escolhe na peneira; até lá os garotos não contam no elenco.
      peneiras[id] = garotosDaBase(
        rng,
        { ...c, financas: f },
        elenco.map((x) => jogadores[x]).filter((j): j is JogadorFutebol => j !== undefined),
        alvo,
        save.temporada + 1,
        () => {
          contador += 1;
          return `j${String(contador)}`;
        },
      );
    for (let k = 0; !humano && k < ECONOMIA.juvenis; k++) {
      const falta = POSICOES.reduce((a, b) =>
        PLANO_ELENCO[b] - contar(b) > PLANO_ELENCO[a] - contar(a) ? b : a,
      );
      novo(
        falta,
        rng.gauss(alvo - ECONOMIA.juvenilAbaixo + f.estrutura, ECONOMIA.juvenilDesvio),
        rng.inteiro(17, 19),
      );
    }
    for (const p of POSICOES) {
      while (contar(p) < XI_REFERENCIA[p] + 1) novo(p, rng.gauss(alvo - 8, 3), rng.inteiro(22, 29));
    }
    // A IA não renova com os veteranos mais fracos quando o elenco passa de 28.
    while (!humano && elenco.length > ECONOMIA.elencoMaximoIA + 2) {
      const js = elenco
        .map((x) => jogadores[x])
        .filter((j): j is JogadorFutebol => j !== undefined);
      const veteranos = js.filter((j) => j.idade >= 29);
      const alvo = (veteranos.length > 0 ? veteranos : js).reduce<JogadorFutebol | undefined>(
        (a, j) => (a === undefined || j.forca < a.forca ? j : a),
        undefined,
      );
      if (alvo === undefined) break;
      elenco.splice(elenco.indexOf(alvo.id), 1);
      Reflect.deleteProperty(jogadores, alvo.id);
    }
    const minimo = humano ? ECONOMIA.elencoMinimo : ECONOMIA.elencoMinimoIA;
    while (elenco.length < minimo)
      novo(rng.escolher(['D', 'D', 'M', 'M', 'A']), rng.gauss(alvo - 8, 3), rng.inteiro(22, 29));

    c = { ...c, elenco, financas: f };
    if (c.escalacao !== null) {
      const ids = new Set(elenco);
      const intacta = [
        ...c.escalacao.titulares.map((t) => t.jogadorId),
        ...c.escalacao.banco,
      ].every((x) => ids.has(x));
      if (!intacta) {
        const js = elenco
          .map((x) => jogadores[x])
          .filter((j): j is JogadorFutebol => j !== undefined);
        c = { ...c, escalacao: melhorEscalacao(js, c.escalacao.formacao, c.escalacao.postura) };
      }
    }
    clubes[id] = c;
  }

  return {
    ...pago,
    clubes,
    jogadores,
    contador,
    semanaPaga: 0,
    mercado: [],
    propostas: [],
    peneiras,
    clausulas: Object.fromEntries(
      Object.entries(pago.clausulas).filter(([id]) => jogadores[id] !== undefined),
    ),
    noticias,
  };
};
