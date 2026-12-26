import { CORES_UNIFORME, type CorUniforme } from '../../data/paleta';

export type Cartao = {
  titulo: string;
  nome: string;
  cores: readonly [CorUniforme, CorUniforme];
  linhas: readonly string[];
  numeros: readonly { rotulo: string; valor: string }[];
  assinatura: string;
};

const LARGURA = 1080;
const ALTURA = 1350;
const MARGEM = 90;

/** O escudo da tela vira imagem: o SVG vai sozinho, então leva o próprio tamanho e a própria fonte. */
const comoImagem = async (svg: SVGElement, largura: number): Promise<HTMLImageElement> => {
  const copia = svg.cloneNode(true);
  if (!(copia instanceof SVGElement)) throw new Error('escudo inválido');
  const caixa = svg.getAttribute('viewBox')?.split(' ').map(Number) ?? [0, 0, 100, 100];
  copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copia.setAttribute('width', String(largura));
  copia.setAttribute('height', String((largura * (caixa[3] ?? 100)) / (caixa[2] ?? 100)));
  copia.setAttribute('font-family', 'Arial Narrow, Arial, sans-serif');
  copia.setAttribute('font-weight', '800');
  const imagem = new Image();
  imagem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}`;
  await imagem.decode();
  return imagem;
};

/** Desenha o cartão da campanha (doc 05, seção 7), com as cores e as fontes da marca. */
export const desenharCartao = async (cartao: Cartao, escudo: SVGElement | null): Promise<Blob> => {
  const tela = document.createElement('canvas');
  tela.width = LARGURA;
  tela.height = ALTURA;
  const c = tela.getContext('2d');
  if (c === null) throw new Error('sem canvas');
  const raiz = getComputedStyle(document.documentElement);
  const token = (nome: string): string => raiz.getPropertyValue(nome).trim();
  const fonte = (peso: number, tamanho: number, familia: string): string =>
    `${String(peso)} ${String(tamanho)}px ${token(familia)}`;
  await Promise.all([
    document.fonts.load(fonte(800, 80, '--fonte-titulo')),
    document.fonts.load(fonte(700, 60, '--fonte-numero')),
    document.fonts.load(fonte(400, 40, '--fonte-texto')),
  ]);

  /** Texto numa linha só: encolhe até caber. */
  const escrever = (
    texto: string,
    x: number,
    y: number,
    o: { peso: number; tamanho: number; familia: string; cor: string; largura: number },
  ): void => {
    let tamanho = o.tamanho;
    c.font = fonte(o.peso, tamanho, o.familia);
    while (tamanho > 20 && c.measureText(texto).width > o.largura) {
      tamanho -= 2;
      c.font = fonte(o.peso, tamanho, o.familia);
    }
    c.fillStyle = o.cor;
    c.fillText(texto, x, y);
  };
  const inteira = LARGURA - 2 * MARGEM;
  const papel = token('--papel');

  // Fundo de gramado, com as listras do corte e a faixa do clube no alto.
  c.fillStyle = token('--gramado-escuro');
  c.fillRect(0, 0, LARGURA, ALTURA);
  c.fillStyle = token('--gramado');
  for (let y = 0; y < ALTURA; y += 270) c.fillRect(0, y, LARGURA, 135);
  c.fillStyle = CORES_UNIFORME[cartao.cores[0]];
  c.fillRect(0, 0, LARGURA, 28);
  c.fillStyle = CORES_UNIFORME[cartao.cores[1]];
  c.fillRect(0, 28, LARGURA, 14);

  c.textAlign = 'center';
  const meio = LARGURA / 2;
  const titulo = { peso: 800, familia: '--fonte-titulo', cor: papel, largura: inteira };
  escrever(cartao.titulo, meio, 130, { ...titulo, tamanho: 48 });
  if (escudo !== null) {
    const imagem = await comoImagem(escudo, 300);
    c.drawImage(imagem, meio - 150, 180 + (300 - imagem.height) / 2, 300, imagem.height);
  }
  escrever(cartao.nome, meio, 580, { ...titulo, tamanho: 96 });
  cartao.linhas.slice(0, 4).forEach((linha, i) => {
    escrever(linha, meio, 650 + i * 58, {
      peso: 400,
      tamanho: 42,
      familia: '--fonte-texto',
      cor: papel,
      largura: inteira,
    });
  });

  // Números em quadros, de dois em dois.
  const largura = (inteira - 30) / 2;
  cartao.numeros.slice(0, 4).forEach((n, i) => {
    const x = MARGEM + (i % 2) * (largura + 30);
    const y = 890 + Math.floor(i / 2) * 180;
    c.fillStyle = papel;
    c.fillRect(x, y, largura, 155);
    const centro = x + largura / 2;
    escrever(n.valor, centro, y + 82, {
      peso: 700,
      tamanho: 70,
      familia: '--fonte-numero',
      cor: token('--tinta'),
      largura: largura - 30,
    });
    escrever(n.rotulo, centro, y + 130, {
      peso: 600,
      tamanho: 34,
      familia: '--fonte-titulo',
      cor: token('--tinta-suave'),
      largura: largura - 30,
    });
  });
  escrever(cartao.assinatura, meio, ALTURA - 40, { ...titulo, tamanho: 38 });

  return new Promise((resolver, rejeitar) => {
    tela.toBlob((blob) => {
      if (blob === null) rejeitar(new Error('imagem vazia'));
      else resolver(blob);
    }, 'image/png');
  });
};

/** Abre o menu de compartilhar do aparelho; onde ele não aceita imagem, baixa o arquivo. */
export const compartilharImagem = async (
  blob: Blob,
  nome: string,
): Promise<'compartilhada' | 'baixada' | 'cancelada'> => {
  const arquivo = new File([blob], nome, { type: 'image/png' });
  const dados = { files: [arquivo] };
  if (typeof navigator.canShare === 'function' && navigator.canShare(dados)) {
    try {
      await navigator.share(dados);
      return 'compartilhada';
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === 'AbortError') return 'cancelada';
      // O aparelho recusou: baixa a imagem.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
  return 'baixada';
};
