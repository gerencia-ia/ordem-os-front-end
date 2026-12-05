'use client';

import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { obterToken } from '@/src/services/auth.service';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import {
  deleteNotificacao,
  getNaoLidasCount,
  getNotificacoes,
  marcarNotificacaoLida,
  marcarTodasNotificacoesLidas,
} from '@/src/services/notificacoes.service';
import { conectarNotificacoes } from '@/src/services/notificacoes-cable.service';
import type {
  Notificacao,
  NotificacaoCablePayload,
} from '@/src/types/notificacao';
import { obterRotaNotificacao } from '@/src/utils/notificacoes';

export interface NotificacoesContextValue {
  notificacoes: Notificacao[];
  naoLidasCount: number;
  carregando: boolean;
  erro: string | null;
  conectado: boolean;
  recarregar: (silencioso?: boolean) => Promise<void>;
  marcarComoLida: (id: number) => Promise<void>;
  marcarTodasComoLidas: () => Promise<void>;
  excluirNotificacao: (id: number) => Promise<void>;
}

export const NotificacoesContext = createContext<
  NotificacoesContextValue | undefined
>(undefined);

const LIMITE_INICIAL_POPOVER = 30;

export function NotificacoesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const routerRef = useRef(router);
  const { preferencias } = useConfiguracoes();
  const preferenciasRef = useRef(preferencias);

  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
  const [naoLidasCount, setNaoLidasCount] = useState<number>(0);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erro, setErro] = useState<string | null>(null);
  const [conectado, setConectado] = useState<boolean>(false);

  const ativoRef = useRef<boolean>(true);
  const jaConectouRef = useRef<boolean>(false);

  const recarregar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCarregando(true);
      setErro(null);
    }

    try {
      const [lista, contagem] = await Promise.all([
        getNotificacoes({ limit: LIMITE_INICIAL_POPOVER }),
        getNaoLidasCount(),
      ]);

      if (!ativoRef.current) return;

      setNotificacoes(lista);
      setNaoLidasCount(contagem.nao_lidas_count);
      setErro(null);
    } catch (error) {
      if (!ativoRef.current) return;
      if (!silencioso) {
        const mensagem =
          error instanceof Error
            ? error.message
            : 'Erro ao carregar notificações';
        setErro(mensagem);
      }
    } finally {
      if (ativoRef.current && !silencioso) {
        setCarregando(false);
      }
    }
  }, []);

  const marcarComoLida = useCallback(async (id: number) => {
    let eraNaoLida = false;
    const agora = new Date().toISOString();

    setNotificacoes((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (!item.lida) {
          eraNaoLida = true;
        }
        return {
          ...item,
          lida: true,
          lida_em: item.lida_em ?? agora,
        };
      }),
    );

    if (eraNaoLida) {
      setNaoLidasCount((prev) => Math.max(0, prev - 1));
    }

    try {
      const atualizada = await marcarNotificacaoLida(id);
      if (!ativoRef.current) return;

      setNotificacoes((prev) =>
        prev.map((item) => (item.id === id ? atualizada : item)),
      );
    } catch (error) {
      if (!ativoRef.current) return;
      if (eraNaoLida) {
        setNotificacoes((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, lida: false, lida_em: null } : item,
          ),
        );
        setNaoLidasCount((prev) => prev + 1);
      }
      const mensagem =
        error instanceof Error
          ? error.message
          : 'Erro ao marcar notificação como lida';
      toast.error(mensagem);
    }
  }, []);

  const marcarTodasComoLidas = useCallback(async () => {
    try {
      const resposta = await marcarTodasNotificacoesLidas();
      if (!ativoRef.current) return;

      const agora = new Date().toISOString();
      setNotificacoes((prev) =>
        prev.map((item) =>
          item.lida ? item : { ...item, lida: true, lida_em: agora },
        ),
      );
      setNaoLidasCount(resposta.nao_lidas_count);
    } catch (error) {
      if (!ativoRef.current) return;
      const mensagem =
        error instanceof Error
          ? error.message
          : 'Erro ao marcar todas as notificações como lidas';
      toast.error(mensagem);
    }
  }, []);

  const excluirNotificacao = useCallback(async (id: number) => {
    try {
      await deleteNotificacao(id);
      if (!ativoRef.current) return;

      let eraNaoLida = false;
      setNotificacoes((prev) => {
        const alvo = prev.find((item) => item.id === id);
        if (alvo && !alvo.lida) {
          eraNaoLida = true;
        }
        return prev.filter((item) => item.id !== id);
      });

      if (eraNaoLida) {
        setNaoLidasCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      if (!ativoRef.current) return;
      const mensagem =
        error instanceof Error ? error.message : 'Erro ao excluir notificação';
      toast.error(mensagem);
    }
  }, []);

  const marcarComoLidaRef = useRef(marcarComoLida);
  const recarregarRef = useRef(recarregar);

  useEffect(() => {
    routerRef.current = router;
    marcarComoLidaRef.current = marcarComoLida;
    recarregarRef.current = recarregar;
    preferenciasRef.current = preferencias;
  }, [router, marcarComoLida, recarregar, preferencias]);

  useEffect(() => {
    ativoRef.current = true;

    void Promise.all([
      getNotificacoes({ limit: LIMITE_INICIAL_POPOVER }),
      getNaoLidasCount(),
    ])
      .then(([lista, contagem]) => {
        if (!ativoRef.current) return;
        setNotificacoes(lista);
        setNaoLidasCount(contagem.nao_lidas_count);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (!ativoRef.current) return;
        const mensagem =
          error instanceof Error
            ? error.message
            : 'Erro ao carregar notificações';
        setErro(mensagem);
      })
      .finally(() => {
        if (ativoRef.current) {
          setCarregando(false);
        }
      });

    const token = obterToken();
    if (!token) {
      return () => {
        ativoRef.current = false;
      };
    }

    const desconectar = conectarNotificacoes(token, {
      onConnected: ({ reconnected }) => {
        if (!ativoRef.current) return;
        setConectado(true);

        if (reconnected || jaConectouRef.current) {
          void recarregarRef.current(true);
        }
        jaConectouRef.current = true;
      },
      onDisconnected: () => {
        if (!ativoRef.current) return;
        setConectado(false);
      },
      onRejected: () => {
        if (!ativoRef.current) return;
        setConectado(false);
      },
      onEvent: (payload: NotificacaoCablePayload) => {
        if (!ativoRef.current) return;

        switch (payload.evento) {
          case 'nova_notificacao': {
            const nova = payload.notificacao;
            setNotificacoes((prev) => {
              const semDuplicata = prev.filter((item) => item.id !== nova.id);
              return [nova, ...semDuplicata];
            });
            setNaoLidasCount(payload.nao_lidas_count);

            const prefs = preferenciasRef.current;
            const deveExibirToast =
              prefs.exibir_toast_tempo_real &&
              !prefs.tipos_desativados.includes(nova.tipo);

            if (deveExibirToast) {
              const rota = obterRotaNotificacao(nova);
              toast.info(nova.titulo, {
                description: nova.mensagem,
                action: rota
                  ? {
                      label: 'Abrir',
                      onClick: () => {
                        void marcarComoLidaRef.current(nova.id);
                        routerRef.current.push(rota);
                      },
                    }
                  : undefined,
              });
            }
            break;
          }
          case 'notificacao_lida': {
            const agora = new Date().toISOString();
            setNotificacoes((prev) =>
              prev.map((item) =>
                item.id === payload.notificacao_id
                  ? { ...item, lida: true, lida_em: item.lida_em ?? agora }
                  : item,
              ),
            );
            setNaoLidasCount(payload.nao_lidas_count);
            break;
          }
          case 'todas_lidas': {
            const agora = new Date().toISOString();
            setNotificacoes((prev) =>
              prev.map((item) =>
                item.lida ? item : { ...item, lida: true, lida_em: agora },
              ),
            );
            setNaoLidasCount(0);
            break;
          }
          case 'contador_atualizado': {
            setNaoLidasCount(payload.nao_lidas_count);
            break;
          }
        }
      },
    });

    return () => {
      ativoRef.current = false;
      jaConectouRef.current = false;
      setConectado(false);
      desconectar();
    };
  }, []);

  const value = useMemo<NotificacoesContextValue>(
    () => ({
      notificacoes,
      naoLidasCount,
      carregando,
      erro,
      conectado,
      recarregar,
      marcarComoLida,
      marcarTodasComoLidas,
      excluirNotificacao,
    }),
    [
      notificacoes,
      naoLidasCount,
      carregando,
      erro,
      conectado,
      recarregar,
      marcarComoLida,
      marcarTodasComoLidas,
      excluirNotificacao,
    ],
  );

  return (
    <NotificacoesContext.Provider value={value}>
      {children}
    </NotificacoesContext.Provider>
  );
}
