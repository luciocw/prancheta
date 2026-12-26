import { describe, expect, it } from 'vitest';
import { ATALHOS_PADRAO, lerAtalhos, trocarTecla } from '../../src/state/atalhos';

describe('atalhos configuráveis', () => {
  it('a letra livre entra, e a letra com dono troca com ele', () => {
    expect(trocarTecla(ATALHOS_PADRAO, 'mesa', 'z')).toMatchObject({ mesa: 'z', tabela: 't' });
    expect(trocarTecla(ATALHOS_PADRAO, 'mesa', 't')).toMatchObject({ mesa: 't', tabela: 'q' });
  });

  it('o menu e a rodada podem usar a mesma letra', () => {
    expect(trocarTecla(ATALHOS_PADRAO, 'pular', 'm')).toMatchObject({ pular: 'm', mercado: 'm' });
  });

  it('dado estranho volta ao padrão, e letra repetida desfaz tudo', () => {
    expect(lerAtalhos(null)).toEqual(ATALHOS_PADRAO);
    expect(lerAtalhos({ mesa: '!!', clube: 'x' })).toEqual({ ...ATALHOS_PADRAO, clube: 'x' });
    expect(lerAtalhos({ mesa: 't' })).toEqual(ATALHOS_PADRAO);
  });
});
