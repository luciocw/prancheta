// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';
import { iniciarTraducao } from '../../src/i18n';
import { Abertura } from '../../src/ui/telas/abertura/Abertura';

describe('Abertura', () => {
  beforeAll(async () => {
    await iniciarTraducao();
  });

  it('mostra o logo, a assinatura e a versão', () => {
    render(
      <MemoryRouter>
        <Abertura />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('img', { name: 'Prancheta. Você escala. A rodada decide.' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Versão teste')).toBeInTheDocument();
  });
});
