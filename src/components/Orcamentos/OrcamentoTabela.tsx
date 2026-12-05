'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/Ui/table';
import { Button } from '@/src/components/Ui/button';
import { Skeleton } from '@/src/components/Ui/skeleton';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/src/components/Ui/empty';
import { StatusBadge } from '@/src/components/Ui/status-badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/Ui/dropdown-menu';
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
  ORCAMENTO_STATUS_LABELS,
  ORCAMENTO_TRANSICOES,
  podeEditarOrcamento,
  type Orcamento,
  type OrcamentoStatusEditavel,
  type OrcamentoTransicaoAcao,
} from '@/src/types/orcamento';
import { baixarPdfOrcamento } from '@/src/utils/pdf-orcamento';
import { gerarLinkWhatsAppOrcamento } from '@/src/utils/whatsapp';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import {
  CheckCircle2,
  Eye,
  FileDown,
  FileText,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

interface OrcamentoTabelaProps {
  orcamentos: Orcamento[];
  loading: boolean;
  onEditar: (orcamento: Orcamento) => void;
  onExcluir: (orcamento: Orcamento) => void;
  onAlterarStatus: (
    id: number,
    status: OrcamentoStatusEditavel,
  ) => Promise<boolean>;
  onLimparFiltros: () => void;
}

function formatarMoeda(valor: string | number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(valor) || 0);
}

function formatarData(dataStr?: string | null): string {
  if (!dataStr) return '-';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dataStr)) {
    const [ano, mes, dia] = dataStr.split('-');
    return `${dia}/${mes}/${ano}`;
  }
  const d = new Date(dataStr);
  if (Number.isNaN(d.getTime())) return dataStr;
  return d.toLocaleDateString('pt-BR');
}

