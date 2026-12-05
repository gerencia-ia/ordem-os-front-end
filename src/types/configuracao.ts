import { z } from 'zod';
import { DADOS_EMPRESA } from '@/src/lib/empresa';
import type { UsuarioLogado } from '@/src/services/auth.service';
import type { NotificacaoTipo } from './notificacao';

export type TemaAparencia = 'light' | 'dark' | 'system';

export type CorPrimariaTema =
  | 'azul_petroleo'
  | 'azul_royal'
  | 'esmeralda'
  | 'indigo'
  | 'terracota'
  | 'grafite';

export interface ConfiguracaoSistema {
  id: number;
  empresa_nome: string;
  empresa_razao_social: string | null;
  empresa_cnpj: string | null;
  empresa_telefone: string | null;
  empresa_email: string | null;
  empresa_endereco: string | null;
  aparencia_tema: TemaAparencia;
  aparencia_cor_primaria: CorPrimariaTema;
  logo_url: string | null;
  orcamento_validade_padrao_dias: number;
  orcamento_condicoes_pagamento_padrao: string | null;
  orcamento_observacao_padrao: string | null;
  orcamento_exibir_assinatura_pdf: boolean;
  os_prioridade_padrao_id: number | null;
  os_prazo_vencimento_padrao_dias: number | null;
  os_exigir_laudo_conclusao: boolean;
  os_template_whatsapp: string | null;
  updated_at?: string;
}

export interface AtualizarConfiguracaoSistemaPayload {
  configuracao: Partial<Omit<ConfiguracaoSistema, 'id' | 'updated_at'>>;
}

export interface PreferenciasNotificacao {
  exibir_toast_tempo_real: boolean;
  tipos_desativados: NotificacaoTipo[];
}

export interface MeuPerfilResponse extends UsuarioLogado {
  preferencias_notificacao: PreferenciasNotificacao;
}

export interface AtualizarPerfilPayload {
  user: {
    nome: string;
    email: string | null;
    telefone: string | null;
  };
}

export interface AlterarSenhaPayload {
  senha_atual: string;
  nova_senha: string;
  confirmacao_senha: string;
}

export const CONFIGURACAO_SISTEMA_FALLBACK: ConfiguracaoSistema = {
  id: 1,
  empresa_nome: DADOS_EMPRESA.nome,
  empresa_razao_social: DADOS_EMPRESA.razaoSocial,
  empresa_cnpj: DADOS_EMPRESA.cnpj,
  empresa_telefone: DADOS_EMPRESA.telefone,
  empresa_email: DADOS_EMPRESA.email,
  empresa_endereco: DADOS_EMPRESA.endereco,
  aparencia_tema: 'dark',
  aparencia_cor_primaria: 'azul_petroleo',
  logo_url: null,
  orcamento_validade_padrao_dias: DADOS_EMPRESA.validadePadraoDias,
  orcamento_condicoes_pagamento_padrao: DADOS_EMPRESA.condicoesPadrao,
  orcamento_observacao_padrao: null,
  orcamento_exibir_assinatura_pdf: true,
  os_prioridade_padrao_id: null,
  os_prazo_vencimento_padrao_dias: null,
  os_exigir_laudo_conclusao: false,
  os_template_whatsapp:
    'Olá {{cliente}}, tudo bem? Entramos em contato a respeito da sua Ordem de Serviço.',
};

export const PREFERENCIAS_NOTIFICACAO_FALLBACK: PreferenciasNotificacao = {
  exibir_toast_tempo_real: true,
  tipos_desativados: [],
};

export const perfilFormSchema = z.object({
  nome: z.string().trim().min(2, 'Nome deve ter no mínimo 2 caracteres'),
  email: z
    .string()
    .trim()
    .refine((val) => val === '' || z.string().email().safeParse(val).success, {
      message: 'E-mail inválido',
    }),
  telefone: z
    .string()
    .trim()
    .refine((val) => val === '' || val.replace(/\D/g, '').length >= 10, {
      message: 'Telefone deve ter ao menos 10 dígitos com DDD',
    }),
});

export type PerfilFormData = z.infer<typeof perfilFormSchema>;

export const alterarSenhaFormSchema = z
  .object({
    senha_atual: z.string().min(1, 'Informe a senha atual'),
    nova_senha: z
      .string()
      .min(6, 'A nova senha deve ter no mínimo 6 caracteres'),
    confirmacao_senha: z.string().min(1, 'Confirme a nova senha'),
  })
  .refine((data) => data.nova_senha === data.confirmacao_senha, {
    message: 'As senhas não coincidem',
    path: ['confirmacao_senha'],
  });

export type AlterarSenhaFormData = z.infer<typeof alterarSenhaFormSchema>;

export const empresaFormSchema = z.object({
  empresa_nome: z
    .string()
    .trim()
    .min(2, 'Nome da empresa deve ter no mínimo 2 caracteres')
    .max(150, 'Nome da empresa deve ter no máximo 150 caracteres'),
  empresa_razao_social: z.string().trim().optional().default(''),
  empresa_cnpj: z.string().trim().optional().default(''),
  empresa_telefone: z.string().trim().optional().default(''),
  empresa_email: z
    .string()
    .trim()
    .refine((val) => val === '' || z.string().email().safeParse(val).success, {
      message: 'E-mail inválido',
    }),
  empresa_endereco: z.string().trim().optional().default(''),
});

export type EmpresaFormData = z.infer<typeof empresaFormSchema>;

export const orcamentoConfigFormSchema = z.object({
  orcamento_validade_padrao_dias: z.coerce
    .number()
    .int('Informe um número inteiro')
    .min(1, 'A validade padrão deve ser de no mínimo 1 dia')
    .max(365, 'A validade padrão deve ser de no máximo 365 dias'),
  orcamento_condicoes_pagamento_padrao: z.string().trim().optional().default(''),
  orcamento_observacao_padrao: z.string().trim().optional().default(''),
  orcamento_exibir_assinatura_pdf: z.boolean().default(true),
});

export type OrcamentoConfigFormData = z.infer<typeof orcamentoConfigFormSchema>;

export const ordemConfigFormSchema = z.object({
  os_prioridade_padrao_id: z.string().optional().default(''),
  os_prazo_vencimento_padrao_dias: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        const num = Number(val);
        return Number.isInteger(num) && num >= 1 && num <= 365;
      },
      { message: 'Informe um número inteiro entre 1 e 365 dias' },
    ),
  os_exigir_laudo_conclusao: z.boolean().default(false),
  os_template_whatsapp: z.string().trim().optional().default(''),
});

export type OrdemConfigFormData = z.infer<typeof ordemConfigFormSchema>;
