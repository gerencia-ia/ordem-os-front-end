'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ApiError } from '@/src/services/api';
import type {
  OrdemServico,
  OsEquipamentoItem,
  Status,
} from '@/src/types/ordem';
import type { Servico } from '@/src/types/servico';
import type { Material, MaterialOrdemInput } from '@/src/types/material';
import type { Usuario } from '@/src/types/usuario';
import type { Equipamento, HistoricoLaudo } from '@/src/types/equipamento';
import {
  getOrdemById,
  updateOrdemStatus,
  updateLaudoEquipamento,
  updateHorarioAtendimento,
  finalizarOrdem,
  addServicoOrdem,
  removeServicoOrdem,
  addMaterialOrdem,
  removeMaterialOrdem,
  addTecnicoOrdem,
  removeTecnicoOrdem,
  addEquipamentoOrdem,
  removeEquipamentoOrdem,
  updateOrdem,
} from '@/src/services/ordens.service';
import { formatarParaInputDateTimeLocal } from '@/src/utils/date';
import {
  getEquipamentosByCliente,
  getHistoricoLaudos,
} from '@/src/services/equipamentos.service';
import { getServicos } from '@/src/services/servicos.service';
import { getMateriais } from '@/src/services/materiais.service';
import { getUsuarios } from '@/src/services/usuarios.service';
import { getStatus } from '@/src/services/status.service';
import { normalizarPerfil } from '@/src/lib/permissions';

const STATUS_FALLBACK: Status[] = [
  { id: 1, nome: 'Agendado' },
  { id: 2, nome: 'Em Progresso' },
  { id: 3, nome: 'Concluído' },
  { id: 4, nome: 'Cancelado' },
  { id: 5, nome: 'Não Iniciada' },
  { id: 6, nome: 'Em Andamento' },
  { id: 7, nome: 'Bloqueada' },
];

