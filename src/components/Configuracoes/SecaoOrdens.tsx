'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ClipboardList, Save } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/src/components/Ui/card';
import { Button } from '@/src/components/Ui/button';
import { Input } from '@/src/components/Ui/input';
import { Textarea } from '@/src/components/Ui/textarea';
import { Switch } from '@/src/components/Ui/switch';
import { Label } from '@/src/components/Ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/Ui/select';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/src/components/Ui/field';
import { Spinner } from '@/src/components/Ui/spinner';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { updateConfiguracoesSistema } from '@/src/services/configuracoes.service';
import { getPrioridades } from '@/src/services/prioridades.service';
import type { Prioridade } from '@/src/types/ordem';
import {
  ordemConfigFormSchema,
  type OrdemConfigFormData,
} from '@/src/types/configuracao';
import { zodResolver } from '@/src/lib/zod-resolver';

const VALOR_PRIORIDADE_NENHUMA = '__nenhuma__';

export function SecaoOrdens() {
  const { configuracoes, atualizarConfiguracoesLocal } = useConfiguracoes();
  const [prioridades, setPrioridades] = useState<Prioridade[]>([]);
  const [carregandoPrioridades, setCarregandoPrioridades] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const form = useForm<OrdemConfigFormData>({
    resolver: zodResolver(ordemConfigFormSchema),
    defaultValues: {
      os_prioridade_padrao_id: configuracoes.os_prioridade_padrao_id
        ? String(configuracoes.os_prioridade_padrao_id)
        : '',
      os_prazo_vencimento_padrao_dias:
        configuracoes.os_prazo_vencimento_padrao_dias !== null &&
        configuracoes.os_prazo_vencimento_padrao_dias !== undefined
          ? String(configuracoes.os_prazo_vencimento_padrao_dias)
          : '',
      os_exigir_laudo_conclusao:
        configuracoes.os_exigir_laudo_conclusao ?? false,
      os_template_whatsapp: configuracoes.os_template_whatsapp ?? '',
    },
  });

  useEffect(() => {
    let ativo = true;

    async function carregarPrioridades() {
      try {
        setCarregandoPrioridades(true);
        const lista = await getPrioridades();
        if (ativo) {
          setPrioridades(lista);
        }
      } catch {
        // Silencioso: select permanece com opção padrão
      } finally {
        if (ativo) {
          setCarregandoPrioridades(false);
        }
      }
    }

    void carregarPrioridades();

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    form.reset({
      os_prioridade_padrao_id: configuracoes.os_prioridade_padrao_id
        ? String(configuracoes.os_prioridade_padrao_id)
        : '',
      os_prazo_vencimento_padrao_dias:
        configuracoes.os_prazo_vencimento_padrao_dias !== null &&
        configuracoes.os_prazo_vencimento_padrao_dias !== undefined
          ? String(configuracoes.os_prazo_vencimento_padrao_dias)
          : '',
      os_exigir_laudo_conclusao:
        configuracoes.os_exigir_laudo_conclusao ?? false,
      os_template_whatsapp: configuracoes.os_template_whatsapp ?? '',
    });
  }, [configuracoes, form]);

  const onSubmit = async (data: OrdemConfigFormData) => {
    try {
      setSalvando(true);
      const prioridadeId =
        data.os_prioridade_padrao_id &&
        data.os_prioridade_padrao_id !== VALOR_PRIORIDADE_NENHUMA
          ? Number(data.os_prioridade_padrao_id)
          : null;

      const prazoDias =
        data.os_prazo_vencimento_padrao_dias.trim() !== ''
          ? Number(data.os_prazo_vencimento_padrao_dias)
          : null;

      const atualizada = await updateConfiguracoesSistema({
        configuracao: {
          os_prioridade_padrao_id: prioridadeId,
          os_prazo_vencimento_padrao_dias: prazoDias,
          os_exigir_laudo_conclusao: data.os_exigir_laudo_conclusao,
          os_template_whatsapp: data.os_template_whatsapp?.trim() || null,
        },
      });
      atualizarConfiguracoesLocal(atualizada);
      toast.success('Configurações de Ordens de Serviço salvas!');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao salvar configurações de Ordens de Serviço';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ClipboardList className="size-5 text-primary" />
          <div>
            <CardTitle>Ordens de Serviço</CardTitle>
            <CardDescription>
              Configure padrões operacionais, validações de conclusão e
              comunicação via WhatsApp.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <FieldGroup className="gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="os_prioridade_padrao_id"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="os-prioridade-padrao">
                      Prioridade padrão
                    </FieldLabel>
                    <Select
                      value={field.value || VALOR_PRIORIDADE_NENHUMA}
                      onValueChange={(val) =>
                        field.onChange(
                          val === VALOR_PRIORIDADE_NENHUMA ? '' : val,
                        )
                      }
                      disabled={salvando || carregandoPrioridades}
                    >
                      <SelectTrigger id="os-prioridade-padrao">
                        <SelectValue placeholder="Nenhuma (primeira disponível)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={VALOR_PRIORIDADE_NENHUMA}>
                          Nenhuma (primeira disponível)
                        </SelectItem>
                        {prioridades.map((p) => (
                          <SelectItem key={p.id} value={String(p.id)}>
                            {p.descricao}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Pré-selecionada ao criar OS ou converter um orçamento.
                    </FieldDescription>
                  </Field>
                )}
              />

              <Field>
                <FieldLabel htmlFor="os-prazo-vencimento">
                  Prazo padrão de vencimento (dias)
                </FieldLabel>
                <Input
                  id="os-prazo-vencimento"
                  type="number"
                  min={1}
                  max={365}
                  placeholder="Opcional"
                  disabled={salvando}
                  {...form.register('os_prazo_vencimento_padrao_dias')}
                />
                <FieldDescription>
                  Deixe em branco para não preencher automaticamente.
                </FieldDescription>
                <FieldError
                  errors={[
                    form.formState.errors.os_prazo_vencimento_padrao_dias,
                  ]}
                />
              </Field>
            </div>

            <Controller
              control={form.control}
              name="os_exigir_laudo_conclusao"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="switch-exigir-laudo"
                      className="text-sm font-medium"
                    >
                      Exigir laudo técnico para concluir OS
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Impede a conclusão da Ordem de Serviço caso algum
                      equipamento vinculado esteja sem laudo preenchido.
                    </p>
                  </div>
                  <Switch
                    id="switch-exigir-laudo"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={salvando}
                  />
                </div>
              )}
            />

            <Field>
              <FieldLabel htmlFor="os-template-whatsapp">
                Mensagem padrão de WhatsApp
              </FieldLabel>
              <Textarea
                id="os-template-whatsapp"
                rows={3}
                placeholder="Olá {{cliente}}, tudo bem? Entramos em contato a respeito da sua Ordem de Serviço."
                disabled={salvando}
                {...form.register('os_template_whatsapp')}
              />
              <FieldDescription>
                Use <code>{'{{cliente}}'}</code> para inserir o nome do cliente
                automaticamente.
              </FieldDescription>
              <FieldError
                errors={[form.formState.errors.os_template_whatsapp]}
              />
            </Field>
          </FieldGroup>
        </CardContent>

        <CardFooter className="border-t pt-4 mt-4 justify-end">
          <Button type="submit" disabled={salvando}>
            {salvando ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Save className="size-4" />
            )}
            {salvando ? 'Salvando...' : 'Salvar configurações'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
