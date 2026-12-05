import { useContext } from 'react';

import {
  NotificacoesContext,
  type NotificacoesContextValue,
} from '@/src/providers/NotificacoesProvider';

export function useNotificacoes(): NotificacoesContextValue {
  const context = useContext(NotificacoesContext);
  if (!context) {
    throw new Error(
      'useNotificacoes deve ser utilizado dentro de um NotificacoesProvider.',
    );
  }
  return context;
}
