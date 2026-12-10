import { useTranslation } from 'react-i18next';
import type { Escalacao, JogadorFutebol, PosicaoFutebol } from '../../../engine/futebol/tipos';
import estilos from './Elenco.module.css';

type Props = {
  escalacao: Escalacao;
  jogadores: ReadonlyMap<string, JogadorFutebol>;
  selecionado: string | null;
  aoTocar: (id: string) => void;
};

const LINHAS: readonly PosicaoFutebol[] = ['A', 'M', 'D', 'G'];

/** Os 11 em campo, do ataque (em cima) ao goleiro. Tocar em dois troca os dois. */
export const CampoEmMiniatura = ({ escalacao, jogadores, selecionado, aoTocar }: Props) => {
  const { t } = useTranslation();
  return (
    <div className={estilos.campo} aria-label={t('elenco.campo')} role="group">
      {LINHAS.map((lugar) => (
        <div key={lugar} className={estilos.linhaDoCampo}>
          {escalacao.titulares
            .filter((x) => x.lugar === lugar)
            .map((x) => {
              const j = jogadores.get(x.jogadorId);
              if (j === undefined) return null;
              const sobrenome = j.nome.split(' ').at(-1) ?? j.nome;
              return (
                <button
                  key={x.jogadorId}
                  type="button"
                  className={estilos.peca}
                  aria-pressed={selecionado === j.id}
                  data-alerta={j.situacao.tipo !== 'disponivel'}
                  onClick={() => {
                    aoTocar(j.id);
                  }}
                >
                  <span className={estilos.pecaForca}>{j.forca}</span>
                  <span className={estilos.pecaNome}>{sobrenome}</span>
                </button>
              );
            })}
        </div>
      ))}
    </div>
  );
};
