'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@/src/lib/zod-resolver';
import { DADOS_EMPRESA } from '@/src/lib/empresa';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import {
  orcamentoFormSchema,
  type AtualizarOrcamentoPayload,
  type CriarOrcamentoPayload,
  type Orcamento,
  type OrcamentoFormData,
  type OrcamentoMaterialInput,
  type OrcamentoServicoInput,
} from '@/src/types/orcamento';
import type { Andar } from '@/src/types/andar';
import type { Servico } from '@/src/types/servico';
import type { Cliente } from '@/src/types/cliente';
import type { Equipamento } from '@/src/types/equipamento';
import type { Material, MaterialOrdemInput } from '@/src/types/material';
import { getAndares } from '@/src/services/andares.service';
import { getClientes } from '@/src/services/clientes.service';
import { getServicos } from '@/src/services/servicos.service';
import { getEquipamentosByCliente } from '@/src/services/equipamentos.service';
import { getMateriais } from '@/src/services/materiais.service';
import {
  createOrcamento,
  updateOrcamento,
} from '@/src/services/orcamentos.service';
import { toast } from 'sonner';

export interface MaterialOrcamentoFormItem extends MaterialOrdemInput {
  id?: number;
}

interface UseOrcamentoFormProps {
  orcamentoInicial?: Orcamento | null;
  onSuccess?: () => void;
}

function calcularDataValidadePadrao(
  validadeDias: number = DADOS_EMPRESA.validadePadraoDias,
): string {
  const data = new Date();
  data.setDate(data.getDate() + validadeDias);
  return data.toISOString().split('T')[0];
}

function normalizarDataInput(dataStr?: string | null): string {
  if (!dataStr) return '';
  return dataStr.split('T')[0];
}

