'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@/src/lib/zod-resolver';
import {
  criarOrdemFormSchema,
  resolverStatusIdPorNome,
  type CriarOrdemFormData,
  type CriarOrdemServicoPayload,
  type Status,
  type Prioridade,
} from '@/src/types/ordem';
import type { Servico } from '@/src/types/servico';
import type { Cliente } from '@/src/types/cliente';
import type { Usuario } from '@/src/types/usuario';
import type { Equipamento } from '@/src/types/equipamento';
import type { Material, MaterialOrdemInput } from '@/src/types/material';
import { getClientes } from '@/src/services/clientes.service';
import { getUsuarios } from '@/src/services/usuarios.service';
import { getServicos } from '@/src/services/servicos.service';
import { getStatus } from '@/src/services/status.service';
import { getPrioridades } from '@/src/services/prioridades.service';
import { getEquipamentosByCliente } from '@/src/services/equipamentos.service';
import { getMateriais } from '@/src/services/materiais.service';
import { createOrdem } from '@/src/services/ordens.service';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { toast } from 'sonner';

interface UseOrdemFormProps {
  onSuccess?: () => void;
}

function calcularDataVencimentoPadrao(dias?: number | null): string {
  if (!dias || dias <= 0) return '';
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data.toISOString().split('T')[0];
}

