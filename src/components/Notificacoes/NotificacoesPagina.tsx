'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';

import { NotificacaoItem } from '@/src/components/Notificacoes/NotificacaoItem';
import { Button } from '@/src/components/Ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/src/components/Ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/Ui/select';
import { Skeleton } from '@/src/components/Ui/skeleton';
import { useNotificacoes } from '@/src/hooks/useNotificacoes';
import { getNotificacoes } from '@/src/services/notificacoes.service';
import type { Notificacao, NotificacaoTipo } from '@/src/types/notificacao';
import { ROTULOS_TIPO_NOTIFICACAO } from '@/src/utils/notificacoes';

type FiltroStatus = 'todas' | 'nao_lidas' | 'lidas';
type FiltroTipo = NotificacaoTipo | 'todos';

export function NotificacoesPagina() {
  const {
    notificacoes: notificacoesRecentes,
    naoLidasCount,
    marcarComoLida,
    marcarTodasComoLidas,
    excluirNotificacao,
    recarregar: recarregarGlobal,
  } = useNotificacoes();

  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('todas');
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('todos');
  const [itens, setItens] = useState<Notificacao[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erro, setErro] = useState<string | null>(null);

  const buscarHistorico = useCallback(
    async (status: FiltroStatus, tipo: FiltroTipo) => {
      const lida =
        status === 'todas' ? undefined : status === 'lidas' ? true : false;

      return getNotificacoes({
        limit: 100,
        lida,
        tipo,
      });
    },
    [],
  );

  useEffect(() => {
    let ativo = true;

    void buscarHistorico(filtroStatus, filtroTipo)
      .then((dados) => {
        if (!ativo) return;
        setItens(dados);
        setErro(null);
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        const mensagem =
          error instanceof Error
            ? error.message
            : 'Erro ao carregar histórico de notificações';
        setErro(mensagem);
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [buscarHistorico, filtroStatus, filtroTipo]);

  const itensSincronizados = useMemo(() => {
    const mapaGlobal = new Map(
      notificacoesRecentes.map((item) => [item.id, item]),
    );

    const atualizados = itens
      .map((item) => mapaGlobal.get(item.id) ?? item)
      .filter((item) => {
        if (filtroStatus === 'lidas' && !item.lida) return false;
        if (filtroStatus === 'nao_lidas' && item.lida) return false;
        if (filtroTipo !== 'todos' && item.tipo !== filtroTipo) return false;
        return true;
      });

    const existentes = new Set(atualizados.map((item) => item.id));
    const novasCompativeis = notificacoesRecentes.filter((item) => {
      if (existentes.has(item.id)) return false;
      if (filtroStatus === 'lidas' && !item.lida) return false;
      if (filtroStatus === 'nao_lidas' && item.lida) return false;
      if (filtroTipo !== 'todos' && item.tipo !== filtroTipo) return false;
      return true;
    });

    return [...novasCompativeis, ...atualizados];
  }, [itens, notificacoesRecentes, filtroStatus, filtroTipo]);

  const handleMudarStatus = (novoStatus: FiltroStatus) => {
    setCarregando(true);
    setErro(null);
    setFiltroStatus(novoStatus);
  };

  const handleMudarTipo = (novoTipo: FiltroTipo) => {
    setCarregando(true);
    setErro(null);
    setFiltroTipo(novoTipo);
  };

  const handleMarcarLida = async (id: number) => {
    await marcarComoLida(id);
    const agora = new Date().toISOString();
    setItens((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, lida: true, lida_em: item.lida_em ?? agora }
          : item,
      ),
    );
  };

  const handleMarcarTodas = async () => {
    await marcarTodasComoLidas();
    const agora = new Date().toISOString();
    setItens((prev) =>
      prev.map((item) =>
        item.lida ? item : { ...item, lida: true, lida_em: agora },
      ),
    );
  };

  const handleExcluir = async (id: number) => {
    await excluirNotificacao(id);
    setItens((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAtualizar = async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [dados] = await Promise.all([
        buscarHistorico(filtroStatus, filtroTipo),
        recarregarGlobal(true),
      ]);
      setItens(dados);
    } catch (error) {
      const mensagem =
        error instanceof Error
          ? error.message
          : 'Erro ao carregar histórico de notificações';
      setErro(mensagem);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="container mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notificações</h1>
          <p className="text-sm text-muted-foreground">
            {naoLidasCount > 0
              ? `Você possui ${naoLidasCount} ${naoLidasCount === 1 ? 'notificação não lida' : 'notificações não lidas'}.`
              : 'Todas as suas notificações estão em dia.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleAtualizar()}
            disabled={carregando}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Atualizar
          </Button>

          {naoLidasCount > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleMarcarTodas()}
            >
              <CheckCheck className="mr-1.5 h-4 w-4" />
              Marcar todas como lidas
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base">Histórico</CardTitle>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={filtroStatus}
                onValueChange={(value) =>
                  handleMudarStatus(value as FiltroStatus)
                }
              >
                <SelectTrigger className="w-[150px] h-9">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas</SelectItem>
                  <SelectItem value="nao_lidas">Não lidas</SelectItem>
                  <SelectItem value="lidas">Lidas</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={filtroTipo}
                onValueChange={(value) => handleMudarTipo(value as FiltroTipo)}
              >
                <SelectTrigger className="w-[220px] h-9">
                  <SelectValue placeholder="Tipo de evento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os tipos</SelectItem>
                  {(
                    Object.entries(ROTULOS_TIPO_NOTIFICACAO) as [
                      NotificacaoTipo,
                      string,
                    ][]
                  ).map(([valor, rotulo]) => (
                    <SelectItem key={valor} value={valor}>
                      {rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {carregando ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 rounded-lg border p-4"
                >
                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : erro ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-muted-foreground mb-3">{erro}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleAtualizar()}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Tentar novamente
              </Button>
            </div>
          ) : itensSincronizados.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Bell className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium">
                Nenhuma notificação encontrada
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Tente ajustar os filtros ou aguarde novos eventos no sistema.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {itensSincronizados.map((notificacao) => (
                <NotificacaoItem
                  key={notificacao.id}
                  notificacao={notificacao}
                  onMarcarLida={handleMarcarLida}
                  onExcluir={handleExcluir}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
