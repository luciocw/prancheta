import { gerarNome, sortearNacionalidade } from '../core/nomes';
import type { Rng } from '../core/rng';
import type { Disciplina, PaisOrigem } from '../core/tipos';
import type { JogadorFutebol, PosicaoFutebol } from './tipos';
import { salarioPedido } from './valores';

/** Elenco inicial: 22 jogadores (doc 02, seção 2). */
export const PLANO_ELENCO: Readonly<Record<PosicaoFutebol, number>> = { G: 3, D: 7, M: 7, A: 5 };
/** Titulares de referência (4-4-2) para medir a Força média do time. */
export const XI_REFERENCIA: Readonly<Record<PosicaoFutebol, number>> = { G: 1, D: 4, M: 4, A: 2 };
export const POSICOES: readonly PosicaoFutebol[] = ['G', 'D', 'M', 'A'];

export const limitarForca = (f: number): number => Math.max(1, Math.min(99, Math.round(f)));

const sortearDisciplina = (rng: Rng): Disciplina => {
  const x = rng.proximo();
  return x < 0.2 ? 'calmo' : x < 0.8 ? 'normal' : 'esquentado';
};

export type NovoJogador = {
  rng: Rng;
  id: string;
  pais: PaisOrigem;
  posicao: PosicaoFutebol;
  forca: number;
  idade: number;
  temporada: number;
  apelidos: Set<string>;
};

export const criarJogador = (p: NovoJogador): JogadorFutebol => {
  const nacionalidade = sortearNacionalidade(p.rng, p.pais);
  const forca = limitarForca(p.forca);
  return {
    id: p.id,
    esporte: 'futebol',
    nome: gerarNome(p.rng, nacionalidade, p.apelidos),
    nacionalidade,
    idade: p.idade,
    posicao: p.posicao,
    forca,
    condicao: 100,
    moral: 'normal',
    disciplina: sortearDisciplina(p.rng),
    salario: Math.round(salarioPedido(forca)),
    contratoAte: p.temporada + p.rng.inteiro(0, 3),
    situacao: { tipo: 'disponivel' },
    amarelos: 0,
    aVenda: null,
    deLeilao: false,
    jogos: 0,
    gols: 0,
  };
};

/** Força média do melhor XI de referência (4-4-2), só pela Força. */
export const forcaDoTime = (elenco: readonly JogadorFutebol[]): number => {
  let soma = 0;
  let n = 0;
  for (const pos of POSICOES) {
    const melhores = elenco
      .filter((j) => j.posicao === pos)
      .map((j) => j.forca)
      .sort((a, b) => b - a)
      .slice(0, XI_REFERENCIA[pos]);
    for (const f of melhores) soma += f;
    n += melhores.length;
  }
  return n === 0 ? 0 : soma / n;
};

export type NovoElenco = {
  rng: Rng;
  pais: PaisOrigem;
  forcaAlvo: number;
  temporada: number;
  novoId: () => string;
};

/**
 * Elenco de 22 em volta da Força média do clube: titulares perto da média (desvio 3,5),
 * reservas 7 pontos abaixo, jovens um pouco mais fracos, uma ou duas estrelas até 8 acima.
 * No fim, o XI de referência é deslocado para bater a média pedida.
 */
export const gerarElenco = (p: NovoElenco): JogadorFutebol[] => {
  const { rng } = p;
  const brutos: { posicao: PosicaoFutebol; forca: number; idade: number }[] = [];
  for (const posicao of POSICOES) {
    for (let k = 0; k < PLANO_ELENCO[posicao]; k++) {
      const idade = rng.inteiro(18, 34);
      const base = p.forcaAlvo - (k < XI_REFERENCIA[posicao] ? 0 : 7);
      brutos.push({ posicao, idade, forca: rng.gauss(base, 3.5) - Math.max(0, 22 - idade) * 1.5 });
    }
  }
  const estrelas = rng.inteiro(1, 2);
  for (let e = 0; e < estrelas; e++) {
    const titulares = brutos.filter((b) => b.posicao !== 'G');
    const alvo = rng.escolher(titulares);
    alvo.forca = Math.max(alvo.forca, p.forcaAlvo + rng.inteiro(4, 8));
  }
  const apelidos = new Set<string>();
  let elenco = brutos.map((b) =>
    criarJogador({ rng, id: p.novoId(), pais: p.pais, temporada: p.temporada, apelidos, ...b }),
  );
  for (let ajuste = 0; ajuste < 3; ajuste++) {
    const desvio = p.forcaAlvo - forcaDoTime(elenco);
    if (Math.abs(desvio) < 0.3) break;
    elenco = elenco.map((j) => {
      const forca = limitarForca(j.forca + desvio);
      return { ...j, forca, salario: Math.round(salarioPedido(forca)) };
    });
  }
  return elenco;
};
