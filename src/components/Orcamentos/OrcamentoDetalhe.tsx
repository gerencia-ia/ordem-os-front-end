'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/src/components/Ui/card';
import { Button } from '@/src/components/Ui/button';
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
import { StatusBadge } from '@/src/components/Ui/status-badge';
import { CardColapsavel } from '@/src/components/Ui/card-colapsavel';
import { Badge } from '@/src/components/Ui/badge';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/src/components/Ui/empty';
import { OrdemModalHistoricoLaudos } from '@/src/components/Ordens/detalhes/OrdemModalHistoricoLaudos';
import { useOrcamentoDetalhe } from '@/src/hooks/useOrcamentoDetalhe';
import {
  ORCAMENTO_STATUS_LABELS,
  ORCAMENTO_TRANSICOES,
  podeEditarOrcamento,
  type OrcamentoStatusEditavel,
  type OrcamentoTransicaoAcao,
} from '@/src/types/orcamento';
import { OrcamentoModalForm } from './OrcamentoModalForm';
import { OrcamentoModalConverterOs } from './OrcamentoModalConverterOs';
import {
  AirVent,
  AlertCircle,
  ArrowLeft,
  ArrowRightCircle,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  History,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  RefreshCw,
  RotateCcw,
  Send,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';

interface OrcamentoDetalheProps {
  orcamentoId: string | number;
}

function formatarMoeda(valor: string | number | null | undefined): string {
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

export function OrcamentoDetalhe({ orcamentoId }: OrcamentoDetalheProps) {
  const {
    orcamento,
    loading,
    error,
    acaoLoading,
    gerandoPdf,
    convertendo,
    equipamentoHistorico,
    historicoLaudos,
    loadingHistorico,
    recarregar,
    atualizarStatus,
    baixarPdf,
    visualizarPdf,
    abrirWhatsApp,
    converterEmOrdem,
    abrirHistoricoLaudos,
    fecharHistoricoLaudos,
  } = useOrcamentoDetalhe(orcamentoId);

  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [modalConverterAberto, setModalConverterAberto] = useState(false);
  const [transicaoPendente, setTransicaoPendente] =
    useState<OrcamentoTransicaoAcao | null>(null);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">
          Carregando detalhes do orçamento...
        </p>
      </div>
    );
  }

  if (error || !orcamento) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <Card className="border-destructive/30">
          <CardContent className="p-8 flex flex-col items-center text-center gap-4">
            <AlertCircle className="size-10 text-destructive" />
            <div>
              <h2 className="text-lg font-semibold">
                Não foi possível carregar o orçamento
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {error || 'Orçamento não encontrado.'}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/orcamentos">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="size-4 mr-1.5" />
                  Voltar
                </Button>
              </Link>
              <Button size="sm" onClick={recarregar}>
                <RefreshCw className="size-4 mr-1.5" />
                Tentar novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isConvertido = orcamento.status === 'convertido';
  const podeConverter = orcamento.status === 'aprovado' && !isConvertido;
  const podeEditar = podeEditarOrcamento(orcamento.status);
  const transicoesDisponiveis = ORCAMENTO_TRANSICOES[orcamento.status] || [];
  const telefoneCliente = orcamento.cliente?.telefones?.[0]?.numero;
  const statusLabel =
    ORCAMENTO_STATUS_LABELS[orcamento.status] || orcamento.status;

  const renderIconeTransicao = (destino: OrcamentoStatusEditavel) => {
    switch (destino) {
      case 'enviado':
        return <Send className="size-4 mr-1.5" />;
      case 'aprovado':
        return <CheckCircle2 className="size-4 mr-1.5" />;
      case 'recusado':
        return <XCircle className="size-4 mr-1.5" />;
      case 'rascunho':
        return <RotateCcw className="size-4 mr-1.5" />;
      default:
        return null;
    }
  };

  const handleExecutarTransicao = (acao: OrcamentoTransicaoAcao) => {
    if (acao.requerConfirmacao) {
      setTransicaoPendente(acao);
      return;
    }
    void atualizarStatus(acao.destino);
  };

  const equipamentosMap = new Map(
    (orcamento.equipamentos || []).map((eq) => [
      Number(eq.equipamento_id ?? eq.id),
      eq,
    ]),
  );

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      {/* Barra Superior */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <Link href="/orcamentos">
            <Button variant="outline" size="icon" className="shrink-0">
              <ArrowLeft className="size-4" />
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold font-mono tracking-tight">
                #{orcamento.numero_orcamento}
              </h1>
              <StatusBadge status={statusLabel} />
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Emitido em {formatarData(orcamento.created_at)} • Validade:{' '}
              {formatarData(orcamento.data_validade)}
            </p>
          </div>
        </div>

        {/* Ações */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={baixarPdf}
            disabled={gerandoPdf}
          >
            {gerandoPdf ? (
              <Loader2 className="size-4 mr-1.5 animate-spin" />
            ) : (
              <FileDown className="size-4 mr-1.5" />
            )}
            Baixar PDF
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={visualizarPdf}
            disabled={gerandoPdf}
          >
            <Eye className="size-4 mr-1.5" />
            Visualizar PDF
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={abrirWhatsApp}
            className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
          >
            <MessageCircle className="size-4 mr-1.5" />
            WhatsApp
          </Button>

          {!isConvertido && (
            <>
              {transicoesDisponiveis.map((acao) => {
                const variant =
                  acao.variante === 'primary'
                    ? 'default'
                    : acao.variante === 'success'
                      ? 'success'
                      : 'outline';
                const extraClass =
                  acao.variante === 'destructive'
                    ? 'text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30'
                    : undefined;

                return (
                  <Button
                    key={`${orcamento.status}-${acao.destino}`}
                    variant={variant}
                    size="sm"
                    onClick={() => handleExecutarTransicao(acao)}
                    disabled={acaoLoading}
                    className={extraClass}
                  >
                    {renderIconeTransicao(acao.destino)}
                    {acao.label}
                  </Button>
                );
              })}

              {podeEditar && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setModalEditarAberto(true)}
                  disabled={acaoLoading}
                >
                  <Pencil className="size-4 mr-1.5" />
                  Editar
                </Button>
              )}
            </>
          )}

          {podeConverter && (
            <Button
              size="sm"
              onClick={() => setModalConverterAberto(true)}
              disabled={convertendo}
              className="gap-1.5"
            >
              <ArrowRightCircle className="size-4" />
              Converter em OS
            </Button>
          )}

          {isConvertido && orcamento.ordem_servico_id && (
            <Link href={`/ordens/${orcamento.ordem_servico_id}`}>
              <Button size="sm" variant="secondary" className="gap-1.5">
                <ExternalLink className="size-4" />
                Ver OS #
                {orcamento.ordem_servico?.numero_ordem ||
                  orcamento.ordem_servico_id}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Grid Principal */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Coluna Esquerda (2/3) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Serviços */}
          <Card className="shadow-xs border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench className="size-5 text-muted-foreground" />
                Serviços e Mão de Obra ({orcamento.servicos?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!orcamento.servicos?.length ? (
                <p className="text-xs text-muted-foreground italic">
                  Nenhum serviço incluído neste orçamento.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs text-muted-foreground">
                      <tr>
                        <th className="text-left p-2.5 font-medium">Serviço</th>
                        <th className="text-left p-2.5 font-medium">
                          Equipamento / Andar
                        </th>
                        <th className="text-center p-2.5 font-medium">Qtd</th>
                        <th className="text-right p-2.5 font-medium">
                          Unitário
                        </th>
                        <th className="text-right p-2.5 font-medium">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {orcamento.servicos.map((srv) => {
                        const eq = srv.equipamento_id
                          ? equipamentosMap.get(Number(srv.equipamento_id))
                          : undefined;
                        const qtd = Number(srv.quantidade) || 1;
                        const unit = Number(srv.valor) || 0;
                        return (
                          <tr key={srv.id} className="text-xs">
                            <td className="p-2.5 font-medium">{srv.nome}</td>
                            <td className="p-2.5 text-muted-foreground">
                              {eq ? (
                                <>
                                  {eq.marca} {eq.btus ? `${eq.btus} BTUs` : ''}{' '}
                                  • {eq.local_instalacao}
                                  {srv.andar?.descricao
                                    ? ` (${srv.andar.descricao})`
                                    : ''}
                                </>
                              ) : srv.equipamento_id ? (
                                <>
                                  Equipamento #{srv.equipamento_id}
                                  {srv.andar?.descricao
                                    ? ` (${srv.andar.descricao})`
                                    : ''}
                                </>
                              ) : (
                                srv.andar?.descricao || 'Sem equipamento'
                              )}
                            </td>
                            <td className="p-2.5 text-center tabular-nums">
                              {qtd}
                            </td>
                            <td className="p-2.5 text-right tabular-nums">
                              {formatarMoeda(unit)}
                            </td>
                            <td className="p-2.5 text-right font-semibold tabular-nums">
                              {formatarMoeda(unit * qtd)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Materiais */}
          <Card className="shadow-xs border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="size-5 text-muted-foreground" />
                Materiais e Peças ({orcamento.materiais?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!orcamento.materiais?.length ? (
                <p className="text-xs text-muted-foreground italic">
                  Nenhum material incluído neste orçamento.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs text-muted-foreground">
                      <tr>
                        <th className="text-left p-2.5 font-medium">
                          Material
                        </th>
                        <th className="text-right p-2.5 font-medium">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {orcamento.materiais.map((mat) => (
                        <tr key={mat.id} className="text-xs">
                          <td className="p-2.5 font-medium">{mat.nome}</td>
                          <td className="p-2.5 text-right font-semibold tabular-nums">
                            {formatarMoeda(mat.valor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Equipamentos */}
          <CardColapsavel
            titulo={
              <span className="text-base sm:text-lg">
                Equipamentos ({orcamento.equipamentos?.length || 0})
              </span>
            }
            icone={<AirVent className="text-muted-foreground size-5" />}
            resumo={`${orcamento.equipamentos?.length || 0} aparelho(s) vinculado(s)`}
            defaultOpenMobile={true}
            className="shadow-xs border-border/60"
            contentClassName="flex flex-col gap-3"
          >
            {!orcamento.equipamentos?.length ? (
              <Empty className="py-6 border rounded-lg">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <AirVent className="size-5" />
                  </EmptyMedia>
                  <EmptyTitle className="text-sm font-medium">
                    Nenhum equipamento vinculado
                  </EmptyTitle>
                  <EmptyDescription className="text-xs">
                    Este orçamento não possui equipamentos associados.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-3">
                {orcamento.equipamentos.map((eq) => (
                  <div
                    key={eq.equipamento_id ?? eq.id}
                    className="p-4 border rounded-lg bg-card hover:border-primary/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm">
                          {eq.marca}
                        </span>
                        {eq.btus && (
                          <Badge variant="secondary" className="text-xs">
                            {eq.btus} BTUs
                          </Badge>
                        )}
                        {eq.andar?.descricao && (
                          <Badge variant="outline" className="text-xs">
                            {eq.andar.descricao}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Local de Instalação: {eq.local_instalacao}
                      </p>
                    </div>

                    <div className="flex items-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => abrirHistoricoLaudos(eq)}
                        className="gap-1.5 text-xs h-8"
                      >
                        <History className="size-3.5" />
                        Histórico
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardColapsavel>

          {/* Condições e Observações */}
          {(orcamento.condicoes_pagamento || orcamento.observacao) && (
            <Card className="shadow-xs border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="size-5 text-muted-foreground" />
                  Condições e Observações
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 text-sm">
                {orcamento.condicoes_pagamento && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                      Condições de Pagamento
                    </p>
                    <p className="text-sm whitespace-pre-line">
                      {orcamento.condicoes_pagamento}
                    </p>
                  </div>
                )}
                {orcamento.observacao && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                      Observações
                    </p>
                    <p className="text-sm whitespace-pre-line">
                      {orcamento.observacao}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Coluna Direita (1/3) */}
        <div className="flex flex-col gap-6">
          {/* Resumo Financeiro */}
          <Card className="shadow-xs border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <DollarSign className="size-5 text-muted-foreground" />
                Resumo Financeiro
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal Serviços</span>
                <span className="font-medium tabular-nums">
                  {formatarMoeda(orcamento.subtotal_servicos)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Subtotal Materiais
                </span>
                <span className="font-medium tabular-nums">
                  {formatarMoeda(orcamento.subtotal_materiais)}
                </span>
              </div>
              {Number(orcamento.desconto) > 0 && (
                <div className="flex justify-between text-rose-600 dark:text-rose-400">
                  <span>Desconto</span>
                  <span className="font-medium tabular-nums">
                    - {formatarMoeda(orcamento.desconto)}
                  </span>
                </div>
              )}
              <div className="border-t pt-2.5 mt-1 flex justify-between items-baseline">
                <span className="font-semibold">Total</span>
                <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatarMoeda(orcamento.valor_total)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Cliente e Endereço */}
          <Card className="shadow-xs border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="size-5 text-muted-foreground" />
                Cliente e Local
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-xs">
              <div>
                <p className="font-semibold text-sm text-foreground">
                  {orcamento.cliente?.nome ||
                    'Orçamento avulso (sem cliente vinculado)'}
                </p>
                {orcamento.cliente?.email && (
                  <p className="text-muted-foreground mt-0.5">
                    {orcamento.cliente.email}
                  </p>
                )}
                {telefoneCliente && (
                  <p className="text-muted-foreground flex items-center gap-1.5 mt-1">
                    <Phone className="size-3.5 text-muted-foreground" />
                    {telefoneCliente}
                  </p>
                )}
              </div>

              {orcamento.endereco && (
                <div className="border-t pt-3 flex items-start gap-2 text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0 mt-0.5 text-muted-foreground" />
                  <span>
                    {orcamento.endereco.rua}, {orcamento.endereco.numero}
                    {orcamento.endereco.complemento
                      ? ` (${orcamento.endereco.complemento})`
                      : ''}{' '}
                    - {orcamento.endereco.bairro}, {orcamento.endereco.cidade}
                    {orcamento.endereco.cep
                      ? ` • CEP: ${orcamento.endereco.cep}`
                      : ''}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modais */}
      {modalEditarAberto && podeEditar && (
        <OrcamentoModalForm
          key={orcamento.id}
          aberto={modalEditarAberto}
          orcamentoInicial={orcamento}
          onOpenChange={setModalEditarAberto}
          onSucesso={recarregar}
        />
      )}

      {modalConverterAberto && podeConverter && (
        <OrcamentoModalConverterOs
          orcamento={orcamento}
          aberto={modalConverterAberto}
          onOpenChange={setModalConverterAberto}
          onConfirmar={converterEmOrdem}
          onEditarOrcamento={() => {
            setModalConverterAberto(false);
            setModalEditarAberto(true);
          }}
          convertendo={convertendo}
        />
      )}

      <OrdemModalHistoricoLaudos
        open={equipamentoHistorico !== null}
        onOpenChange={(aberto) => {
          if (!aberto) fecharHistoricoLaudos();
        }}
        equipamento={equipamentoHistorico}
        laudos={historicoLaudos}
        loading={loadingHistorico}
      />

      <AlertDialog
        open={transicaoPendente !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setTransicaoPendente(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {transicaoPendente?.tituloConfirmacao || 'Confirmar alteração'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {transicaoPendente?.descricaoConfirmacao ||
                'Deseja confirmar a alteração de status deste orçamento?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={acaoLoading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async (e) => {
                e.preventDefault();
                if (!transicaoPendente) return;
                const destino = transicaoPendente.destino;
                setTransicaoPendente(null);
                await atualizarStatus(destino);
              }}
              disabled={acaoLoading}
              className={
                transicaoPendente?.variante === 'destructive'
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
