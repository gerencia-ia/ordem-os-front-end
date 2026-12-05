import { z } from 'zod';
import type { Andar } from './andar';
import type { Cliente } from './cliente';
import type { Endereco } from './endereco';
import type { Usuario } from './usuario';
import type { OsMaterialItem, MaterialOrdemInput } from './material';

export interface Status {
  id: string | number;
  nome: string;
}

export const ORDEM_STATUS_ID = {
  NAO_INICIADA: 1,
  EM_ANDAMENTO: 2,
  CONCLUIDA: 3,
  CANCELADA: 4,
} as const;

export function resolverStatusIdPorNome(
  statusList: Status[],
  tipo: 'nao_iniciada' | 'em_andamento' | 'concluida' | 'cancelada',
): number {
  const normalizar = (val?: string | null) =>
    (val ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const match = statusList.find((s) => {
    const n = normalizar(s.nome);
    if (tipo === 'nao_iniciada') return n.includes('nao iniciad');
    if (tipo === 'em_andamento')
      return n.includes('andamento') || n.includes('progresso');
    if (tipo === 'concluida') return n.includes('conclui');
    return n.includes('cancelad');
  });

  if (match) return Number(match.id);
  if (tipo === 'nao_iniciada') return ORDEM_STATUS_ID.NAO_INICIADA;
  if (tipo === 'em_andamento') return ORDEM_STATUS_ID.EM_ANDAMENTO;
  if (tipo === 'concluida') return ORDEM_STATUS_ID.CONCLUIDA;
  return ORDEM_STATUS_ID.CANCELADA;
}

export function isOrdemEncerrada(statusId?: number | string | null): boolean {
  const id = Number(statusId);
  return id === 3 || id === 4;
}

export interface Prioridade {
  id: string | number;
  descricao: string;
}

export interface OsServicoItem {
  id: number;
  servico_id?: number | null;
  equipamento_id: number;
  valor_por_andar_id: number;
  nome: string;
  valor: string | number;
  tempo_servico: number; // Em minutos inteiros
  quantidade: number; // Quantidade associada nesta OS
  categoria?: {
    id: number;
    descricao: string;
  } | null;
  andar?: Andar | null;
}

// Alias para compatibilidade com importações existentes
export type OsServico = OsServicoItem;

export interface OsServicoInput {
  id?: number;
  equipamento_id: number;
  valor_por_andar_id: number;
  quantidade?: number;
  _destroy?: boolean;
}

export interface OsEquipamentoItem {
  id: number | string;
  equipamento_id?: number;
  marca: string;
  btus: string;
  local_instalacao: string;
  observacao?: string | null;
  andar_id?: number;
  andar?: Andar | null;
  laudo?: string | null; // Laudo técnico preenchido nesta OS
}

export interface OrdemServico {
  id: number;
  numero_ordem: string;
  descricao: string;
  data_agendamento: string | null;
  data_vencimento: string | null;
  data_fechamento: string | null;
  data_inicio_atendimento: string | null;
  data_fim_atendimento: string | null;
  custo_estimado: string;
  valor_total: string;
  observacao: string | null;
  created_at: string;
  updated_at: string;

  status: Status | null;
  status_id?: number;
  status_descricao?: string;

  prioridade: Prioridade | null;
  prioridade_id?: number;
  prioridade_descricao?: string;

  cliente: Cliente | null;
  endereco?: Endereco | null;

  // Técnicos: Sempre um Array no Rails 8
  tecnicos: Usuario[];
  // Técnico Líder / Responsável retornado pela API
  tecnico_responsavel?: Usuario | null;
  tecnicoId?: string;

  // Serviços associados com quantidade e categoria
  servicos: OsServicoItem[];

  materiais?: OsMaterialItem[];

  // Equipamentos associados com laudo desta OS
  equipamentos: OsEquipamentoItem[];
}

export interface CriarOrdemServicoPayload {
  ordem_servico: {
    cliente_id: number;
    endereco_id: number;
    user_ids?: number[];
    tecnico_ids?: number[];
    equipamento_ids?: number[];
    os_servicos_attributes?: OsServicoInput[];
    os_materiais_attributes?: MaterialOrdemInput[];
    descricao?: string;
    status_id: number;
    prioridade_id: number;
    data_agendamento?: string;
    data_vencimento?: string;
    custo_estimado?: number;
    observacao?: string;
  };
}

export interface AtualizarStatusPayload {
  status_id: number;
}

export const osServicoFormSchema = z.object({
  equipamento_id: z.coerce.number().min(1, 'Selecione o equipamento'),
  valor_por_andar_id: z.coerce.number().min(1, 'Selecione o serviço'),
  quantidade: z.coerce.number().int().min(1),
});

export const criarOrdemFormSchema = z
  .object({
    cliente_id: z.coerce.number().min(1, 'Selecione um cliente'),
    endereco_id: z.coerce
      .number()
      .min(1, 'Selecione o endereço de atendimento'),
    prioridade_id: z.coerce.number().min(1, 'Selecione a prioridade'),
    data_agendamento: z.string().optional(),
    data_vencimento: z.string().optional(),
    descricao: z.string().optional(),
    observacao: z.string().optional(),
    os_servicos: z.array(osServicoFormSchema),
    equipamento_ids: z.array(z.number()),
    tecnico_ids: z.array(z.number()),
    custo_estimado: z.number().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.data_agendamento && data.data_vencimento) {
      const agendamento = new Date(data.data_agendamento);
      const vencimento = new Date(data.data_vencimento);
      if (
        !isNaN(agendamento.getTime()) &&
        !isNaN(vencimento.getTime()) &&
        vencimento < agendamento
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'Data de vencimento não pode ser anterior ao agendamento',
          path: ['data_vencimento'],
        });
      }
    }
  });

export type CriarOrdemFormData = z.infer<typeof criarOrdemFormSchema>;
