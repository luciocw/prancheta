import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import interfacePtBr from './pt-BR/interface.json';
import textosPtBr from './pt-BR/textos.json';

export const recursos = {
  'pt-BR': { interface: interfacePtBr, textos: textosPtBr },
} as const;

export const iniciarTraducao = async (): Promise<void> => {
  await i18next.use(initReactI18next).init({
    lng: 'pt-BR',
    fallbackLng: 'pt-BR',
    defaultNS: 'interface',
    ns: ['interface', 'textos'],
    resources: recursos,
    interpolation: { escapeValue: false },
    returnNull: false,
  });
};
