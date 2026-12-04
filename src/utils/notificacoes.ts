import type { Notificacao, NotificacaoTipo } from '@/src/types/notificacao';

export const ROTULOS_TIPO_NOTIFICACAO: Record<NotificacaoTipo, string> = {
  os_tecnico_atribuido: 'OS atribuída',
  os_tecnico_removido: 'OS removida',
  os_concluida: 'OS concluída',
  orcamento_aprovado: 'Orçamento aprovado',
  orcamento_recusado: 'Orçamento recusado',
  orcamento_convertido: 'Orçamento convertido em OS',
};

/**
 * Resolve a rota de navegação (deep link) correspondente à notificação.
 * Para `os_tecnico_removido`, retorna `null` para não exibir o botão "Abrir"
 * nem tentar abrir uma OS à qual o técnico não possui mais acesso.
 */
export function obterRotaNotificacao(notificacao: Notificacao): string | null {
  const { tipo, dados, notificavel_type, notificavel_id } = notificacao;

  if (tipo === 'os_tecnico_removido') {
    return null;
  }

  if (
    tipo === 'os_tecnico_atribuido' ||
    tipo === 'os_concluida' ||
    tipo === 'orcamento_convertido'
  ) {
    const osId =
      dados?.ordem_servico_id ??
      (notificavel_type === 'OrdemServico' ? notificavel_id : null);
    return osId ? `/ordens/${osId}` : '/ordens';
  }

  if (tipo === 'orcamento_aprovado' || tipo === 'orcamento_recusado') {
    const orcamentoId =
      dados?.orcamento_id ??
      (notificavel_type === 'Orcamento' ? notificavel_id : null);
    return orcamentoId ? `/orcamentos/${orcamentoId}` : '/orcamentos';
  }

  return null;
}
