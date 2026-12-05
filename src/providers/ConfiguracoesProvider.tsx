'use client';

import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  getConfiguracoesSistema,
  getMeuPerfil,
} from '@/src/services/configuracoes.service';
import { salvarUsuario } from '@/src/services/auth.service';
import {
  CONFIGURACAO_SISTEMA_FALLBACK,
  PREFERENCIAS_NOTIFICACAO_FALLBACK,
  type ConfiguracaoSistema,
  type MeuPerfilResponse,
  type PreferenciasNotificacao,
} from '@/src/types/configuracao';

export interface ConfiguracoesContextValue {
  configuracoes: ConfiguracaoSistema;
  preferencias: PreferenciasNotificacao;
  meuPerfil: MeuPerfilResponse | null;
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
  atualizarConfiguracoesLocal: (novaConfig: ConfiguracaoSistema) => void;
  atualizarPreferenciasLocal: (novasPrefs: PreferenciasNotificacao) => void;
  atualizarPerfilLocal: (novoPerfil: MeuPerfilResponse) => void;
}

export const ConfiguracoesContext = createContext<
  ConfiguracoesContextValue | undefined
>(undefined);

const CORES_VALIDAS = new Set([
  'azul_petroleo',
  'azul_royal',
  'esmeralda',
  'indigo',
  'terracota',
  'grafite',
]);

export function ConfiguracoesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [configuracoes, setConfiguracoes] = useState<ConfiguracaoSistema>(
    CONFIGURACAO_SISTEMA_FALLBACK,
  );
  const [preferencias, setPreferencias] = useState<PreferenciasNotificacao>(
    PREFERENCIAS_NOTIFICACAO_FALLBACK,
  );
  const [meuPerfil, setMeuPerfil] = useState<MeuPerfilResponse | null>(null);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erro, setErro] = useState<string | null>(null);

  const ativoRef = useRef<boolean>(true);

  const aplicarCorGlobal = useCallback((cor?: string | null) => {
    if (typeof document === 'undefined') return;
    const corNormalizada = cor && CORES_VALIDAS.has(cor) ? cor : 'azul_petroleo';
    document.documentElement.dataset.temaCor = corNormalizada;
  }, []);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);

    try {
      const [configRes, perfilRes] = await Promise.allSettled([
        getConfiguracoesSistema(),
        getMeuPerfil(),
      ]);

      if (!ativoRef.current) return;

      if (configRes.status === 'fulfilled') {
        setConfiguracoes(configRes.value);
        aplicarCorGlobal(configRes.value.aparencia_cor_primaria);
      }

      if (perfilRes.status === 'fulfilled') {
        setMeuPerfil(perfilRes.value);
        setPreferencias(
          perfilRes.value.preferencias_notificacao ??
            PREFERENCIAS_NOTIFICACAO_FALLBACK,
        );
        salvarUsuario({
          id: perfilRes.value.id,
          nome: perfilRes.value.nome,
          email: perfilRes.value.email,
          cpf: perfilRes.value.cpf,
          telefone: perfilRes.value.telefone,
          role_id: perfilRes.value.role_id,
          role: perfilRes.value.role,
        });
      }

      if (
        configRes.status === 'rejected' &&
        perfilRes.status === 'rejected'
      ) {
        const msg =
          configRes.reason instanceof Error
            ? configRes.reason.message
            : 'Erro ao carregar configurações';
        setErro(msg);
      }
    } finally {
      if (ativoRef.current) {
        setCarregando(false);
      }
    }
  }, [aplicarCorGlobal]);

  useEffect(() => {
    ativoRef.current = true;

    void Promise.allSettled([getConfiguracoesSistema(), getMeuPerfil()])
      .then(([configRes, perfilRes]) => {
        if (!ativoRef.current) return;

        if (configRes.status === 'fulfilled') {
          setConfiguracoes(configRes.value);
          aplicarCorGlobal(configRes.value.aparencia_cor_primaria);
        }

        if (perfilRes.status === 'fulfilled') {
          setMeuPerfil(perfilRes.value);
          setPreferencias(
            perfilRes.value.preferencias_notificacao ??
              PREFERENCIAS_NOTIFICACAO_FALLBACK,
          );
          salvarUsuario({
            id: perfilRes.value.id,
            nome: perfilRes.value.nome,
            email: perfilRes.value.email,
            cpf: perfilRes.value.cpf,
            telefone: perfilRes.value.telefone,
            role_id: perfilRes.value.role_id,
            role: perfilRes.value.role,
          });
        }

        if (
          configRes.status === 'rejected' &&
          perfilRes.status === 'rejected'
        ) {
          const msg =
            configRes.reason instanceof Error
              ? configRes.reason.message
              : 'Erro ao carregar configurações';
          setErro(msg);
        }
      })
      .finally(() => {
        if (ativoRef.current) {
          setCarregando(false);
        }
      });

    return () => {
      ativoRef.current = false;
    };
  }, [aplicarCorGlobal]);

  const atualizarConfiguracoesLocal = useCallback(
    (novaConfig: ConfiguracaoSistema) => {
      setConfiguracoes(novaConfig);
      aplicarCorGlobal(novaConfig.aparencia_cor_primaria);
    },
    [aplicarCorGlobal],
  );

  const atualizarPreferenciasLocal = useCallback(
    (novasPrefs: PreferenciasNotificacao) => {
      setPreferencias(novasPrefs);
      setMeuPerfil((prev) =>
        prev ? { ...prev, preferencias_notificacao: novasPrefs } : prev,
      );
    },
    [],
  );

  const atualizarPerfilLocal = useCallback((novoPerfil: MeuPerfilResponse) => {
    setMeuPerfil(novoPerfil);
    if (novoPerfil.preferencias_notificacao) {
      setPreferencias(novoPerfil.preferencias_notificacao);
    }
    salvarUsuario({
      id: novoPerfil.id,
      nome: novoPerfil.nome,
      email: novoPerfil.email,
      cpf: novoPerfil.cpf,
      telefone: novoPerfil.telefone,
      role_id: novoPerfil.role_id,
      role: novoPerfil.role,
    });
  }, []);

  const value = useMemo<ConfiguracoesContextValue>(
    () => ({
      configuracoes,
      preferencias,
      meuPerfil,
      carregando,
      erro,
      recarregar,
      atualizarConfiguracoesLocal,
      atualizarPreferenciasLocal,
      atualizarPerfilLocal,
    }),
    [
      configuracoes,
      preferencias,
      meuPerfil,
      carregando,
      erro,
      recarregar,
      atualizarConfiguracoesLocal,
      atualizarPreferenciasLocal,
      atualizarPerfilLocal,
    ],
  );

  return (
    <ConfiguracoesContext.Provider value={value}>
      {children}
    </ConfiguracoesContext.Provider>
  );
}