export function useOrdemForm({ onSuccess }: UseOrdemFormProps = {}) {
  const { configuracoes } = useConfiguracoes();
  const [salvando, setSalvando] = useState(false);
  const [loadingDados, setLoadingDados] = useState(true);
  const [loadingEquipamentos, setLoadingEquipamentos] = useState(false);

  // Listas de apoio
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [tecnicos, setTecnicos] = useState<Usuario[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [statusList, setStatusList] = useState<Status[]>([]);
  const [prioridadesList, setPrioridadesList] = useState<Prioridade[]>([]);
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([]);
  const [materiais, setMateriais] = useState<Material[]>([]);
  const [materiaisSelecionados, setMateriaisSelecionados] = useState<
    MaterialOrdemInput[]
  >([]);

  const form = useForm<CriarOrdemFormData>({
    resolver: zodResolver(criarOrdemFormSchema),
    defaultValues: {
      cliente_id: 0,
      endereco_id: 0,
      prioridade_id: 0,
      data_agendamento: '',
      data_vencimento: calcularDataVencimentoPadrao(
        configuracoes.os_prazo_vencimento_padrao_dias,
      ),
      descricao: '',
      observacao: '',
      os_servicos: [],
      equipamento_ids: [],
      tecnico_ids: [],
      custo_estimado: 0,
    },
  });

  const clienteIdSelecionado = useWatch({
    control: form.control,
    name: 'cliente_id',
  });

  const watchedOsServicos = useWatch({
    control: form.control,
    name: 'os_servicos',
  });
  const osServicosSelecionados = useMemo(
    () => watchedOsServicos || [],
    [watchedOsServicos],
  );

  const watchedEquipamentoIds = useWatch({
    control: form.control,
    name: 'equipamento_ids',
  });
  const equipamentoIdsSelecionados = useMemo(
    () => watchedEquipamentoIds || [],
    [watchedEquipamentoIds],
  );

  const watchedTecnicoIds = useWatch({
    control: form.control,
    name: 'tecnico_ids',
  });
  const tecnicoIdsSelecionados = useMemo(
    () => watchedTecnicoIds || [],
    [watchedTecnicoIds],
  );

  // Carregar dados de apoio iniciais
  useEffect(() => {
    let ativo = true;

    async function carregarApoio() {
      try {
        setLoadingDados(true);
        const [
          clientesData,
          usuariosData,
          servicosData,
          statusData,
          prioridadesData,
          materiaisData,
        ] = await Promise.all([
          getClientes(),
          getUsuarios(),
          getServicos(),
          getStatus(),
          getPrioridades(),
          getMateriais(),
        ]);

        if (ativo) {
          setClientes(clientesData);
          // Filtra apenas usuários com perfil técnico para atribuição de OS
          const apenasTecnicos = usuariosData.filter(
            (u) =>
              (u.role?.nome || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase() === 'tecnico',
          );
          setTecnicos(apenasTecnicos);
          setServicos(servicosData);
          setStatusList(statusData);
          setPrioridadesList(prioridadesData);
          setMateriais(materiaisData);

          // Pré-seleciona prioridade padrão configurada ou primeira disponível
          if (prioridadesData.length > 0) {
            const padraoId = configuracoes.os_prioridade_padrao_id;
            const prioridadeValida = padraoId
              ? prioridadesData.find((p) => Number(p.id) === Number(padraoId))
              : undefined;
            form.setValue(
              'prioridade_id',
              Number(prioridadeValida?.id ?? prioridadesData[0].id),
            );
          }
        }
      } catch (err) {
        if (ativo) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Erro ao carregar dados do formulário';
          toast.error(msg);
        }
      } finally {
        if (ativo) {
          setLoadingDados(false);
        }
      }
    }

    void carregarApoio();

    return () => {
      ativo = false;
    };
  }, [form, configuracoes.os_prioridade_padrao_id]);

  // Cliente selecionado no formulário
  const clienteAtual = useMemo(() => {
    if (!clienteIdSelecionado) return null;
    return clientes.find((c) => c.id === Number(clienteIdSelecionado)) || null;
  }, [clientes, clienteIdSelecionado]);

  // Seleção e reset de dados dependentes do cliente
  const onClienteChange = useCallback(
    (novoClienteId: number) => {
      form.setValue('cliente_id', novoClienteId, { shouldValidate: true });
      if (!novoClienteId || novoClienteId <= 0) {
        setEquipamentos([]);
        form.setValue('endereco_id', 0);
        form.setValue('equipamento_ids', []);
        return;
      }

      const cliente = clientes.find((c) => c.id === novoClienteId);
      const enderecos = cliente?.enderecos || [];
      if (enderecos.length === 1 && enderecos[0].id) {
        form.setValue('endereco_id', Number(enderecos[0].id), {
          shouldValidate: true,
        });
      } else {
        form.setValue('endereco_id', 0);
      }
      form.setValue('equipamento_ids', []);
    },
    [form, clientes],
  );

  // Carregar equipamentos do cliente quando selecionado
  useEffect(() => {
    if (!clienteIdSelecionado || Number(clienteIdSelecionado) <= 0) {
      return;
    }

    let ativo = true;

    async function buscarEquipamentos() {
      try {
        setLoadingEquipamentos(true);
        const eqData = await getEquipamentosByCliente(clienteIdSelecionado);
        if (ativo) {
          setEquipamentos(eqData);
        }
      } catch {
        if (ativo) {
          setEquipamentos([]);
        }
      } finally {
        if (ativo) {
          setLoadingEquipamentos(false);
        }
      }
    }

    void buscarEquipamentos();

    return () => {
      ativo = false;
    };
  }, [clienteIdSelecionado]);

  // Cálculo do total de serviços em tempo real baseado em valor_por_andar_id
  const valorTotalServicos = useMemo(() => {
    if (!osServicosSelecionados.length) return 0;

    const mapaValores = new Map<number, number>();
    for (const servico of servicos) {
      for (const vpa of servico.valores_por_andares || []) {
        mapaValores.set(Number(vpa.id), Number(vpa.valor) || 0);
      }
    }

    return osServicosSelecionados.reduce((acc, item) => {
      const valorUnitario =
        mapaValores.get(Number(item.valor_por_andar_id)) || 0;
      const qtd = Number(item.quantidade) || 1;
      return acc + valorUnitario * qtd;
    }, 0);
  }, [servicos, osServicosSelecionados]);

  const valorTotalMateriais = useMemo(
    () =>
      materiaisSelecionados.reduce(
        (total, item) => total + Number(item.valor || 0),
        0,
      ),
    [materiaisSelecionados],
  );

  const valorTotalItens = valorTotalServicos + valorTotalMateriais;

  // Atualiza custo_estimado no form sempre que serviços mudarem
  useEffect(() => {
    form.setValue('custo_estimado', valorTotalItens);
  }, [valorTotalItens, form]);

  const adicionarMaterial = useCallback((item: MaterialOrdemInput) => {
    setMateriaisSelecionados((atuais) => [...atuais, item]);
  }, []);

  const removerMaterial = useCallback((indice: number) => {
    setMateriaisSelecionados((atuais) => atuais.filter((_, i) => i !== indice));
  }, []);

  // Ações de alternância de IDs
  const toggleServicoEquipamento = useCallback(
    (equipamentoId: number, valorPorAndarId: number) => {
      const atuais = form.getValues('os_servicos') || [];
      const existe = atuais.some(
        (item) =>
          item.equipamento_id === equipamentoId &&
          item.valor_por_andar_id === valorPorAndarId,
      );
      const novos = existe
        ? atuais.filter(
            (item) =>
              !(
                item.equipamento_id === equipamentoId &&
                item.valor_por_andar_id === valorPorAndarId
              ),
          )
        : [
            ...atuais,
            {
              equipamento_id: equipamentoId,
              valor_por_andar_id: valorPorAndarId,
              quantidade: 1,
            },
          ];
      form.setValue('os_servicos', novos, { shouldValidate: true });
    },
    [form],
  );

  const toggleEquipamento = useCallback(
    (equipamentoId: number) => {
      const atuais = form.getValues('equipamento_ids') || [];
      const removendo = atuais.includes(equipamentoId);
      const novos = removendo
        ? atuais.filter((id) => id !== equipamentoId)
        : [...atuais, equipamentoId];
      form.setValue('equipamento_ids', novos, { shouldValidate: true });

      if (removendo) {
        const servicosAtuais = form.getValues('os_servicos') || [];
        form.setValue(
          'os_servicos',
          servicosAtuais.filter((s) => s.equipamento_id !== equipamentoId),
          { shouldValidate: true },
        );
      }
    },
    [form],
  );

  const toggleTecnico = useCallback(
    (tecnicoId: number) => {
      const atuais = form.getValues('tecnico_ids') || [];
      const novos = atuais.includes(tecnicoId)
        ? atuais.filter((id) => id !== tecnicoId)
        : [...atuais, tecnicoId];
      form.setValue('tecnico_ids', novos, { shouldValidate: true });
    },
    [form],
  );

  const adicionarNovoEquipamento = useCallback(
    (novoEq: Equipamento) => {
      setEquipamentos((prev) => [novoEq, ...prev]);
      const idNum = Number(novoEq.id);
      const atuais = form.getValues('equipamento_ids') || [];
      if (!atuais.includes(idNum)) {
        form.setValue('equipamento_ids', [...atuais, idNum], {
          shouldValidate: true,
        });
      }
    },
    [form],
  );

  const adicionarNovoCliente = useCallback(
    async (novoCliente?: Cliente) => {
      if (novoCliente?.id) {
        const novoId = Number(novoCliente.id);
        setClientes((prev) => [
          novoCliente,
          ...prev.filter((c) => c.id !== novoId),
        ]);
        form.setValue('cliente_id', novoId, { shouldValidate: true });

        const enderecos = novoCliente.enderecos || [];
        if (enderecos.length === 1 && enderecos[0].id) {
          form.setValue('endereco_id', Number(enderecos[0].id), {
            shouldValidate: true,
          });
        } else {
          form.setValue('endereco_id', 0);
        }
        form.setValue('equipamento_ids', []);
        return;
      }

      try {
        const lista = await getClientes();
        setClientes(lista);
      } catch {
        // Silencioso: lista será mantida caso falhe
      }
    },
    [form],
  );

  const setEquipamentosSelecionados = useCallback(
    (ids: number[]) => {
      form.setValue('equipamento_ids', ids, { shouldValidate: true });
      const servicosAtuais = form.getValues('os_servicos') || [];
      const filtrados = servicosAtuais.filter((s) =>
        ids.includes(Number(s.equipamento_id)),
      );
      if (filtrados.length !== servicosAtuais.length) {
        form.setValue('os_servicos', filtrados, { shouldValidate: true });
      }
    },
    [form],
  );

  const setServicosPorEquipamento = useCallback(
    (equipamentoId: number, valorPorAndarIds: number[]) => {
      const atuais = form.getValues('os_servicos') || [];
      const outrosEquipamentos = atuais.filter(
        (item) => Number(item.equipamento_id) !== equipamentoId,
      );
      const atuaisDoEquipamento = atuais.filter(
        (item) => Number(item.equipamento_id) === equipamentoId,
      );

      const novosDoEquipamento = valorPorAndarIds.map((vpaId) => {
        const existente = atuaisDoEquipamento.find(
          (item) => Number(item.valor_por_andar_id) === vpaId,
        );
        return (
          existente ?? {
            equipamento_id: equipamentoId,
            valor_por_andar_id: vpaId,
            quantidade: 1,
          }
        );
      });

      form.setValue(
        'os_servicos',
        [...outrosEquipamentos, ...novosDoEquipamento],
        {
          shouldValidate: true,
        },
      );
    },
    [form],
  );

  const atualizarQuantidadeServico = useCallback(
    (equipamentoId: number, valorPorAndarId: number, quantidade: number) => {
      const qtdValida = Math.max(1, Math.floor(quantidade) || 1);
      const atuais = form.getValues('os_servicos') || [];
      const novos = atuais.map((item) =>
        Number(item.equipamento_id) === equipamentoId &&
        Number(item.valor_por_andar_id) === valorPorAndarId
          ? { ...item, quantidade: qtdValida }
          : item,
      );
      form.setValue('os_servicos', novos, { shouldValidate: true });
    },
    [form],
  );

  const setTecnicosSelecionados = useCallback(
    (ids: number[]) => {
      form.setValue('tecnico_ids', ids, { shouldValidate: true });
    },
    [form],
  );

  const onSubmit = async (data: CriarOrdemFormData) => {
    try {
      setSalvando(true);

      const payload: CriarOrdemServicoPayload = {
        ordem_servico: {
          cliente_id: Number(data.cliente_id),
          endereco_id: Number(data.endereco_id),
          user_ids: data.tecnico_ids.map(Number),
          tecnico_ids: data.tecnico_ids.map(Number),
          equipamento_ids: data.equipamento_ids.map(Number),
          os_servicos_attributes: data.os_servicos.map((s) => ({
            equipamento_id: Number(s.equipamento_id),
            valor_por_andar_id: Number(s.valor_por_andar_id),
            quantidade: Number(s.quantidade) || 1,
          })),
          descricao: data.descricao?.trim() || undefined,
          observacao: data.observacao?.trim() || undefined,
          status_id: resolverStatusIdPorNome(statusList, 'nao_iniciada'),
          prioridade_id: Number(data.prioridade_id),
          data_agendamento: data.data_agendamento || undefined,
          data_vencimento: data.data_vencimento || undefined,
          custo_estimado: valorTotalItens,
          os_materiais_attributes: materiaisSelecionados,
        },
      };

      await createOrdem(payload);
      toast.success('Ordem de serviço criada com sucesso!');
      form.reset();
      setMateriaisSelecionados([]);
      onSuccess?.();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao criar ordem de serviço';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return {
    form,
    salvando,
    loadingDados,
    loadingEquipamentos,
    clientes,
    clienteAtual,
    tecnicos,
    servicos,
    statusList,
    prioridadesList,
    equipamentos,
    materiais,
    materiaisSelecionados,
    adicionarMaterial,
    removerMaterial,
    osServicosSelecionados,
    equipamentoIdsSelecionados,
    tecnicoIdsSelecionados,
    valorTotalServicos,
    valorTotalMateriais,
    valorTotalItens,
    onClienteChange,
    toggleServicoEquipamento,
    toggleEquipamento,
    toggleTecnico,
    setEquipamentosSelecionados,
    setServicosPorEquipamento,
    atualizarQuantidadeServico,
    setTecnicosSelecionados,
    adicionarNovoEquipamento,
    adicionarNovoCliente,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
