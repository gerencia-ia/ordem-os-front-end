import { apiDelete, apiGet, apiPatch } from './api';
import type {
  GetNotificacoesParams,
  NaoLidasCountResponse,
  Notificacao,
} from '@/src/types/notificacao';

export async function getNotificacoes(
  params?: GetNotificacoesParams,
): Promise<Notificacao[]> {
  const search = new URLSearchParams();

  if (typeof params?.lida === 'boolean') {
    search.set('lida', String(params.lida));
  }
  if (params?.tipo && params.tipo !== 'todos') {
    search.set('tipo', params.tipo);
  }
  if (params?.limit !== undefined) {
    search.set('limit', String(params.limit));
  }

  const query = search.toString();
  return apiGet<Notificacao[]>(
    query ? `/notificacoes?${query}` : '/notificacoes',
  );
}

export async function getNotificacaoById(
  id: number | string,
): Promise<Notificacao> {
  return apiGet<Notificacao>(`/notificacoes/${id}`);
}

export async function getNaoLidasCount(): Promise<NaoLidasCountResponse> {
  return apiGet<NaoLidasCountResponse>('/notificacoes/nao_lidas_count');
}

export async function marcarNotificacaoLida(
  id: number | string,
): Promise<Notificacao> {
  return apiPatch<Notificacao>(`/notificacoes/${id}/marcar_lida`);
}

export async function marcarTodasNotificacoesLidas(): Promise<NaoLidasCountResponse> {
  return apiPatch<NaoLidasCountResponse>('/notificacoes/marcar_todas_lidas');
}

export async function deleteNotificacao(id: number | string): Promise<void> {
  return apiDelete(`/notificacoes/${id}`);
}
