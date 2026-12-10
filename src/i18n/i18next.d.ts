import 'i18next';
import type { recursos } from './index';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'interface';
    resources: (typeof recursos)['pt-BR'];
  }
}
