import type { Consumer, Subscription } from '@rails/actioncable';

import { WS_CABLE_URL } from '@/src/lib/config';
import type { NotificacaoCablePayload } from '@/src/types/notificacao';

export interface ConectarNotificacoesCallbacks {
  onEvent: (payload: NotificacaoCablePayload) => void;
  onConnected?: (info: { reconnected: boolean }) => void;
  onDisconnected?: () => void;
  onRejected?: () => void;
}

export function conectarNotificacoes(
  token: string,
  callbacks: ConectarNotificacoesCallbacks,
): () => void {
  if (typeof window === 'undefined' || !token) {
    return () => {};
  }

  let cancelado = false;
  let consumer: Consumer | null = null;
  let subscription: Subscription | null = null;

  void import('@rails/actioncable')
    .then(({ createConsumer }) => {
      if (cancelado) return;

      consumer = createConsumer(
        `${WS_CABLE_URL}?token=${encodeURIComponent(token)}`,
      );

      subscription = consumer.subscriptions.create(
        { channel: 'NotificacoesChannel' },
        {
          connected(arg) {
            if (!cancelado) {
              callbacks.onConnected?.({ reconnected: Boolean(arg?.reconnected) });
            }
          },
          disconnected() {
            if (!cancelado) {
              callbacks.onDisconnected?.();
            }
          },
          rejected() {
            if (!cancelado) {
              callbacks.onRejected?.();
            }
          },
          received(data: NotificacaoCablePayload) {
            if (!cancelado && data) {
              callbacks.onEvent(data);
            }
          },
        },
      );
    })
    .catch((error) => {
      if (!cancelado) {
        console.error('Erro ao inicializar Action Cable:', error);
      }
    });

  return () => {
    cancelado = true;
    try {
      subscription?.unsubscribe();
    } catch {
      // ignora erro durante teardown
    }
    try {
      consumer?.disconnect();
    } catch {
      // ignora erro durante teardown
    }
    subscription = null;
    consumer = null;
  };
}