export function useOrcamentoForm({
  orcamentoInicial,
  onSuccess,
}: UseOrcamentoFormProps = {}) {
  const { configuracoes } = useConfiguracoes();
  const isEdicao = Boolean(orcamentoInicial?.id);
  const isAprovado = orcamentoInicial?.status === 'aprovado';

  const [salvando, setSalvando] = useState(false);
  const [loadingDados, setLoadingDados] = useState(true);
  const [loadingEquipamentos, setLoadingEquipamentos] = useState(false);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [andares, setAndares] = useState<Andar[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([]);
  const [materiais, setMateriais] = useState<Material[]>([]);
  const [materiaisSelecionados, setMateriaisSelecionados] = useState<
    MaterialOrcamentoFormItem[]
  >(() =>
    (orcamentoInicial?.materiais || []).map((m) => ({
      id: m.id,
      material_id: m.material_id,
      nome_material: m.nome,
      valor: Number(m.valor) || 0,
    })),
  );

  const form = useForm<OrcamentoFormData>({
    resolver: zodResolver(orcamentoFormSchema),
    defaultValues: {
      cliente_id: orcamentoInicial?.cliente?.id ?? 0,
      endereco_id: orcamentoInicial?.endereco?.id ?? 0,
      data_validade: orcamentoInicial
        ? normalizarDataInput(orcamentoInicial.data_validade)
        : calcularDataValidadePadrao(
            configuracoes.orcamento_validade_padrao_dias,
          ),
      desconto: orcamentoInicial ? Number(orcamentoInicial.desconto) || 0 : 0,
      condicoes_pagamento:
        orcamentoInicial?.condicoes_pagamento ??
        configuracoes.orcamento_condicoes_pagamento_padrao ??
        DADOS_EMPRESA.condicoesPadrao,
      observacao:
        orcamentoInicial?.observacao ??
        configuracoes.orcamento_observacao_padrao ??
        '',
      equipamento_ids: (orcamentoInicial?.equipamentos || []).map((eq) =>
        Number(eq.equipamento_id ?? eq.id),
      ),
      orcamento_servicos: (orcamentoInicial?.servicos || []).map((srv) => ({
        id: srv.id,
        equipamento_id: srv.equipamento_id ? Number(srv.equipamento_id) : null,
        valor_por_andar_id: Number(srv.valor_por_andar_id),
        quantidade: Number(srv.quantidade) || 1,
      })),
    },
  });

  const clienteIdSelecionado = useWatch({
    control: form.control,
    name: 'cliente_id',
  });

  const watchedServicos = useWatch({
    control: form.control,
    name: 'orcamento_servicos',
  });
  const orcamentoServicosSelecionados = useMemo(
    () => watchedServicos || [],
    [watchedServicos],
  );

  const watchedEquipamentoIds = useWatch({
    control: form.control,
    name: 'equipamento_ids',
  });
  const equipamentoIdsSelecionados = useMemo(
    () => watchedEquipamentoIds || [],
    [watchedEquipamentoIds],
  );

  const watchedDesconto = useWatch({
    control: form.control,
    name: 'desconto',
  });

  useEffect(() => {
    let ativo = true;

    async function carregarApoio() {
      try {
        setLoadingDados(true);
        const [clientesData, andaresData, servicosData, materiaisData] =
          await Promise.all([
            getClientes(),
            getAndares(),
            getServicos(),
            getMateriais(),
          ]);

        if (ativo) {
          setClientes(clientesData);
          setAndares(andaresData);
          setServicos(servicosData);
          setMateriais(materiaisData);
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
  }, []);

  const clienteAtual = useMemo(() => {
    if (!clienteIdSelecionado) return null;
    return clientes.find((c) => c.id === Number(clienteIdSelecionado)) || null;
  }, [clientes, clienteIdSelecionado]);

  const onClienteChange = useCallback(
    (novoClienteId: number) => {
      form.setValue('cliente_id', novoClienteId, { shouldValidate: true });
      const atuais = form.getValues('orcamento_servicos') || [];
      const servicosPreservados = isAprovado
        ? atuais.map((s) => ({ ...s, equipamento_id: null }))
        : atuais.filter((s) => !s.equipamento_id);

      if (!novoClienteId || novoClienteId <= 0) {
        setEquipamentos([]);
        form.setValue('endereco_id', 0);
        form.setValue('equipamento_ids', []);
        form.setValue('orcamento_servicos', servicosPreservados, {
          shouldValidate: true,
        });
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
      form.setValue('orcamento_servicos', servicosPreservados, {
        shouldValidate: true,
      });
    },
    [form, clientes, isAprovado],
  );

  useEffect(() => {
    if (!clienteIdSelecionado || Number(clienteIdSelecionado) <= 0) {
      return;
    }

    let ativo = true;

    async function buscarEquipamentos() {
      try {
        setLoadingEquipamentos(true);
        const eqData = await getEquipamentosByCliente(
          Number(clienteIdSelecionado),
        );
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

  const valorTotalServicos = useMemo(() => {
    if (!orcamentoServicosSelecionados.length) return 0;

    const mapaValores = new Map<number, number>();
    for (const servico of servicos) {
      for (const vpa of servico.valores_por_andares || []) {
        mapaValores.set(Number(vpa.id), Number(vpa.valor) || 0);
      }
    }

    return orcamentoServicosSelecionados.reduce((acc, item) => {
      const valorUnitario =
        mapaValores.get(Number(item.valor_por_andar_id)) || 0;
      const qtd = Number(item.quantidade) || 1;
      return acc + valorUnitario * qtd;
    }, 0);
  }, [servicos, orcamentoServicosSelecionados]);

  const valorTotalMateriais = useMemo(
    () =>
      materiaisSelecionados.reduce(
        (total, item) => total + Number(item.valor || 0),
        0,
      ),
    [materiaisSelecionados],
  );

  const subtotalBruto = valorTotalServicos + valorTotalMateriais;
  const descontoNumerico = Math.max(0, Number(watchedDesconto) || 0);
  const valorTotalFinal = Math.max(0, subtotalBruto - descontoNumerico);

  const andaresPermitidosIds = useMemo(() => {
    const ids = new Set<number>();
    for (const item of orcamentoServicosSelecionados) {
      let encontrado = false;
      for (const srv of servicos) {
        const vpa = srv.valores_por_andares?.find(
          (v) => Number(v.id) === Number(item.valor_por_andar_id),
        );
        if (vpa) {
          ids.add(Number(vpa.andar_id));
          encontrado = true;
          break;
        }
      }
      if (!encontrado && item.id) {
        const orig = orcamentoInicial?.servicos?.find(
          (s) => Number(s.id) === Number(item.id),
        );
        if (orig?.andar?.id) {
          ids.add(Number(orig.andar.id));
        }
      }
    }
    return Array.from(ids);
  }, [orcamentoServicosSelecionados, servicos, orcamentoInicial?.servicos]);

  const adicionarMaterial = useCallback(
    (item: MaterialOrdemInput) => {
      if (isAprovado) return;
      setMateriaisSelecionados((atuais) => [...atuais, item]);
    },
    [isAprovado],
  );

  const removerMaterial = useCallback(
    (indice: number) => {
      if (isAprovado) return;
      setMateriaisSelecionados((atuais) =>
        atuais.filter((_, i) => i !== indice),
      );
    },
    [isAprovado],
  );

  const adicionarNovoEquipamento = useCallback(
    (novoEq: Equipamento) => {
      setEquipamentos((prev) => [novoEq, ...prev]);
      if (isAprovado) {
        if (
          andaresPermitidosIds.length > 0 &&
          !andaresPermitidosIds.includes(Number(novoEq.andar_id))
        ) {
          toast.warning(
            'Equipamento cadastrado para o cliente, mas não compatível com os andares dos serviços deste orçamento.',
          );
        }
        return;
      }
      const idNum = Number(novoEq.id);
      const atuais = form.getValues('equipamento_ids') || [];
      if (!atuais.includes(idNum)) {
        form.setValue('equipamento_ids', [...atuais, idNum], {
          shouldValidate: true,
        });
      }
    },
    [form, isAprovado, andaresPermitidosIds],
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
        const atuais = form.getValues('orcamento_servicos') || [];
        const servicosPreservados = isAprovado
          ? atuais.map((s) => ({ ...s, equipamento_id: null }))
          : atuais.filter((s) => !s.equipamento_id);
        form.setValue('orcamento_servicos', servicosPreservados, {
          shouldValidate: true,
        });
        return;
      }

      try {
        const lista = await getClientes();
        setClientes(lista);
      } catch {
        // Silencioso: lista mantida caso falhe
      }
    },
    [form, isAprovado],
  );

  const setEquipamentosSelecionados = useCallback(
    (ids: number[]) => {
      const idsPermitidos =
        isAprovado && andaresPermitidosIds.length > 0
          ? ids.filter((id) => {
              const eq = equipamentos.find((e) => Number(e.id) === Number(id));
              if (!eq) return true;
              return andaresPermitidosIds.includes(Number(eq.andar_id));
            })
          : ids;

      form.setValue('equipamento_ids', idsPermitidos, { shouldValidate: true });
      const servicosAtuais = form.getValues('orcamento_servicos') || [];
      if (isAprovado) {
        const atualizados = servicosAtuais.map((s) =>
          s.equipamento_id && !idsPermitidos.includes(Number(s.equipamento_id))
            ? { ...s, equipamento_id: null }
            : s,
        );
        form.setValue('orcamento_servicos', atualizados, {
          shouldValidate: true,
        });
        return;
      }

      const filtrados = servicosAtuais.filter(
        (s) =>
          !s.equipamento_id || idsPermitidos.includes(Number(s.equipamento_id)),
      );
      if (filtrados.length !== servicosAtuais.length) {
        form.setValue('orcamento_servicos', filtrados, {
          shouldValidate: true,
        });
      }
    },
    [form, isAprovado, andaresPermitidosIds, equipamentos],
  );

  const associarEquipamentoAoServico = useCallback(
    (indice: number, equipamentoId: number | null) => {
      const atuais = form.getValues('orcamento_servicos') || [];
      const alvo = atuais[indice];
      if (!alvo) return;

      const eqIdNormalizado =
        equipamentoId && Number(equipamentoId) > 0
          ? Number(equipamentoId)
          : null;

      if (eqIdNormalizado) {
        const eq = equipamentos.find((e) => Number(e.id) === eqIdNormalizado);
        let servicoAndarId: number | null = null;

        for (const srv of servicos) {
          const vpa = srv.valores_por_andares?.find(
            (v) => Number(v.id) === Number(alvo.valor_por_andar_id),
          );
          if (vpa) {
            servicoAndarId = Number(vpa.andar_id);
            break;
          }
        }

        if (!servicoAndarId && alvo.id) {
          const orig = orcamentoInicial?.servicos?.find(
            (s) => Number(s.id) === Number(alvo.id),
          );
          if (orig?.andar?.id) {
            servicoAndarId = Number(orig.andar.id);
          }
        }

        if (
          eq &&
          servicoAndarId &&
          Number(eq.andar_id) !== Number(servicoAndarId)
        ) {
          toast.error(
            'O equipamento selecionado não é compatível com o andar deste serviço.',
          );
          return;
        }
      }

      const novos = atuais.map((item, idx) =>
        idx === indice ? { ...item, equipamento_id: eqIdNormalizado } : item,
      );
      form.setValue('orcamento_servicos', novos, { shouldValidate: true });

      if (isAprovado) {
        const eqIdsSincronizados = Array.from(
          new Set(
            novos
              .map((s) => Number(s.equipamento_id))
              .filter((id) => Number.isFinite(id) && id > 0),
          ),
        );
        form.setValue('equipamento_ids', eqIdsSincronizados, {
          shouldValidate: true,
        });
      } else if (eqIdNormalizado) {
        const atuaisEq = form.getValues('equipamento_ids') || [];
        if (!atuaisEq.includes(eqIdNormalizado)) {
          form.setValue('equipamento_ids', [...atuaisEq, eqIdNormalizado], {
            shouldValidate: true,
          });
        }
      }
    },
    [form, equipamentos, servicos, orcamentoInicial, isAprovado],
  );

  const setServicosPorEquipamento = useCallback(
    (equipamentoId: number, valorPorAndarIds: number[]) => {
      const atuais = form.getValues('orcamento_servicos') || [];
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
        'orcamento_servicos',
        [...outrosEquipamentos, ...novosDoEquipamento],
        { shouldValidate: true },
      );
    },
    [form],
  );

  const setServicosAvulsosPorAndar = useCallback(
    (andarId: number, valorPorAndarIds: number[]) => {
      const vpaIdsDoAndar = new Set<number>();
      for (const servico of servicos) {
        for (const vpa of servico.valores_por_andares || []) {
          if (Number(vpa.andar_id) === andarId) {
            vpaIdsDoAndar.add(Number(vpa.id));
          }
        }
      }

      const atuais = form.getValues('orcamento_servicos') || [];
      const mantidos = atuais.filter(
        (item) =>
          Boolean(item.equipamento_id) ||
          !vpaIdsDoAndar.has(Number(item.valor_por_andar_id)),
      );
      const atuaisDoAndar = atuais.filter(
        (item) =>
          !item.equipamento_id &&
          vpaIdsDoAndar.has(Number(item.valor_por_andar_id)),
      );

      const novosDoAndar = valorPorAndarIds.map((vpaId) => {
        const existente = atuaisDoAndar.find(
          (item) => Number(item.valor_por_andar_id) === vpaId,
        );
        return (
          existente ?? {
            equipamento_id: null,
            valor_por_andar_id: vpaId,
            quantidade: 1,
          }
        );
      });

      form.setValue('orcamento_servicos', [...mantidos, ...novosDoAndar], {
        shouldValidate: true,
      });
    },
    [form, servicos],
  );

  const atualizarQuantidadeServico = useCallback(
    (
      equipamentoId: number | null,
      valorPorAndarId: number,
      quantidade: number,
    ) => {
      const qtdValida = Math.max(1, Math.floor(quantidade) || 1);
      const eqNormalizado = equipamentoId ? Number(equipamentoId) : null;
      const atuais = form.getValues('orcamento_servicos') || [];
      const novos = atuais.map((item) => {
        const itemEq = item.equipamento_id ? Number(item.equipamento_id) : null;
        return itemEq === eqNormalizado &&
          Number(item.valor_por_andar_id) === valorPorAndarId
          ? { ...item, quantidade: qtdValida }
          : item;
      });
      form.setValue('orcamento_servicos', novos, { shouldValidate: true });
    },
    [form],
  );

  const removerServico = useCallback(
    (equipamentoId: number | null, valorPorAndarId: number) => {
      const eqNormalizado = equipamentoId ? Number(equipamentoId) : null;
      const atuais = form.getValues('orcamento_servicos') || [];
      const novos = atuais.filter((item) => {
        const itemEq = item.equipamento_id ? Number(item.equipamento_id) : null;
        return !(
          itemEq === eqNormalizado &&
          Number(item.valor_por_andar_id) === valorPorAndarId
        );
      });
      form.setValue('orcamento_servicos', novos, { shouldValidate: true });
    },
    [form],
  );

  const onSubmit = async (data: OrcamentoFormData) => {
    const clienteIdPayload =
      data.cliente_id && Number(data.cliente_id) > 0
        ? Number(data.cliente_id)
        : null;
    const enderecoIdPayload =
      clienteIdPayload && data.endereco_id && Number(data.endereco_id) > 0
        ? Number(data.endereco_id)
        : null;

    try {
      setSalvando(true);

      if (isEdicao && orcamentoInicial) {
        if (isAprovado) {
          const servicosAttributes: OrcamentoServicoInput[] =
            data.orcamento_servicos
              .filter((s) => Boolean(s.id))
              .map((s) => ({
                id: s.id,
                equipamento_id: s.equipamento_id
                  ? Number(s.equipamento_id)
                  : null,
                valor_por_andar_id: Number(s.valor_por_andar_id),
                quantidade: Number(s.quantidade) || 1,
              }));

          const equipamentoIdsAprovado = clienteIdPayload
            ? Array.from(
                new Set(
                  data.orcamento_servicos
                    .map((s) => Number(s.equipamento_id))
                    .filter((id) => Number.isFinite(id) && id > 0),
                ),
              )
            : [];

          const payloadUpdateAprovado: AtualizarOrcamentoPayload = {
            orcamento: {
              cliente_id: clienteIdPayload,
              endereco_id: enderecoIdPayload,
              equipamento_ids: equipamentoIdsAprovado,
              orcamento_servicos_attributes: servicosAttributes,
            },
          };

          await updateOrcamento(orcamentoInicial.id, payloadUpdateAprovado);
          toast.success('Orçamento atualizado com sucesso!');
          onSuccess?.();
          return;
        }

        // Diff de serviços para accepts_nested_attributes_for com allow_destroy
        const servicosOriginais = orcamentoInicial.servicos || [];
        const servicosAttributes: OrcamentoServicoInput[] = [];
        const idsServicosMantidos = new Set<number>();

        for (const s of data.orcamento_servicos) {
          const sEq = s.equipamento_id ? Number(s.equipamento_id) : null;
          const original = s.id
            ? servicosOriginais.find((orig) => Number(orig.id) === Number(s.id))
            : servicosOriginais.find((orig) => {
                const origEq = orig.equipamento_id
                  ? Number(orig.equipamento_id)
                  : null;
                return (
                  origEq === sEq &&
                  Number(orig.valor_por_andar_id) ===
                    Number(s.valor_por_andar_id)
                );
              });
          if (original) {
            idsServicosMantidos.add(original.id);
            servicosAttributes.push({
              id: original.id,
              equipamento_id: sEq,
              valor_por_andar_id: Number(s.valor_por_andar_id),
              quantidade: Number(s.quantidade) || 1,
            });
          } else {
            servicosAttributes.push({
              equipamento_id: sEq,
              valor_por_andar_id: Number(s.valor_por_andar_id),
              quantidade: Number(s.quantidade) || 1,
            });
          }
        }

        for (const orig of servicosOriginais) {
          if (!idsServicosMantidos.has(orig.id)) {
            servicosAttributes.push({ id: orig.id, _destroy: true });
          }
        }

        // Diff de materiais
        const materiaisOriginais = orcamentoInicial.materiais || [];
        const materiaisAttributes: OrcamentoMaterialInput[] = [];
        const idsMateriaisMantidos = new Set<number>();

        for (const m of materiaisSelecionados) {
          if (m.id) {
            idsMateriaisMantidos.add(m.id);
            materiaisAttributes.push({
              id: m.id,
              material_id: m.material_id,
              nome_material: m.nome_material,
              valor: Number(m.valor),
            });
          } else {
            materiaisAttributes.push({
              material_id: m.material_id,
              nome_material: m.nome_material,
              valor: Number(m.valor),
            });
          }
        }

        for (const orig of materiaisOriginais) {
          if (!idsMateriaisMantidos.has(orig.id)) {
            materiaisAttributes.push({ id: orig.id, _destroy: true });
          }
        }

        const payloadUpdate: AtualizarOrcamentoPayload = {
          orcamento: {
            cliente_id: clienteIdPayload,
            endereco_id: enderecoIdPayload,
            data_validade: data.data_validade || null,
            desconto: Number(data.desconto) || 0,
            condicoes_pagamento: data.condicoes_pagamento?.trim() || null,
            observacao: data.observacao?.trim() || null,
            equipamento_ids: clienteIdPayload
              ? data.equipamento_ids.map(Number)
              : [],
            orcamento_servicos_attributes: servicosAttributes,
            orcamento_materiais_attributes: materiaisAttributes,
          },
        };

        await updateOrcamento(orcamentoInicial.id, payloadUpdate);
        toast.success('Orçamento atualizado com sucesso!');
      } else {
        const payloadCreate: CriarOrcamentoPayload = {
          orcamento: {
            cliente_id: clienteIdPayload,
            endereco_id: enderecoIdPayload,
            status: 'rascunho',
            data_validade: data.data_validade || undefined,
            desconto: Number(data.desconto) || 0,
            condicoes_pagamento: data.condicoes_pagamento?.trim() || undefined,
            observacao: data.observacao?.trim() || undefined,
            equipamento_ids: clienteIdPayload
              ? data.equipamento_ids.map(Number)
              : [],
            orcamento_servicos_attributes: data.orcamento_servicos.map((s) => ({
              equipamento_id: s.equipamento_id
                ? Number(s.equipamento_id)
                : null,
              valor_por_andar_id: Number(s.valor_por_andar_id),
              quantidade: Number(s.quantidade) || 1,
            })),
            orcamento_materiais_attributes: materiaisSelecionados.map((m) => ({
              material_id: m.material_id,
              nome_material: m.nome_material,
              valor: Number(m.valor),
            })),
          },
        };

        await createOrcamento(payloadCreate);
        toast.success('Orçamento criado com sucesso!');
        form.reset();
        setMateriaisSelecionados([]);
      }

      onSuccess?.();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao salvar orçamento';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return {
    form,
    isEdicao,
    isAprovado,
    salvando,
    loadingDados,
    loadingEquipamentos,
    clientes,
    clienteAtual,
    andares,
    servicos,
    equipamentos,
    materiais,
    materiaisSelecionados,
    adicionarMaterial,
    removerMaterial,
    orcamentoServicosSelecionados,
    equipamentoIdsSelecionados,
    andaresPermitidosIds,
    valorTotalServicos,
    valorTotalMateriais,
    subtotalBruto,
    descontoNumerico,
    valorTotalFinal,
    onClienteChange,
    setEquipamentosSelecionados,
    setServicosPorEquipamento,
    setServicosAvulsosPorAndar,
    associarEquipamentoAoServico,
    atualizarQuantidadeServico,
    removerServico,
    adicionarNovoEquipamento,
    adicionarNovoCliente,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
