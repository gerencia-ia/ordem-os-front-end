'use client';

import { useContext } from 'react';
import {
  ConfiguracoesContext,
  type ConfiguracoesContextValue,
} from '@/src/providers/ConfiguracoesProvider';

export function useConfiguracoes(): ConfiguracoesContextValue {
  const ctx = useContext(ConfiguracoesContext);
  if (!ctx) {
    throw new Error(
      'useConfiguracoes deve ser utilizado dentro de ConfiguracoesProvider',
    );
  }
  return ctx;
}
