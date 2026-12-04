'use client';

import type React from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRightLeft,
  Check,
  CheckCircle2,
  FileCheck2,
  FileX2,
  Trash2,
  UserMinus,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '@/src/components/Ui/button';
import { cn } from '@/src/lib/utils';
import type { Notificacao, NotificacaoTipo } from '@/src/types/notificacao';
import { formatarDataHoraCurta, formatarTempoRelativo } from '@/src/utils/date';
import { obterRotaNotificacao } from '@/src/utils/notificacoes';

interface NotificacaoItemProps {
  notificacao: Notificacao;
  onMarcarLida: (id: number) => void | Promise<void>;
  onExcluir: (id: number) => void | Promise<void>;
  onNavegar?: () => void;
  compacto?: boolean;
}

const CONFIG_ICONE_TIPO: Record<
  NotificacaoTipo,
  { icon: LucideIcon; className: string }
> = {
  os_tecnico_atribuido: {
    icon: UserPlus,
    className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  os_tecnico_removido: {
    icon: UserMinus,
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  os_concluida: {
    icon: CheckCircle2,
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  orcamento_aprovado: {
    icon: FileCheck2,
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  orcamento_recusado: {
    icon: FileX2,
    className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  orcamento_convertido: {
    icon: ArrowRightLeft,
    className: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
};

export function NotificacaoItem({
  notificacao,
  onMarcarLida,
  onExcluir,
  onNavegar,
  compacto = false,
}: NotificacaoItemProps) {
  const router = useRouter();
  const rota = obterRotaNotificacao(notificacao);
  const configIcone = CONFIG_ICONE_TIPO[notificacao.tipo];
  const Icon = configIcone.icon;

  const handleClick = () => {
    if (!notificacao.lida) {
      void onMarcarLida(notificacao.id);
    }
    if (rota) {
      onNavegar?.();
      router.push(rota);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative flex items-start gap-3 rounded-lg border transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        compacto ? 'p-3' : 'p-4',
        notificacao.lida
          ? 'bg-background border-transparent hover:bg-muted/50'
          : 'bg-primary/5 border-primary/15 hover:bg-primary/10',
      )}
    >
      <div
        className={cn(
          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          configIcone.className,
        )}
      >
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              'text-sm leading-snug',
              notificacao.lida
                ? 'font-medium text-foreground/90'
                : 'font-semibold text-foreground',
            )}
          >
            {notificacao.titulo}
          </p>

          {!notificacao.lida && (
            <span
              aria-label="Não lida"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
            />
          )}
        </div>

        <p
          className={cn(
            'text-xs text-muted-foreground leading-relaxed',
            compacto && 'line-clamp-2',
          )}
        >
          {notificacao.mensagem}
        </p>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span title={formatarDataHoraCurta(notificacao.created_at)}>
              {formatarTempoRelativo(notificacao.created_at)}
            </span>
            {notificacao.ator?.nome && (
              <>
                <span aria-hidden="true">•</span>
                <span className="truncate max-w-[140px]">
                  Por {notificacao.ator.nome}
                </span>
              </>
            )}
          </div>

          <div
            className={cn(
              'flex items-center gap-1 transition-opacity',
              compacto
                ? 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                : 'opacity-100',
            )}
          >
            {!notificacao.lida && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                title="Marcar como lida"
                aria-label="Marcar como lida"
                onClick={(event) => {
                  event.stopPropagation();
                  void onMarcarLida(notificacao.id);
                }}
              >
                <Check className="h-3.5 w-3.5" />
              </Button>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              title="Excluir notificação"
              aria-label="Excluir notificação"
              onClick={(event) => {
                event.stopPropagation();
                void onExcluir(notificacao.id);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
