'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FileText, Save } from 'lucide-react';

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
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/src/components/Ui/field';
import { Spinner } from '@/src/components/Ui/spinner';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { updateConfiguracoesSistema } from '@/src/services/configuracoes.service';
import {
  orcamentoConfigFormSchema,
  type OrcamentoConfigFormData,
} from '@/src/types/configuracao';
import { zodResolver } from '@/src/lib/zod-resolver';

export function SecaoOrcamentos() {
  const { configuracoes, atualizarConfiguracoesLocal } = useConfiguracoes();
  const [salvando, setSalvando] = useState(false);

  const form = useForm<OrcamentoConfigFormData>({
    resolver: zodResolver(orcamentoConfigFormSchema),
    defaultValues: {
      orcamento_validade_padrao_dias:
        configuracoes.orcamento_validade_padrao_dias ?? 15,
      orcamento_condicoes_pagamento_padrao:
        configuracoes.orcamento_condicoes_pagamento_padrao ?? '',
      orcamento_observacao_padrao:
        configuracoes.orcamento_observacao_padrao ?? '',
      orcamento_exibir_assinatura_pdf:
        configuracoes.orcamento_exibir_assinatura_pdf ?? true,
    },
  });

  useEffect(() => {
    form.reset({
      orcamento_validade_padrao_dias:
        configuracoes.orcamento_validade_padrao_dias ?? 15,
      orcamento_condicoes_pagamento_padrao:
        configuracoes.orcamento_condicoes_pagamento_padrao ?? '',
      orcamento_observacao_padrao:
        configuracoes.orcamento_observacao_padrao ?? '',
      orcamento_exibir_assinatura_pdf:
        configuracoes.orcamento_exibir_assinatura_pdf ?? true,
    });
  }, [configuracoes, form]);

  const onSubmit = async (data: OrcamentoConfigFormData) => {
    try {
      setSalvando(true);
      const atualizada = await updateConfiguracoesSistema({
        configuracao: {
          orcamento_validade_padrao_dias: Number(
            data.orcamento_validade_padrao_dias,
          ),
          orcamento_condicoes_pagamento_padrao:
            data.orcamento_condicoes_pagamento_padrao?.trim() || null,
          orcamento_observacao_padrao:
            data.orcamento_observacao_padrao?.trim() || null,
          orcamento_exibir_assinatura_pdf:
            data.orcamento_exibir_assinatura_pdf,
        },
      });
      atualizarConfiguracoesLocal(atualizada);
      toast.success('Configurações de orçamentos salvas com sucesso!');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao salvar configurações de orçamentos';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileText className="size-5 text-primary" />
          <div>
            <CardTitle>Orçamentos</CardTitle>
            <CardDescription>
              Defina os valores padrão para novos orçamentos e a exibição do
              PDF.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <FieldGroup className="gap-4">
            <Field className="max-w-xs">
              <FieldLabel htmlFor="orc-validade">
                Validade padrão (em dias)
              </FieldLabel>
              <Input
                id="orc-validade"
                type="number"
                min={1}
                max={365}
                disabled={salvando}
                {...form.register('orcamento_validade_padrao_dias')}
              />
              <FieldDescription>
                Calcula automaticamente a data de validade ao criar um orçamento.
              </FieldDescription>
              <FieldError
                errors={[form.formState.errors.orcamento_validade_padrao_dias]}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="orc-condicoes">
                Condições de pagamento padrão
              </FieldLabel>
              <Textarea
                id="orc-condicoes"
                rows={3}
                placeholder="Ex: Pagamento a combinar na aprovação. Garantia de 90 dias..."
                disabled={salvando}
                {...form.register('orcamento_condicoes_pagamento_padrao')}
              />
              <FieldError
                errors={[
                  form.formState.errors.orcamento_condicoes_pagamento_padrao,
                ]}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="orc-observacao">
                Observação padrão
              </FieldLabel>
              <Textarea
                id="orc-observacao"
                rows={3}
                placeholder="Texto pré-preenchido no campo de observações de novos orçamentos (opcional)..."
                disabled={salvando}
                {...form.register('orcamento_observacao_padrao')}
              />
              <FieldError
                errors={[form.formState.errors.orcamento_observacao_padrao]}
              />
            </Field>

            <Controller
              control={form.control}
              name="orcamento_exibir_assinatura_pdf"
              render={({ field }) => (
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="switch-assinatura-pdf"
                      className="text-sm font-medium"
                    >
                      Exibir campo de assinatura no PDF
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Inclui a linha de assinatura e data de aprovação do
                      cliente no final do PDF.
                    </p>
                  </div>
                  <Switch
                    id="switch-assinatura-pdf"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={salvando}
                  />
                </div>
              )}
            />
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
