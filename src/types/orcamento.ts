import { z } from 'zod';
import type { Andar } from './andar';
import type { Cliente } from './cliente';
import type { Endereco } from './endereco';
import type { OsMaterialItem } from './material';
import type { OsEquipamentoItem, OsServicoItem } from './ordem';

export type OrcamentoStatusEditavel =
  'rascunho' | 'enviado' | 'aprovado' | 'recusado' | 'expirado';

export type OrcamentoStatus = OrcamentoStatusEditavel | 'convertido';

export const ORCAMENTO_STATUS_LABELS: Record<OrcamentoStatus, string> = {
  rascunho: 'Rascunho',
  enviado: 'Enviado',
  aprovado: 'Aprovado',
  recusado: 'Recusado',
  expirado: 'Expirado',
  convertido: 'Convertido em OS',
};

export const ORCAMENTO_STATUS_EDITAVEIS_OPTIONS: ReadonlyArray<{
  value: OrcamentoStatusEditavel;
  label: string;
}> = [
  { value: 'rascunho', label: 'Rascunho' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'recusado', label: 'Recusado' },
  { value: 'expirado', label: 'Expirado' },
];

export interface OrcamentoTransicaoAcao {
  destino: OrcamentoStatusEditavel;
  label: string;
  labelCurto?: string;
  variante: 'primary' | 'success' | 'destructive' | 'outline';
  requerConfirmacao?: boolean;
  tituloConfirmacao?: string;
  descricaoConfirmacao?: string;
}

export const ORCAMENTO_TRANSICOES: Record<
  OrcamentoStatus,
  ReadonlyArray<OrcamentoTransicaoAcao>
> = {
  rascunho: [
    {
      destino: 'enviado',
      label: 'Marcar como Enviado',
      labelCurto: 'Enviar',
      variante: 'primary',
    },
    {
      destino: 'aprovado',
      label: 'Aprovar',
      variante: 'success',
    },
  ],
  enviado: [
    {
      destino: 'aprovado',
      label: 'Aprovar',
      variante: 'success',
    },
    {
      destino: 'recusado',
      label: 'Recusar',
      variante: 'destructive',
      requerConfirmacao: true,
      tituloConfirmacao: 'Recusar Orçamento',
      descricaoConfirmacao:
        'Tem certeza que deseja marcar este orçamento como recusado? Você poderá reabri-lo como rascunho posteriormente.',
    },
    {
      destino: 'rascunho',
      label: 'Voltar para Rascunho',
      labelCurto: 'Revisar',
      variante: 'outline',
    },
  ],
  aprovado: [
    {
      destino: 'rascunho',
      label: 'Reabrir como Rascunho',
      labelCurto: 'Reabrir',
      variante: 'outline',
      requerConfirmacao: true,
      tituloConfirmacao: 'Reabrir Orçamento Aprovado',
      descricaoConfirmacao:
        'O orçamento perderá o status de aprovado e voltará para rascunho para edição. Deseja continuar?',
    },
  ],
  recusado: [
    {
      destino: 'rascunho',
      label: 'Reabrir como Rascunho',
      labelCurto: 'Reabrir',
      variante: 'outline',
    },
  ],
  expirado: [
    {
      destino: 'rascunho',
      label: 'Reabrir / Renovar',
      labelCurto: 'Reabrir',
      variante: 'outline',
    },
  ],
  convertido: [],
};

export function podeEditarOrcamento(status: OrcamentoStatus): boolean {
  return status === 'rascunho' || status === 'aprovado';
}

export function isOrcamentoVencido(
  orcamento: Pick<Orcamento, 'status' | 'data_validade'>,
): boolean {
  if (orcamento.status !== 'rascunho' && orcamento.status !== 'enviado') {
    return false;
  }
  if (!orcamento.data_validade) return false;
  const dataPart = orcamento.data_validade.split('T')[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataPart)) return false;
  const hoje = new Date();
  const hojeStr = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  return dataPart < hojeStr;
}

export interface OrcamentoServicoItem extends Omit<
  OsServicoItem,
  'equipamento_id'
> {
  equipamento_id: number | null;
  andar?: Andar | null;
}

export interface Orcamento {
  id: number;
  numero_orcamento: string;
  status: OrcamentoStatus;
  data_validade: string | null;
  subtotal_servicos: string | number;
  subtotal_materiais: string | number;
  desconto: string | number;
  valor_total: string | number;
  condicoes_pagamento: string | null;
  observacao: string | null;
  ordem_servico_id: number | null;
  ordem_servico?: {
    id: number;
    numero_ordem: string;
  } | null;
  created_at: string;
  updated_at: string;
  cliente: Cliente | null;
  endereco: Endereco | null;
  equipamentos: OsEquipamentoItem[];
  servicos: OrcamentoServicoItem[];
  materiais: OsMaterialItem[];
}

export interface OrcamentoServicoInput {
  id?: number;
  equipamento_id?: number | null;
  valor_por_andar_id?: number;
  quantidade?: number;
  _destroy?: boolean;
}

export interface OrcamentoMaterialInput {
  id?: number;
  material_id?: number | null;
  nome_material?: string;
  valor?: number;
  _destroy?: boolean;
}

export interface CriarOrcamentoPayload {
  orcamento: {
    cliente_id?: number | null;
    endereco_id?: number | null;
    status?: OrcamentoStatusEditavel;
    data_validade?: string;
    desconto?: number;
    condicoes_pagamento?: string;
    observacao?: string;
    equipamento_ids?: number[];
    orcamento_servicos_attributes?: OrcamentoServicoInput[];
    orcamento_materiais_attributes?: OrcamentoMaterialInput[];
  };
}

export interface AtualizarOrcamentoPayload {
  orcamento: {
    cliente_id?: number | null;
    endereco_id?: number | null;
    status?: OrcamentoStatusEditavel;
    data_validade?: string | null;
    desconto?: number;
    condicoes_pagamento?: string | null;
    observacao?: string | null;
    equipamento_ids?: number[];
    orcamento_servicos_attributes?: OrcamentoServicoInput[];
    orcamento_materiais_attributes?: OrcamentoMaterialInput[];
  };
}

export interface ConverterOrcamentoPayload {
  prioridade_id?: number;
  status_id?: number;
  data_agendamento?: string;
  descricao?: string;
  observacao?: string;
  tecnico_ids?: number[];
  user_ids?: number[];
}

export const orcamentoServicoFormSchema = z.object({
  id: z.number().optional(),
  equipamento_id: z.coerce.number().int().positive().nullable().optional(),
  valor_por_andar_id: z.coerce.number().min(1, 'Selecione o serviço e o andar'),
  quantidade: z.coerce.number().int().min(1),
});

export type OrcamentoServicoFormItem = z.infer<
  typeof orcamentoServicoFormSchema
>;

export const orcamentoFormSchema = z.object({
  cliente_id: z.coerce.number().int().min(0).optional().nullable(),
  endereco_id: z.coerce.number().int().min(0).optional().nullable(),
  data_validade: z.string().optional(),
  desconto: z.coerce
    .number()
    .min(0, 'O desconto não pode ser negativo')
    .default(0),
  condicoes_pagamento: z.string().optional(),
  observacao: z.string().optional(),
  equipamento_ids: z.array(z.number()),
  orcamento_servicos: z
    .array(orcamentoServicoFormSchema)
    .min(1, 'Adicione pelo menos um serviço ao orçamento'),
});

export type OrcamentoFormData = z.infer<typeof orcamentoFormSchema>;
