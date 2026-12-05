'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/src/components/Ui/button';
import { StatusBadge, PrioridadeBadge } from '@/src/components/Ui/status-badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/src/components/Ui/alert-dialog';
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  PlayCircle,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  ORDEM_STATUS_ID,
  resolverStatusIdPorNome,
  type OrdemServico,
  type Status,
} from '@/src/types/ordem';

interface DetalheCabecalhoProps {
  ordem: OrdemServico;
  statusList: Status[];
  onStatusChange: (novoStatusId: number) => void | Promise<void>;
  onIniciarAtendimento: () => void | Promise<void>;
  onFinalizarAtendimento: () => void;
  acaoLoading: boolean;
  podeAlterarStatus: boolean;
}

export function DetalheCabecalho({
  ordem,
  statusList,
  onStatusChange,
  onIniciarAtendimento,
  onFinalizarAtendimento,
  acaoLoading,
  podeAlterarStatus,
}: DetalheCabecalhoProps) {
  const router = useRouter();
  const [confirmacaoPendente, setConfirmacaoPendente] = useState<{
    destinoId: number;
    titulo: string;
    descricao: string;
    destrutivo?: boolean;
  } | null>(null);

  const statusIdAtual = Number(
    ordem.status?.id || ordem.status_id || ORDEM_STATUS_ID.NAO_INICIADA,
  );
  const statusNomeAtual =
    ordem.status?.nome || ordem.status_descricao || 'Não iniciada';
  const prioridadeNomeAtual =
    ordem.prioridade?.descricao || ordem.prioridade_descricao || 'Normal';

  const emAtendimento = statusIdAtual === 2 || statusIdAtual === 6;
  const concluido = statusIdAtual === ORDEM_STATUS_ID.CONCLUIDA;
  const cancelado = statusIdAtual === ORDEM_STATUS_ID.CANCELADA;

  const statusNaoIniciadaId = resolverStatusIdPorNome(
    statusList,
    'nao_iniciada',
  );
  const statusCanceladaId = resolverStatusIdPorNome(statusList, 'cancelada');

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.back()}
          aria-label="Voltar"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              OS #{ordem.id}
            </h1>
            {ordem.numero_ordem && (
              <span className="text-sm text-muted-foreground font-mono">
                ({ordem.numero_ordem})
              </span>
            )}
            <PrioridadeBadge prioridade={prioridadeNomeAtual} />
          </div>
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={statusNomeAtual} />
          </div>
        </div>
      </div>

      {/* Ações e Fluxo de Status */}
      <div className="flex flex-wrap items-center gap-2">
        {concluido ? (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 rounded-md text-sm font-medium">
            <CheckCircle className="size-4" />
            <span>Atendimento Concluído</span>
          </div>
        ) : cancelado ? (
          <>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-destructive/10 text-destructive rounded-md text-sm font-medium">
              <XCircle className="size-4" />
              <span>Ordem Cancelada</span>
            </div>
            {podeAlterarStatus && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setConfirmacaoPendente({
                    destinoId: statusNaoIniciadaId,
                    titulo: 'Reabrir Ordem de Serviço',
                    descricao:
                      'A ordem de serviço voltará para o status "Não iniciada". Deseja continuar?',
                  })
                }
                disabled={acaoLoading}
                className="gap-1.5"
              >
                <RotateCcw className="size-4" />
                <span>Reabrir OS</span>
              </Button>
            )}
          </>
        ) : emAtendimento ? (
          <>
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200 rounded-md text-sm font-medium">
              <Clock className="size-4 animate-pulse" />
              <span>Em Atendimento</span>
            </div>

            <Button
              variant="success"
              onClick={onFinalizarAtendimento}
              disabled={acaoLoading}
              className="gap-2"
              size="sm"
            >
              <CheckCircle className="size-4" />
              <span>Finalizar Atendimento</span>
            </Button>

            {podeAlterarStatus && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setConfirmacaoPendente({
                      destinoId: statusNaoIniciadaId,
                      titulo: 'Voltar para Não Iniciada',
                      descricao:
                        'A ordem de serviço voltará para o status "Não iniciada". Deseja continuar?',
                    })
                  }
                  disabled={acaoLoading}
                  className="gap-1.5"
                >
                  <RotateCcw className="size-4" />
                  <span className="hidden sm:inline">Não Iniciada</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setConfirmacaoPendente({
                      destinoId: statusCanceladaId,
                      titulo: 'Cancelar Ordem de Serviço',
                      descricao:
                        'Tem certeza que deseja cancelar esta ordem de serviço? Você poderá reabri-la posteriormente.',
                      destrutivo: true,
                    })
                  }
                  disabled={acaoLoading}
                  className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <XCircle className="size-4" />
                  <span>Cancelar OS</span>
                </Button>
              </>
            )}
          </>
        ) : (
          <>
            <Button
              onClick={() => void onIniciarAtendimento()}
              disabled={acaoLoading}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              size="sm"
            >
              {acaoLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PlayCircle className="size-4" />
              )}
              <span>Iniciar Atendimento</span>
            </Button>

            {podeAlterarStatus && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setConfirmacaoPendente({
                    destinoId: statusCanceladaId,
                    titulo: 'Cancelar Ordem de Serviço',
                    descricao:
                      'Tem certeza que deseja cancelar esta ordem de serviço? Você poderá reabri-la posteriormente.',
                    destrutivo: true,
                  })
                }
                disabled={acaoLoading}
                className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
              >
                <XCircle className="size-4" />
                <span>Cancelar OS</span>
              </Button>
            )}
          </>
        )}
      </div>

      <AlertDialog
        open={confirmacaoPendente !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setConfirmacaoPendente(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmacaoPendente?.titulo || 'Confirmar alteração'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmacaoPendente?.descricao ||
                'Deseja confirmar a alteração de status desta ordem de serviço?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={acaoLoading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async (e) => {
                e.preventDefault();
                if (!confirmacaoPendente) return;
                const destinoId = confirmacaoPendente.destinoId;
                setConfirmacaoPendente(null);
                await onStatusChange(destinoId);
              }}
              disabled={acaoLoading}
              className={
                confirmacaoPendente?.destrutivo
                  ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                  : undefined
              }
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
