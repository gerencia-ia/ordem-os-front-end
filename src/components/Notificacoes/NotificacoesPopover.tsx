'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';

import { Button } from '@/src/components/Ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/src/components/Ui/popover';
import { ScrollArea } from '@/src/components/Ui/scroll-area';
import { Skeleton } from '@/src/components/Ui/skeleton';
import { NotificacaoItem } from '@/src/components/Notificacoes/NotificacaoItem';
import { useNotificacoes } from '@/src/hooks/useNotificacoes';
import { cn } from '@/src/lib/utils';

type FiltroRapido = 'todas' | 'nao_lidas';

export function NotificacoesPopover() {
  const [aberto, setAberto] = useState(false);
  const [filtro, setFiltro] = useState<FiltroRapido>('todas');

  const {
    notificacoes,
    naoLidasCount,
    carregando,
    erro,
    recarregar,
    marcarComoLida,
    marcarTodasComoLidas,
    excluirNotificacao,
  } = useNotificacoes();

  const listaFiltrada = useMemo(() => {
    if (filtro === 'nao_lidas') {
      return notificacoes.filter((item) => !item.lida);
    }
    return notificacoes;
  }, [notificacoes, filtro]);

  const badgeTexto = naoLidasCount > 99 ? '99+' : String(naoLidasCount);

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            naoLidasCount > 0
              ? `Notificações (${naoLidasCount} não lidas)`
              : 'Notificações'
          }
        >
          <Bell className="h-5 w-5" />
          {naoLidasCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground">
              {badgeTexto}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[360px] sm:w-[400px] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Notificações</h2>
            {naoLidasCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                {naoLidasCount}
              </span>
            )}
          </div>

          {naoLidasCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => void marcarTodasComoLidas()}
            >
              <CheckCheck className="mr-1 h-3.5 w-3.5" />
              Marcar todas como lidas
            </Button>
          )}
        </div>

        <div className="flex items-center gap-1 border-b border-border px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              'h-7 px-2.5 text-xs',
              filtro === 'todas'
                ? 'bg-secondary font-medium text-secondary-foreground'
                : 'text-muted-foreground',
            )}
            onClick={() => setFiltro('todas')}
          >
            Todas
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              'h-7 px-2.5 text-xs',
              filtro === 'nao_lidas'
                ? 'bg-secondary font-medium text-secondary-foreground'
                : 'text-muted-foreground',
            )}
            onClick={() => setFiltro('nao_lidas')}
          >
            Não lidas
          </Button>
        </div>

        <ScrollArea className="h-[360px]">
          <div className="p-2">
            {carregando ? (
              <div className="space-y-2 p-1">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="flex items-start gap-3 p-2">
                    <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-2.5 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : erro ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <p className="text-sm text-muted-foreground mb-3">{erro}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void recarregar(false)}
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Tentar novamente
                </Button>
              </div>
            ) : listaFiltrada.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <Bell className="h-8 w-8 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium text-foreground">
                  {filtro === 'nao_lidas'
                    ? 'Nenhuma notificação não lida'
                    : 'Nenhuma notificação por enquanto'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Novos avisos de OS e orçamentos aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {listaFiltrada.map((notificacao) => (
                  <NotificacaoItem
                    key={notificacao.id}
                    notificacao={notificacao}
                    onMarcarLida={marcarComoLida}
                    onExcluir={excluirNotificacao}
                    onNavegar={() => setAberto(false)}
                    compacto
                  />
                ))}
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="border-t border-border p-2 text-center">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="w-full text-xs font-medium"
            onClick={() => setAberto(false)}
          >
            <Link href="/notificacoes">Ver todas as notificações</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
