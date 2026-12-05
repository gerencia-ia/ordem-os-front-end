'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  converterOrcamentoEmOrdem,
  deleteOrcamento,
  getOrcamentoById,
  updateOrcamentoStatus,
} from '@/src/services/orcamentos.service';
import { getHistoricoLaudos } from '@/src/services/equipamentos.service';
import type { HistoricoLaudo } from '@/src/types/equipamento';
import type { OsEquipamentoItem } from '@/src/types/ordem';
import type {
  ConverterOrcamentoPayload,
  Orcamento,
  OrcamentoStatusEditavel,
} from '@/src/types/orcamento';
import {
  baixarPdfOrcamento,
  visualizarPdfOrcamento,
} from '@/src/utils/pdf-orcamento';
import { gerarLinkWhatsAppOrcamento } from '@/src/utils/whatsapp';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { toast } from 'sonner';

export function useOrcamentoDetalhe(orcamentoId: string | number) {
  const router = useRouter();
  const { configuracoes } = useConfiguracoes();
  const [orcamento, setOrcamento] = useState<Orcamento | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  const [acaoLoading, setAcaoLoading] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [convertendo, setConvertendo] = useState(false);

  const [equipamentoHistorico, setEquipamentoHistorico] =
    useState<OsEquipamentoItem | null>(null);
  const [historicoLaudos, setHistoricoLaudos] = useState<HistoricoLaudo[]>([]);
  const [loadingHistorico, setLoadingHistorico] = useState(false);

  const recarregar = useCallback(() => {
    setVersao((v) => v + 1);
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        setLoading(true);
        setError(null);
        const dados = await getOrcamentoById(orcamentoId);
        if (ativo) {
          setOrcamento(dados);
        }
      } catch (err) {
        if (ativo) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Erro ao carregar detalhes do orçamento';
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    }

    if (orcamentoId) {
      void carregar();
    }

    return () => {
      ativo = false;
    };
  }, [orcamentoId, versao]);

  const atualizarStatus = useCallback(
    async (novoStatus: OrcamentoStatusEditavel) => {
      if (!orcamento) return;
      try {
        setAcaoLoading(true);
        const atualizado = await updateOrcamentoStatus(
          orcamento.id,
          novoStatus,
        );
        setOrcamento(atualizado);
        toast.success('Status do orçamento atualizado!');
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Erro ao atualizar status do orçamento';
        toast.error(msg);
      } finally {
        setAcaoLoading(false);
      }
    },
    [orcamento],
  );

  const baixarPdf = useCallback(async () => {
    if (!orcamento) return;
    try {
      setGerandoPdf(true);
      await baixarPdfOrcamento(orcamento, configuracoes);
      toast.success('PDF do orçamento gerado!');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar PDF do orçamento';
      toast.error(msg);
    } finally {
      setGerandoPdf(false);
    }
  }, [orcamento, configuracoes]);

  const visualizarPdf = useCallback(async () => {
    if (!orcamento) return;
    try {
      setGerandoPdf(true);
      await visualizarPdfOrcamento(orcamento, configuracoes);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao abrir PDF do orçamento';
      toast.error(msg);
    } finally {
      setGerandoPdf(false);
    }
  }, [orcamento, configuracoes]);

  const abrirWhatsApp = useCallback(() => {
    if (!orcamento) return;
    const telefone = orcamento.cliente?.telefones?.[0]?.numero;
    const url = gerarLinkWhatsAppOrcamento(telefone, orcamento);
    window.open(url, '_blank', 'noopener,noreferrer');

    if (orcamento.status === 'rascunho') {
      toast('Orçamento aberto no WhatsApp', {
        description: 'Deseja atualizar o status para Enviado?',
        action: {
          label: 'Marcar como Enviado',
          onClick: () => {
            void atualizarStatus('enviado');
          },
        },
      });
    }
  }, [orcamento, atualizarStatus]);

  const converterEmOrdem = useCallback(
    async (payload?: ConverterOrcamentoPayload) => {
      if (!orcamento) return;
      try {
        setConvertendo(true);
        const novaOs = await converterOrcamentoEmOrdem(orcamento.id, payload);
        toast.success(
          `Orçamento convertido na OS #${novaOs.numero_ordem || novaOs.id}!`,
        );
        router.push(`/ordens/${novaOs.id}`);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Erro ao converter orçamento em Ordem de Serviço';
        toast.error(msg);
      } finally {
        setConvertendo(false);
      }
    },
    [orcamento, router],
  );

  const excluir = useCallback(async (): Promise<boolean> => {
    if (!orcamento) return false;
    try {
      setAcaoLoading(true);
      await deleteOrcamento(orcamento.id);
      toast.success('Orçamento excluído com sucesso!');
      router.push('/orcamentos');
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao excluir orçamento';
      toast.error(msg);
      return false;
    } finally {
      setAcaoLoading(false);
    }
  }, [orcamento, router]);

  const abrirHistoricoLaudos = useCallback(
    async (equipamento: OsEquipamentoItem) => {
      setEquipamentoHistorico(equipamento);
      setHistoricoLaudos([]);
      setLoadingHistorico(true);
      try {
        const dados = await getHistoricoLaudos(
          equipamento.equipamento_id ?? equipamento.id,
        );
        setHistoricoLaudos(dados);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Erro ao carregar histórico de laudos';
        toast.error(msg);
      } finally {
        setLoadingHistorico(false);
      }
    },
    [],
  );

  const fecharHistoricoLaudos = useCallback(() => {
    setEquipamentoHistorico(null);
    setHistoricoLaudos([]);
  }, []);

  return {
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
    excluir,
    abrirHistoricoLaudos,
    fecharHistoricoLaudos,
  };
}
