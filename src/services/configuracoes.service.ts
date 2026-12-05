import { ApiError, apiDelete, apiGet, apiPatch } from './api';
import { obterToken } from './auth.service';
import { API_BASE_URL } from '@/src/lib/config';
import type {
  AlterarSenhaPayload,
  AtualizarConfiguracaoSistemaPayload,
  AtualizarPerfilPayload,
  ConfiguracaoSistema,
  MeuPerfilResponse,
  PreferenciasNotificacao,
} from '@/src/types/configuracao';

export async function getConfiguracoesSistema(): Promise<ConfiguracaoSistema> {
  return apiGet<ConfiguracaoSistema>('/configuracoes');
}

export async function updateConfiguracoesSistema(
  payload: AtualizarConfiguracaoSistemaPayload,
): Promise<ConfiguracaoSistema> {
  return apiPatch<ConfiguracaoSistema>('/configuracoes', payload);
}

export async function uploadLogoSistema(
  arquivo: File,
): Promise<ConfiguracaoSistema> {
  const formData = new FormData();
  formData.append('logo', arquivo);

  const token = obterToken();
  const response = await fetch(`${API_BASE_URL}/configuracoes/logo`, {
    method: 'PATCH',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  if (!response.ok) {
    let mensagemErro = 'Erro ao enviar logo do sistema';
    let errosArray: string[] = [];

    try {
      const data = await response.json();
      if (Array.isArray(data.errors)) {
        errosArray = data.errors;
        mensagemErro = data.errors.join(', ');
      } else if (data.message || data.error) {
        const msg = data.message || data.error;
        errosArray = [msg];
        mensagemErro = msg;
      }
    } catch {
      // mantém mensagem padrão
    }

    throw new ApiError(mensagemErro, response.status, errosArray);
  }

  return response.json();
}

export async function removerLogoSistema(): Promise<ConfiguracaoSistema> {
  return apiDelete<ConfiguracaoSistema>('/configuracoes/logo');
}

export async function getMeuPerfil(): Promise<MeuPerfilResponse> {
  return apiGet<MeuPerfilResponse>('/me');
}

export async function updateMeuPerfil(
  payload: AtualizarPerfilPayload,
): Promise<MeuPerfilResponse> {
  return apiPatch<MeuPerfilResponse>('/me', payload);
}

export async function alterarMinhaSenha(
  payload: AlterarSenhaPayload,
): Promise<{ message: string }> {
  return apiPatch<{ message: string }>('/me/senha', payload);
}

export async function updateMinhasPreferencias(
  preferencias: PreferenciasNotificacao,
): Promise<{ preferencias_notificacao: PreferenciasNotificacao }> {
  return apiPatch<{ preferencias_notificacao: PreferenciasNotificacao }>(
    '/me/preferencias',
    { preferencias_notificacao: preferencias },
  );
}