export function useOrdemDetalhe(ordemId: string | number) {
  const router = useRouter();
  const [ordem, setOrdem] = useState<OrdemServico | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acessoNegado, setAcessoNegado] = useState(false);
  const [acaoLoading, setAcaoLoading] = useState(false);

  // Auxiliares
  const [statusList, setStatusList] = useState<Status[]>(STATUS_FALLBACK);
  const [servicosDisponiveis, setServicosDisponiveis] = useState<Servico[]>([]);
  const [servicosLoading, setServicosLoading] = useState(false);
  const [usuariosDisponiveis, setUsuariosDisponiveis] = useState<Usuario[]>([]);
  const [usuariosLoading, setUsuariosLoading] = useState(false);

  // Modal Laudo
  const [modalLaudoAberta, setModalLaudoAberta] = useState(false);
  const [equipamentoSelecionado, setEquipamentoSelecionado] =
    useState<OsEquipamentoItem | null>(null);
  const [textoLaudo, setTextoLaudo] = useState('');
  const [laudoSaving, setLaudoSaving] = useState(false);

  // Modal Histórico de Laudos
  const [modalHistoricoAberta, setModalHistoricoAberta] = useState(false);
  const [laudosHistorico, setLaudosHistorico] = useState<HistoricoLaudo[]>([]);
  const [historicoLoading, setHistoricoLoading] = useState(false);

  // Modal Adicionar Serviço
  const [modalServicoAberta, setModalServicoAberta] = useState(false);
  const [equipamentoIdInput, setEquipamentoIdInput] = useState('');
  const [servicoIdInput, setServicoIdInput] = useState('');
  const [quantidadeInput, setQuantidadeInput] = useState('');
  const [servicoSaving, setServicoSaving] = useState(false);
  const [remocaoServicoId, setRemocaoServicoId] = useState<
    number | string | null
  >(null);

  // Materiais da OS
  const [materiaisDisponiveis, setMateriaisDisponiveis] = useState<Material[]>(
    [],
  );
  const [materiaisLoading, setMateriaisLoading] = useState(false);
  const [modalMaterialAberta, setModalMaterialAberta] = useState(false);
  const [materialIdInput, setMaterialIdInput] = useState('avulso');
  const [materialNomeInput, setMaterialNomeInput] = useState('');
  const [materialValorInput, setMaterialValorInput] = useState('');
  const [materialSaving, setMaterialSaving] = useState(false);
  const [remocaoMaterialId, setRemocaoMaterialId] = useState<number | null>(
    null,
  );

  // Modal Técnico
  const [modalTecnicoAberta, setModalTecnicoAberta] = useState(false);
  const [tecnicoIdInput, setTecnicoIdInput] = useState('');
  const [tecnicoAtualSubstituir, setTecnicoAtualSubstituir] =
    useState<Usuario | null>(null);
  const [tecnicoSaving, setTecnicoSaving] = useState(false);

  // Modal Adicionar Equipamento
  const [modalEquipamentoAberta, setModalEquipamentoAberta] = useState(false);
  const [equipamentosCliente, setEquipamentosCliente] = useState<Equipamento[]>(
    [],
  );
  const [equipamentosClienteLoading, setEquipamentosClienteLoading] =
    useState(false);
  const [equipamentoAdicionarId, setEquipamentoAdicionarId] = useState('');
  const [equipamentoSaving, setEquipamentoSaving] = useState(false);
  const [remocaoEquipamentoId, setRemocaoEquipamentoId] = useState<
    number | string | null
  >(null);

  // Modal Finalizar Atendimento
  const [modalFinalizarAberta, setModalFinalizarAberta] = useState(false);
  const [valorFinal, setValorFinal] = useState('');
  const [observacaoFinal, setObservacaoFinal] = useState('');
  const [finalizandoSalvo, setFinalizandoSalvo] = useState(false);

  // Modal Editar Informações Gerais
  const [modalInfoGeralAberta, setModalInfoGeralAberta] = useState(false);
  const [infoGeralDataAgendamento, setInfoGeralDataAgendamento] = useState('');
  const [infoGeralDescricao, setInfoGeralDescricao] = useState('');
  const [infoGeralObservacao, setInfoGeralObservacao] = useState('');
  const [infoGeralSaving, setInfoGeralSaving] = useState(false);

  // Carregar dados principais da ordem após ações do usuário
  const carregarOrdem = useCallback(async () => {
    if (!ordemId) return;
    try {
      const data = await getOrdemById(ordemId);
      setOrdem(data);
      setError(null);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 403) {
        setAcessoNegado(true);
        setError(null);
        toast.warning('Você não tem mais acesso a esta ordem de serviço.');
        router.replace('/ordens');
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Erro ao buscar ordem de serviço';
      setError(msg);
      toast.error(msg);
    }
  }, [ordemId, router]);

  // Efeito de inicialização com cancelamento seguro
  useEffect(() => {
    let ativo = true;

    async function inicializar() {
      if (!ordemId) return;
      try {
        const [ordemData, statusData] = await Promise.allSettled([
          getOrdemById(ordemId),
          getStatus(),
        ]);

        if (!ativo) return;

        if (ordemData.status === 'fulfilled') {
          setOrdem(ordemData.value);
        } else {
          const reason = ordemData.reason;
          if (reason instanceof ApiError && reason.status === 403) {
            setAcessoNegado(true);
            setError(null);
            toast.warning('Você não tem mais acesso a esta ordem de serviço.');
            router.replace('/ordens');
            return;
          }
          const msg =
            reason instanceof Error
              ? reason.message
              : 'Erro ao buscar ordem de serviço';
          setError(msg);
          toast.error(msg);
        }

        if (statusData.status === 'fulfilled' && statusData.value?.length > 0) {
          setStatusList(statusData.value);
        }
      } catch (err) {
        if (ativo) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Erro ao buscar ordem de serviço';
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    }

    void inicializar();

    return () => {
      ativo = false;
    };
  }, [ordemId, router]);

  // Carregar serviços sob demanda
  const carregarServicos = useCallback(async () => {
    if (servicosDisponiveis.length > 0) return;
    setServicosLoading(true);
    try {
      const lista = await getServicos();
      setServicosDisponiveis(lista);
    } catch (err) {
      console.error('Erro ao carregar serviços:', err);
      toast.error('Não foi possível carregar o catálogo de serviços.');
    } finally {
      setServicosLoading(false);
    }
  }, [servicosDisponiveis.length]);

  // Carregar técnicos sob demanda (filtrando estritamente usuários com perfil de técnico)
  const carregarUsuarios = useCallback(async () => {
    if (usuariosDisponiveis.length > 0) return;
    setUsuariosLoading(true);
    try {
      const lista = await getUsuarios();
      const apenasTecnicos = lista.filter((u) => {
        const perfilNorm = normalizarPerfil(u.role?.nome);
        return perfilNorm === 'tecnico' || u.role_id === 2;
      });
      setUsuariosDisponiveis(apenasTecnicos);
    } catch (err) {
      console.error('Erro ao carregar técnicos:', err);
      toast.error('Não foi possível carregar a lista de técnicos.');
    } finally {
      setUsuariosLoading(false);
    }
  }, [usuariosDisponiveis.length]);

  // Atualizar Status
  const atualizarStatus = async (novoStatusId: number) => {
    if (!ordem) return;
    setAcaoLoading(true);
    try {
      await updateOrdemStatus(ordem.id, novoStatusId);
      toast.success('Status da ordem atualizado com sucesso!');
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao atualizar status.';
      toast.error(msg);
    } finally {
      setAcaoLoading(false);
    }
  };

  // Iniciar Atendimento
  const iniciarAtendimento = async () => {
    if (!ordem) return;
    setAcaoLoading(true);
    try {
      const agora = new Date().toISOString();
      await updateHorarioAtendimento(ordem.id, agora, '');
      await updateOrdemStatus(ordem.id, 2); // Status 2: Em Progresso
      toast.success('Atendimento iniciado com sucesso!');
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao iniciar atendimento.';
      toast.error(msg);
    } finally {
      setAcaoLoading(false);
    }
  };

  // Finalizar Atendimento - Abertura e Envio
  const abrirModalFinalizar = () => {
    if (!ordem) return;
    setValorFinal(ordem.valor_total || '');
    setObservacaoFinal(ordem.observacao || '');
    setModalFinalizarAberta(true);
  };

  const fecharModalFinalizar = () => {
    setModalFinalizarAberta(false);
  };

  const salvarFinalizacao = async () => {
    if (!ordem) return;
    setFinalizandoSalvo(true);
    try {
      const dataInicio =
        ordem.data_inicio_atendimento || new Date().toISOString();
      const agora = new Date().toISOString();

      if (new Date(agora) < new Date(dataInicio)) {
        toast.error(
          'Horário de finalização não pode ser anterior ao início do atendimento.',
        );
        setFinalizandoSalvo(false);
        return;
      }

      await finalizarOrdem(ordem.id, {
        data_inicio_atendimento: dataInicio,
        data_fim_atendimento: agora,
        valor_total: valorFinal.trim() ? valorFinal : undefined,
        observacao: observacaoFinal.trim() ? observacaoFinal : undefined,
      });

      toast.success('Atendimento finalizado com sucesso!');
      setModalFinalizarAberta(false);
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao finalizar atendimento.';
      toast.error(msg);
    } finally {
      setFinalizandoSalvo(false);
    }
  };

  // Laudos
  const abrirModalLaudo = (equip: OsEquipamentoItem) => {
    setEquipamentoSelecionado(equip);
    setTextoLaudo(equip.laudo || '');
    setModalLaudoAberta(true);
  };

  const fecharModalLaudo = () => {
    setModalLaudoAberta(false);
    setEquipamentoSelecionado(null);
    setTextoLaudo('');
  };

  const salvarLaudo = async () => {
    if (!ordem || !equipamentoSelecionado || !textoLaudo.trim()) return;
    setLaudoSaving(true);
    try {
      await updateLaudoEquipamento(
        ordem.id,
        equipamentoSelecionado.id,
        textoLaudo.trim(),
      );
      toast.success('Laudo técnico salvo com sucesso!');
      fecharModalLaudo();
      await carregarOrdem();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar laudo.';
      toast.error(msg);
    } finally {
      setLaudoSaving(false);
    }
  };

  // Histórico de Laudos
  const abrirModalHistorico = async (equip: OsEquipamentoItem) => {
    setEquipamentoSelecionado(equip);
    setHistoricoLoading(true);
    setModalHistoricoAberta(true);
    try {
      const laudos = await getHistoricoLaudos(equip.id);
      setLaudosHistorico(laudos);
    } catch (err) {
      console.error('Erro ao carregar histórico:', err);
      toast.error('Erro ao carregar histórico de laudos.');
      setLaudosHistorico([]);
    } finally {
      setHistoricoLoading(false);
    }
  };

  const fecharModalHistorico = () => {
    setModalHistoricoAberta(false);
    setEquipamentoSelecionado(null);
    setLaudosHistorico([]);
  };

  // Serviços
  const abrirModalAdicionarServico = () => {
    const eqUnico =
      ordem?.equipamentos.length === 1
        ? String(
            ordem.equipamentos[0].equipamento_id || ordem.equipamentos[0].id,
          )
        : '';
    setEquipamentoIdInput(eqUnico);
    setServicoIdInput('');
    setQuantidadeInput('');
    void carregarServicos();
    setModalServicoAberta(true);
  };

  const fecharModalAdicionarServico = () => {
    setModalServicoAberta(false);
    setEquipamentoIdInput('');
    setServicoIdInput('');
    setQuantidadeInput('');
  };

  const salvarServico = async () => {
    if (!ordem || !equipamentoIdInput.trim() || !servicoIdInput.trim()) return;
    setServicoSaving(true);
    try {
      const equipId = Number(equipamentoIdInput);
      const servicoId = Number(servicoIdInput);
      const equip = ordem.equipamentos.find(
        (e) => Number(e.equipamento_id || e.id) === equipId,
      );
      const servico = servicosDisponiveis.find((s) => s.id === servicoId);
      const valorPorAndar =
        equip?.andar_id !== undefined
          ? servico?.valores_por_andares?.find(
              (v) => Number(v.andar_id) === Number(equip.andar_id),
            )
          : undefined;

      const qtd = quantidadeInput === '' ? undefined : Number(quantidadeInput);
      await addServicoOrdem(ordem.id, {
        equipamento_id: equipId,
        ...(valorPorAndar
          ? { valor_por_andar_id: valorPorAndar.id }
          : { servico_id: servicoId }),
        quantidade: qtd,
      });
      toast.success('Serviço adicionado com sucesso!');
      fecharModalAdicionarServico();
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao adicionar serviço.';
      toast.error(msg);
    } finally {
      setServicoSaving(false);
    }
  };

  const removerServico = async (servicoId: number | string) => {
    if (!ordem) return;
    setRemocaoServicoId(servicoId);
    try {
      await removeServicoOrdem(ordem.id, servicoId);
      toast.success('Serviço removido com sucesso!');
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao remover serviço.';
      toast.error(msg);
    } finally {
      setRemocaoServicoId(null);
    }
  };

  const abrirModalAdicionarMaterial = () => {
    setMaterialIdInput('avulso');
    setMaterialNomeInput('');
    setMaterialValorInput('');
    setModalMaterialAberta(true);
    if (materiaisDisponiveis.length > 0) return;
    setMateriaisLoading(true);
    void getMateriais()
      .then(setMateriaisDisponiveis)
      .catch(() => {
        toast.error('Não foi possível carregar o catálogo de materiais.');
      })
      .finally(() => setMateriaisLoading(false));
  };

  const selecionarMaterial = (id: string) => {
    setMaterialIdInput(id);
    if (id === 'avulso' || !id) {
      setMaterialNomeInput('');
      setMaterialValorInput('');
      return;
    }
    const material = materiaisDisponiveis.find(
      (item) => String(item.id) === id,
    );
    setMaterialNomeInput(material?.nome ?? '');
    setMaterialValorInput(
      material?.valor_referencia == null
        ? '0'
        : String(material.valor_referencia),
    );
  };

  const fecharModalAdicionarMaterial = () => {
    setModalMaterialAberta(false);
    setMaterialIdInput('avulso');
    setMaterialNomeInput('');
    setMaterialValorInput('');
  };

  const salvarMaterial = async () => {
    if (!ordem || !materialNomeInput.trim() || materialValorInput.trim() === '')
      return;
    const valor = Number(materialValorInput);
    if (!Number.isFinite(valor) || valor < 0) return;
    const input: MaterialOrdemInput = {
      material_id:
        materialIdInput === 'avulso' ? null : Number(materialIdInput),
      nome_material: materialNomeInput.trim(),
      valor,
    };
    setMaterialSaving(true);
    try {
      await addMaterialOrdem(ordem.id, input);
      toast.success('Material lançado na ordem de serviço.');
      fecharModalAdicionarMaterial();
      await carregarOrdem();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Erro ao lançar material.',
      );
    } finally {
      setMaterialSaving(false);
    }
  };

  const removerMaterial = async (itemId: number) => {
    if (!ordem) return;
    setRemocaoMaterialId(itemId);
    try {
      await removeMaterialOrdem(ordem.id, itemId);
      toast.success('Material removido da ordem de serviço.');
      await carregarOrdem();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Erro ao remover material.',
      );
    } finally {
      setRemocaoMaterialId(null);
    }
  };

  // Técnicos
  const abrirModalTecnico = (tecnicoAtual?: Usuario | null) => {
    setTecnicoAtualSubstituir(tecnicoAtual || null);
    setTecnicoIdInput(tecnicoAtual?.id ? String(tecnicoAtual.id) : '');
    void carregarUsuarios();
    setModalTecnicoAberta(true);
  };

  const fecharModalTecnico = () => {
    setModalTecnicoAberta(false);
    setTecnicoIdInput('');
    setTecnicoAtualSubstituir(null);
  };

  const salvarTecnico = async () => {
    if (!ordem || !tecnicoIdInput.trim()) return;
    setTecnicoSaving(true);
    try {
      const novoId = tecnicoIdInput.trim();
      // Se estiver substituindo um técnico existente por um diferente
      if (
        tecnicoAtualSubstituir?.id &&
        String(tecnicoAtualSubstituir.id) !== novoId
      ) {
        await removeTecnicoOrdem(ordem.id, tecnicoAtualSubstituir.id);
      }
      await addTecnicoOrdem(ordem.id, novoId);
      toast.success('Técnico atribuído com sucesso!');
      fecharModalTecnico();
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao atribuir técnico.';
      toast.error(msg);
    } finally {
      setTecnicoSaving(false);
    }
  };

  const removerTecnico = async (tecnicoId?: string | number) => {
    if (!ordem) return;
    const targetId =
      tecnicoId ??
      ordem.tecnico_responsavel?.id ??
      (ordem.tecnicos && ordem.tecnicos.length > 0
        ? ordem.tecnicos[0]?.id
        : undefined);
    if (!targetId) return;
    setTecnicoSaving(true);
    try {
      await removeTecnicoOrdem(ordem.id, targetId);
      toast.success('Técnico desvinculado com sucesso!');
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao desvincular técnico.';
      toast.error(msg);
    } finally {
      setTecnicoSaving(false);
    }
  };

  // Equipamentos da OS
  const abrirModalAdicionarEquipamento = () => {
    setEquipamentoAdicionarId('');
    setModalEquipamentoAberta(true);
    const clienteId = ordem?.cliente?.id;
    if (!clienteId) {
      setEquipamentosCliente([]);
      return;
    }
    setEquipamentosClienteLoading(true);
    void getEquipamentosByCliente(clienteId)
      .then(setEquipamentosCliente)
      .catch(() => {
        toast.error('Não foi possível carregar os equipamentos do cliente.');
        setEquipamentosCliente([]);
      })
      .finally(() => setEquipamentosClienteLoading(false));
  };

  const fecharModalAdicionarEquipamento = () => {
    setModalEquipamentoAberta(false);
    setEquipamentoAdicionarId('');
  };

  const salvarEquipamento = async (equipamentoIdOverride?: number | string) => {
    if (!ordem) return;
    const targetId = equipamentoIdOverride ?? equipamentoAdicionarId;
    const novoId = Number(targetId);
    if (!Number.isFinite(novoId) || novoId <= 0) return;

    setEquipamentoSaving(true);
    try {
      await addEquipamentoOrdem(ordem.id, novoId);
      toast.success('Equipamento vinculado à ordem de serviço!');
      fecharModalAdicionarEquipamento();
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao vincular equipamento.';
      toast.error(msg);
    } finally {
      setEquipamentoSaving(false);
    }
  };

  const removerEquipamento = async (equipamentoId: number | string) => {
    if (!ordem) return;
    setRemocaoEquipamentoId(equipamentoId);
    try {
      await removeEquipamentoOrdem(ordem.id, equipamentoId);
      toast.success('Equipamento removido da ordem de serviço!');
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao remover equipamento.';
      toast.error(msg);
    } finally {
      setRemocaoEquipamentoId(null);
    }
  };

  const aoCadastrarNovoEquipamento = async (novoEquipamento: Equipamento) => {
    setEquipamentosCliente((prev) => [...prev, novoEquipamento]);
    await salvarEquipamento(novoEquipamento.id);
  };

  // Editar Informações Gerais
  const abrirModalInfoGeral = () => {
    if (!ordem) return;
    setInfoGeralDataAgendamento(
      formatarParaInputDateTimeLocal(ordem.data_agendamento),
    );
    setInfoGeralDescricao(ordem.descricao || '');
    setInfoGeralObservacao(ordem.observacao || '');
    setModalInfoGeralAberta(true);
  };

  const fecharModalInfoGeral = () => {
    setModalInfoGeralAberta(false);
  };

  const salvarInfoGeral = async () => {
    if (!ordem) return;
    setInfoGeralSaving(true);
    try {
      await updateOrdem(ordem.id, {
        data_agendamento: infoGeralDataAgendamento || null,
        descricao: infoGeralDescricao.trim(),
        observacao: infoGeralObservacao.trim(),
      });
      toast.success('Informações gerais atualizadas com sucesso!');
      fecharModalInfoGeral();
      await carregarOrdem();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao atualizar informações gerais.';
      toast.error(msg);
    } finally {
      setInfoGeralSaving(false);
    }
  };

  // Contato WhatsApp
  const contatarClienteWhatsApp = () => {
    if (!ordem?.cliente) return;
    const numeroOriginal = ordem.cliente.telefones?.find(() => true)?.numero;
    if (!numeroOriginal) {
      toast.error('Cliente não possui telefone cadastrado.');
      return;
    }
    const digits = String(numeroOriginal).replace(/\D/g, '');
    if (!digits) {
      toast.error('Telefone do cliente é inválido.');
      return;
    }
    let phone = digits;
    if (!phone.startsWith('55') && phone.length <= 11) {
      phone = `55${phone}`;
    }
    window.open(`https://wa.me/${phone}`, '_blank', 'noopener,noreferrer');
  };

  return {
    ordem,
    loading,
    error,
    acessoNegado,
    acaoLoading,
    recarregar: carregarOrdem,
    statusList,
    atualizarStatus,
    iniciarAtendimento,
    // Finalização
    modalFinalizarAberta,
    valorFinal,
    setValorFinal,
    observacaoFinal,
    setObservacaoFinal,
    finalizandoSalvo,
    abrirModalFinalizar,
    fecharModalFinalizar,
    salvarFinalizacao,
    // Laudos
    modalLaudoAberta,
    equipamentoSelecionado,
    textoLaudo,
    setTextoLaudo,
    laudoSaving,
    abrirModalLaudo,
    fecharModalLaudo,
    salvarLaudo,
    // Histórico de Laudos
    modalHistoricoAberta,
    laudosHistorico,
    historicoLoading,
    abrirModalHistorico,
    fecharModalHistorico,
    // Serviços
    servicosDisponiveis,
    servicosLoading,
    modalServicoAberta,
    equipamentoIdInput,
    setEquipamentoIdInput,
    servicoIdInput,
    setServicoIdInput,
    quantidadeInput,
    setQuantidadeInput,
    servicoSaving,
    remocaoServicoId,
    abrirModalAdicionarServico,
    fecharModalAdicionarServico,
    salvarServico,
    removerServico,
    materiaisDisponiveis,
    materiaisLoading,
    modalMaterialAberta,
    materialIdInput,
    materialNomeInput,
    materialValorInput,
    materialSaving,
    remocaoMaterialId,
    abrirModalAdicionarMaterial,
    fecharModalAdicionarMaterial,
    selecionarMaterial,
    setMaterialNomeInput,
    setMaterialValorInput,
    salvarMaterial,
    removerMaterial,
    // Técnicos
    usuariosDisponiveis,
    usuariosLoading,
    modalTecnicoAberta,
    tecnicoIdInput,
    setTecnicoIdInput,
    tecnicoSaving,
    abrirModalTecnico,
    fecharModalTecnico,
    salvarTecnico,
    removerTecnico,
    // Equipamentos
    modalEquipamentoAberta,
    equipamentosCliente,
    equipamentosClienteLoading,
    equipamentoAdicionarId,
    setEquipamentoAdicionarId,
    equipamentoSaving,
    remocaoEquipamentoId,
    abrirModalAdicionarEquipamento,
    fecharModalAdicionarEquipamento,
    salvarEquipamento,
    removerEquipamento,
    aoCadastrarNovoEquipamento,
    // Informações Gerais
    modalInfoGeralAberta,
    infoGeralDataAgendamento,
    setInfoGeralDataAgendamento,
    infoGeralDescricao,
    setInfoGeralDescricao,
    infoGeralObservacao,
    setInfoGeralObservacao,
    infoGeralSaving,
    abrirModalInfoGeral,
    fecharModalInfoGeral,
    salvarInfoGeral,
    // Contato
    contatarClienteWhatsApp,
  };
}
