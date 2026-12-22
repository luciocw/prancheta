/**
 * Efeito do leilão nas finanças: a mesma temporada da Série D com e sem leilão.
 * Rodar com `npx tsx prototipos/leilao/medir.ts [carreiras] [conduta]`.
 */
import { Rng } from '../../src/engine/core/rng';
import { folhaDoClube } from '../../src/engine/futebol/economia/semana';
import { melhorEscalacao } from '../../src/engine/futebol/escalacao';
import { forcaDoTime } from '../../src/engine/futebol/geracao';
import { definirEscalacao } from '../../src/engine/futebol/jogo/acoes';
import {
  clubeDoTecnico,
  elencoDe,
  ligaDoClube,
  posicaoNaTabela,
  tabelaDaLiga,
} from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import type { ClubeFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import {
  abrirVaga,
  andar,
  cobrir,
  DISPUTA_NOVA,
  entregar,
  impedimento,
  lanceMinimo,
  lotesDaRodada,
  piorTitular,
} from './leilao';

/** Até quanto o técnico paga (vezes o salário normal) e se dispensa alguém a cada reforço. */
const CONDUTAS = {
  'sem leilão': null,
  'só assiste': { teto: 0, troca: false },
  troca: { teto: 1, troca: true },
  gastador: { teto: 1.5, troca: false },
} as const;
type Conduta = { teto: number; troca: boolean };

const leiloar = (
  save: SaveFutebol,
  conduta: Conduta,
  conta: { comprados: number; vendidos: number; razao: number },
): SaveFutebol => {
  let s = save;
  const inicial = clubeDoTecnico(s, ID_HUMANO);
  if (inicial === undefined) return s;
  lotesDaRodada(s, inicial).forEach((lote, i) => {
    const eu = clubeDoTecnico(s, ID_HUMANO);
    if (eu === undefined) return;
    const rng = new Rng(s.rng).derivar(`medir:${s.temporada}:${s.dataAtual}:${String(i)}`);
    const serve = lote.jogador.forca > piorTitular(s, eu, lote.jogador.posicao);
    const teto = serve ? lote.pedido * conduta.teto : 0;
    let d = DISPUTA_NOVA;
    while (d.batidas < 3) {
      const minimo = lanceMinimo(lote, d);
      if (d.lider !== eu.id && minimo <= teto && impedimento(eu, minimo) === null)
        d = cobrir(lote, d, eu.id, minimo);
      d = andar(lote, d, rng);
    }
    const r = entregar(s, lote, d);
    if (r === null) return;
    s = d.lider === eu.id && conduta.troca ? abrirVaga(r.save, eu.id, r.jogador) : r.save;
    conta.vendidos += 1;
    conta.razao += d.lance / lote.pedido;
    if (d.lider === eu.id) conta.comprados += 1;
  });
  return s;
};

const carreiras = Number(process.argv[2] ?? 12);
for (const [nome, limite] of Object.entries(CONDUTAS)) {
  if (process.argv[3] !== undefined && process.argv[3] !== nome) continue;
  const conta = { comprados: 0, vendidos: 0, razao: 0 };
  const soma = {
    caixa: 0,
    inicio: 0,
    folha: 0,
    posicao: 0,
    forca: 0,
    vermelho: 0,
    rivais: 0,
    forcaRivais: 0,
  };
  let n = 0;
  for (let k = 0; k < carreiras; k++) {
    let s = novoJogo({
      semente: 100 + k,
      tecnicos: [{ nome: 'T', inicio: { tipo: 'sorteio' } }],
      modo: { tipo: 'mundo', pais: 'BR' },
      duracao: 'completa',
    });
    soma.inicio += clubeDoTecnico(s, ID_HUMANO)?.financas.saldo ?? 0;
    let ultimo: { s: SaveFutebol; c: ClubeFutebol } | null = null;
    while (s.situacao === 'emAndamento') {
      const eu = clubeDoTecnico(s, ID_HUMANO);
      if (eu === undefined) break; // demitido
      s = definirEscalacao(s, eu.id, melhorEscalacao(elencoDe(s, eu), '4-4-2', 'equilibrada'));
      s = simularDataInteira(s);
      if (limite !== null && s.situacao === 'emAndamento') s = leiloar(s, limite, conta);
      const c = clubeDoTecnico(s, ID_HUMANO);
      if (c !== undefined) ultimo = { s, c };
      if ((c?.financas.saldo ?? 0) < 0) soma.vermelho += 1;
    }
    const liga = ultimo === null ? undefined : ligaDoClube(ultimo.s, ultimo.c);
    if (ultimo === null || liga === undefined) continue;
    n += 1;
    const { s: fim, c } = ultimo;
    soma.caixa += c.financas.saldo;
    soma.folha += folhaDoClube(fim, c);
    soma.forca += forcaDoTime(elencoDe(fim, c));
    soma.posicao += posicaoNaTabela(tabelaDaLiga(fim, liga), c.id);
    const outros = liga.clubes.flatMap((id) => (id === c.id ? [] : [fim.clubes[id]]));
    soma.forcaRivais +=
      outros.reduce((x, o) => x + (o === undefined ? 0 : forcaDoTime(elencoDe(fim, o))), 0) /
      outros.length;
    soma.rivais +=
      outros.reduce((x, o) => x + (o === undefined ? 0 : o.financas.saldo), 0) / outros.length;
  }
  const media = (v: number): number => Math.round(v / Math.max(1, n));
  console.log(
    [
      nome.padEnd(11),
      `caixa ${String(media(soma.inicio))} -> ${String(media(soma.caixa))}`,
      `folha ${String(media(soma.folha))}`,
      `Força ${(soma.forca / n).toFixed(1)}`,
      `posição ${(soma.posicao / n).toFixed(1)}`,
      `datas no vermelho ${(soma.vermelho / n).toFixed(1)}`,
      `comprados ${(conta.comprados / n).toFixed(1)}`,
      `vendidos ${(conta.vendidos / n).toFixed(1)}`,
      `preço ${(conta.razao / Math.max(1, conta.vendidos)).toFixed(2)}x`,
      `Força dos rivais ${(soma.forcaRivais / n).toFixed(1)}`,
      `caixa dos rivais ${String(media(soma.rivais))}`,
      `carreiras ${String(n)}`,
    ].join(' | '),
  );
}
