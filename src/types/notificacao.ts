export type NotificacaoTipo =
  | 'os_tecnico_atribuido'
  | 'os_tecnico_removido'
  | 'os_concluida'
  | 'orcamento_aprovado'
  | 'orcamento_recusado'
  | 'orcamento_convertido';

export interface NotificacaoAtor {
  id: number;
  nome: string;
}

export interface NotificacaoDados {
  ordem_servico_id?: number;
  numero_ordem?: string;
  orcamento_id?: number;
  numero_orcamento?: string;
}

export interface Notificacao {
  id: number;
  tipo: NotificacaoTipo;
  titulo: string;
  mensagem: string;
  lida: boolean;
  lida_em: string | null;
  notificavel_type: 'OrdemServico' | 'Orcamento' | null;
  notificavel_id: number | null;
  dados: NotificacaoDados;
  ator: NotificacaoAtor | null;
  created_at: string;
  updated_at: string;
}

export type NotificacaoCablePayload =
  | {
      evento: 'nova_notificacao';
      notificacao: Notificacao;
      nao_lidas_count: number;
    }
  | {
      evento: 'notificacao_lida';
      notificacao_id: number;
      nao_lidas_count: number;
    }
  | {
      evento: 'todas_lidas';
      nao_lidas_count: 0;
    }
  | {
      evento: 'contador_atualizado';
      nao_lidas_count: number;
    };

export interface GetNotificacoesParams {
  lida?: boolean;
  tipo?: NotificacaoTipo | 'todos';
  limit?: number;
}

export interface NaoLidasCountResponse {
  nao_lidas_count: number;
}
