import { use, useState, type SubmitEvent } from 'react';
import { comEdicao } from '../../data/edicoes';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { TIMES_GRIDIRON } from '../../data/gerado/gridiron-times';
import { LIGAS_GRIDIRON, type LigaGridiron } from '../../data/tipos';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../engine/gridiron/jogo/novo';
import { useGridiron } from '../../state/gridiron';
import { lerEdicoesSalvas } from '../../state/leitura';
import { Escolha } from '../componentes/Escolha';
import comum from '../componentes/comum.module.css';
import { RespiroDoRodape, Rodape } from '../componentes/Rodape';
import estilos from '../telas/novo/NovoJogo.module.css';
import { Capacete } from './Capacete';
import proprio from './Gridiron.module.css';
import { useNomeDaLiga } from './nomes';

const sorteio = (): number => {
  const v = new Uint32Array(1);
  crypto.getRandomValues(v);
  return v[0] ?? Date.now();
};

/**
 * Carreira nova no gridiron: carreira clássica (um time sorteado da D3 brasileira) ou escolha
 * livre de qualquer time das seis ligas.
 */
export const NovoGridiron = () => {
  const { t } = useTranslation();
  const navegar = useNavigate();
  const definir = useGridiron((s) => s.definir);
  const nomeDaLiga = useNomeDaLiga();
  const edicoes = use(lerEdicoesSalvas('gridiron'));
  const [nome, setNome] = useState('');
  const [inicio, setInicio] = useState<'classica' | 'livre'>('classica');
  const [numero, setNumero] = useState(sorteio);
  const [liga, setLiga] = useState<LigaGridiron>('BR');
  const [divisao, setDivisao] = useState(3);
  const [escolhido, setEscolhido] = useState<string | null>(null);

  const d3 = timesDaCarreiraClassica().map((x) => comEdicao(x, edicoes));
  const sorteado = d3[numero % Math.max(1, d3.length)];
  const divisoes = [
    ...new Set(TIMES_GRIDIRON.filter((x) => x.liga === liga).map((x) => x.divisao)),
  ].sort((a, b) => a - b);
  const divisaoVista = divisoes.includes(divisao) ? divisao : (divisoes[0] ?? 1);
  const daDivisao = TIMES_GRIDIRON.filter((x) => x.liga === liga && x.divisao === divisaoVista).map(
    (x) => comEdicao(x, edicoes),
  );
  const timeId = inicio === 'classica' ? (sorteado?.id ?? null) : escolhido;
  const pode = nome.trim().length > 0 && timeId !== null;

  const comecar = (e: SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!pode) return;
    definir(
      novoJogoGridiron({ nomeTecnico: nome.trim(), timeId, semente: String(sorteio()), edicoes }),
    );
    void navegar('/gridiron');
  };

  return (
    <form onSubmit={comecar} className={estilos.formulario}>
      <label className={estilos.grupo}>
        <span className={comum.rotulo}>{t('novo.nomeDoTecnico')}</span>
        <input
          className={estilos.campo}
          value={nome}
          required
          maxLength={24}
          autoComplete="off"
          onChange={(e) => {
            setNome(e.target.value);
          }}
        />
      </label>
      <Escolha
        legenda={t('gridiron.novo.inicio')}
        valor={inicio}
        aoMudar={setInicio}
        opcoes={[
          { valor: 'classica', rotulo: t('gridiron.novo.classica') },
          { valor: 'livre', rotulo: t('gridiron.novo.livre') },
        ]}
      />
      {inicio === 'classica' ? (
        <>
          <p className={comum.suave}>{t('gridiron.novo.explicaClassica')}</p>
          {sorteado !== undefined && (
            <div className={`${comum.cartao} ${proprio.time}`}>
              <Capacete cores={sorteado.cores} tamanho={44} />
              <div>
                <p className={comum.rotulo}>{t('gridiron.novo.sorteado')}</p>
                <strong>{sorteado.nome}</strong>
                <p className={comum.suave}>
                  {sorteado.cidade} · {nomeDaLiga('BR', 3)}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            className={comum.secundario}
            onClick={() => {
              setNumero(numero + 1);
            }}
          >
            {t('gridiron.novo.outroSorteio')}
          </button>
        </>
      ) : (
        <>
          <p className={comum.suave}>{t('gridiron.novo.explicaLivre')}</p>
          <Escolha
            legenda={t('gridiron.novo.ligaRotulo')}
            valor={liga}
            aoMudar={(v) => {
              setLiga(v);
              setEscolhido(null);
            }}
            opcoes={LIGAS_GRIDIRON.map((l) => ({ valor: l, rotulo: t(`gridiron.liga.${l}`) }))}
          />
          {divisoes.length > 1 && (
            <Escolha
              legenda={t('gridiron.novo.divisaoRotulo')}
              valor={String(divisaoVista)}
              aoMudar={(v) => {
                setDivisao(Number(v));
                setEscolhido(null);
              }}
              opcoes={divisoes.map((n) => ({ valor: String(n), rotulo: nomeDaLiga(liga, n) }))}
            />
          )}
          <fieldset className={estilos.grupo}>
            <legend className={comum.rotulo}>{t('gridiron.novo.time')}</legend>
            <div className={proprio.times}>
              {daDivisao.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className={`${comum.secundario} ${proprio.time}`}
                  aria-pressed={escolhido === x.id}
                  onClick={() => {
                    setEscolhido(x.id);
                  }}
                >
                  <Capacete cores={x.cores} tamanho={24} />
                  {x.nome}
                </button>
              ))}
            </div>
          </fieldset>
        </>
      )}
      <RespiroDoRodape />
      <Rodape>
        <button type="submit" className={comum.principal} disabled={!pode}>
          {t('novo.comecar')}
        </button>
      </Rodape>
    </form>
  );
};
