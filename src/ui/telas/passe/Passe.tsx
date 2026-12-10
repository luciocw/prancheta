import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { proximoNaFila } from '../../../engine/futebol/carreira/carreira';
import { useJogo } from '../../../state/jogo';
import comum from '../../componentes/comum.module.css';
import { LinhasDeCampo } from '../../componentes/LinhasDeCampo';
import { useSave } from '../../jogo/contexto';
import estilos from './Passe.module.css';

/** Vários técnicos no mesmo aparelho: a vez passa para o próximo da fila (doc 02, seção 8). */
export const Passe = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const save = useSave();
  const definir = useJogo((s) => s.definir);
  const proximo = proximoNaFila(save);
  const tecnico = proximo === null ? undefined : save.tecnicos[proximo];
  if (proximo === null || tecnico === undefined) return <Navigate to="/rodada" replace />;
  const clube = tecnico.clubeId === null ? undefined : save.clubes[tecnico.clubeId];
  return (
    <main className={estilos.tela}>
      <LinhasDeCampo />
      <div className={estilos.conteudo}>
        <p className={comum.rotulo}>{t('passe.chamada')}</p>
        <h1 className={estilos.nome}>{tecnico.nome}</h1>
        {clube !== undefined && <p>{clube.nome}</p>}
        <p className={estilos.aviso}>{t('passe.semEspiar')}</p>
        <button
          type="button"
          className={comum.principal}
          onClick={() => {
            definir({ ...save, vez: proximo });
            void navegar('/jogo');
          }}
        >
          {t('passe.souEu', { nome: tecnico.nome })}
        </button>
      </div>
    </main>
  );
};