export function OrcamentoTabela({
  orcamentos,
  loading,
  onEditar,
  onExcluir,
  onAlterarStatus,
  onLimparFiltros,
}: OrcamentoTabelaProps) {
  const { configuracoes } = useConfiguracoes();
  const [pdfGerandoId, setPdfGerandoId] = useState<number | null>(null);
  const [alterandoStatusId, setAlterandoStatusId] = useState<number | null>(
    null,
  );
  const [transicaoPendente, setTransicaoPendente] = useState<{
    orcamento: Orcamento;
    acao: OrcamentoTransicaoAcao;
  } | null>(null);

  const executarAlteracaoStatus = async (
    orcamentoId: number,
    destino: OrcamentoStatusEditavel,
  ) => {
    try {
      setAlterandoStatusId(orcamentoId);
      await onAlterarStatus(orcamentoId, destino);
    } finally {
      setAlterandoStatusId(null);
    }
  };

  const renderIconeTransicao = (destino: OrcamentoStatusEditavel) => {
    switch (destino) {
      case 'enviado':
        return <Send className="size-4 text-blue-600" />;
      case 'aprovado':
        return <CheckCircle2 className="size-4 text-emerald-600" />;
      case 'recusado':
        return <XCircle className="size-4 text-rose-600" />;
      case 'rascunho':
        return <RotateCcw className="size-4" />;
      default:
        return null;
    }
  };

  const handleBaixarPdf = async (orcamento: Orcamento) => {
    try {
      setPdfGerandoId(orcamento.id);
      await baixarPdfOrcamento(orcamento, configuracoes);
      toast.success('PDF do orçamento gerado!');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar PDF do orçamento';
      toast.error(msg);
    } finally {
      setPdfGerandoId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-md border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[16%] min-w-[130px]">Número</TableHead>
              <TableHead className="w-[32%] min-w-[200px]">Cliente</TableHead>
              <TableHead className="w-[14%] min-w-[110px]">Validade</TableHead>
              <TableHead className="w-[16%] min-w-[140px]">Status</TableHead>
              <TableHead className="w-[14%] min-w-[120px] text-right">
                Valor Total
              </TableHead>
              <TableHead className="w-[8%] min-w-[68px] text-right">
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-20" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-24 rounded-full" />
                </TableCell>
                <TableCell className="text-right">
                  <Skeleton className="h-4 w-20 ml-auto" />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end">
                    <Skeleton className="size-8 rounded-md" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (orcamentos.length === 0) {
    return (
      <Empty className="border rounded-lg bg-card/40 my-4">
        <EmptyMedia variant="icon">
          <FileText className="size-5 text-muted-foreground" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>Nenhum orçamento encontrado</EmptyTitle>
          <EmptyDescription>
            Ajuste os filtros de busca ou crie um novo orçamento.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            size="sm"
            onClick={onLimparFiltros}
            className="text-xs"
          >
            Limpar filtros
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="w-[16%] min-w-[130px]">Número</TableHead>
            <TableHead className="w-[32%] min-w-[200px]">Cliente</TableHead>
            <TableHead className="w-[14%] min-w-[110px]">Validade</TableHead>
            <TableHead className="w-[16%] min-w-[140px]">Status</TableHead>
            <TableHead className="w-[14%] min-w-[120px] text-right">
              Valor Total
            </TableHead>
            <TableHead className="w-[8%] min-w-[68px] text-right">
              Ações
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orcamentos.map((orcamento) => {
            const statusTexto =
              ORCAMENTO_STATUS_LABELS[orcamento.status] || orcamento.status;
            const telefone = orcamento.cliente?.telefones?.[0]?.numero;
            const isConvertido = orcamento.status === 'convertido';
            const podeEditar = podeEditarOrcamento(orcamento.status);
            const transicoes = ORCAMENTO_TRANSICOES[orcamento.status] || [];
            const gerandoEstePdf = pdfGerandoId === orcamento.id;
            const alterandoEsteStatus = alterandoStatusId === orcamento.id;

            return (
              <TableRow key={orcamento.id} className="hover:bg-muted/30">
                <TableCell className="font-mono font-bold text-primary text-xs">
                  #{orcamento.numero_orcamento || orcamento.id}
                </TableCell>

                <TableCell>
                  <div className="flex flex-col">
                    {orcamento.cliente?.nome ? (
                      <span className="font-medium text-foreground text-xs">
                        {orcamento.cliente.nome}
                      </span>
                    ) : (
                      <span className="text-xs italic text-muted-foreground">
                        Orçamento avulso
                      </span>
                    )}
                    {telefone && (
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Phone className="h-2.5 w-2.5 shrink-0" />
                        {telefone}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="text-xs text-muted-foreground">
                  {formatarData(orcamento.data_validade)}
                </TableCell>

                <TableCell>
                  <StatusBadge status={statusTexto} className="text-xs" />
                </TableCell>

                <TableCell className="text-right text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatarMoeda(orcamento.valor_total)}
                </TableCell>

                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-foreground"
                        aria-label="Abrir ações do orçamento"
                        disabled={alterandoEsteStatus}
                      >
                        {gerandoEstePdf || alterandoEsteStatus ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <MoreHorizontal className="size-4" />
                        )}
                      </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem asChild>
                        <Link href={`/orcamentos/${orcamento.id}`}>
                          <Eye className="size-4" />
                          Ver detalhes
                        </Link>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={() => handleBaixarPdf(orcamento)}
                        disabled={gerandoEstePdf}
                      >
                        {gerandoEstePdf ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <FileDown className="size-4" />
                        )}
                        Baixar PDF
                      </DropdownMenuItem>

                      <DropdownMenuItem asChild>
                        <a
                          href={gerarLinkWhatsAppOrcamento(telefone, orcamento)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="size-4 text-emerald-600" />
                          {telefone
                            ? 'Enviar via WhatsApp'
                            : 'Compartilhar via WhatsApp'}
                        </a>
                      </DropdownMenuItem>

                      {transicoes.length > 0 && (
                        <>
                          <DropdownMenuSeparator />
                          {transicoes.map((acao) => (
                            <DropdownMenuItem
                              key={`${orcamento.id}-${acao.destino}`}
                              onClick={() => {
                                if (acao.requerConfirmacao) {
                                  setTransicaoPendente({ orcamento, acao });
                                  return;
                                }
                                void executarAlteracaoStatus(
                                  orcamento.id,
                                  acao.destino,
                                );
                              }}
                              className={
                                acao.variante === 'destructive'
                                  ? 'text-destructive focus:text-destructive'
                                  : undefined
                              }
                            >
                              {renderIconeTransicao(acao.destino)}
                              {acao.label}
                            </DropdownMenuItem>
                          ))}
                        </>
                      )}

                      {!isConvertido && (
                        <>
                          <DropdownMenuSeparator />
                          {podeEditar && (
                            <DropdownMenuItem
                              onClick={() => onEditar(orcamento)}
                            >
                              <Pencil className="size-4" />
                              Editar
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => onExcluir(orcamento)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="size-4" />
                            Excluir
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <AlertDialog
        open={transicaoPendente !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setTransicaoPendente(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {transicaoPendente?.acao.tituloConfirmacao ||
                'Confirmar alteração'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {transicaoPendente?.acao.descricaoConfirmacao ||
                'Deseja confirmar a alteração de status deste orçamento?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async (e) => {
                e.preventDefault();
                if (!transicaoPendente) return;
                const { orcamento, acao } = transicaoPendente;
                setTransicaoPendente(null);
                await executarAlteracaoStatus(orcamento.id, acao.destino);
              }}
              className={
                transicaoPendente?.acao.variante === 'destructive'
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
