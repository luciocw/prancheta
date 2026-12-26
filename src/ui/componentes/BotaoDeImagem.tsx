import { useRef, useState, useTransition, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { compartilharImagem, desenharCartao, type Cartao } from '../jogo/imagem';
import comum from './comum.module.css';

type Props = {
  cartao: Omit<Cartao, 'assinatura'>;
  /** Escudo ou capacete do time, desenhado no cartão. */
  escudo: ReactNode;
};

/** Botão que transforma a campanha numa imagem para mandar aos amigos. */
export const BotaoDeImagem = ({ cartao, escudo }: Props) => {
  const { t } = useTranslation();
  const desenho = useRef<HTMLDivElement>(null);
  const [fim, setFim] = useState<'baixada' | 'erro' | null>(null);
  const [ocupado, iniciar] = useTransition();
  const compartilhar = (): void => {
    iniciar(async () => {
      try {
        const blob = await desenharCartao(
          { ...cartao, assinatura: t('imagem.assinatura') },
          desenho.current?.querySelector('svg') ?? null,
        );
        const r = await compartilharImagem(blob, 'prancheta.png');
        setFim(r === 'baixada' ? 'baixada' : null);
      } catch {
        setFim('erro');
      }
    });
  };
  return (
    <>
      <div ref={desenho} hidden>
        {escudo}
      </div>
      <button type="button" className={comum.secundario} disabled={ocupado} onClick={compartilhar}>
        {t('imagem.compartilhar')}
      </button>
      {fim !== null && <p role="status">{t(`imagem.${fim}`)}</p>}
    </>
  );
};
