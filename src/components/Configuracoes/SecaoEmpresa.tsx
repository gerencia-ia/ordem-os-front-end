'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Building2, Save } from 'lucide-react';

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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/src/components/Ui/field';
import { Spinner } from '@/src/components/Ui/spinner';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { updateConfiguracoesSistema } from '@/src/services/configuracoes.service';
import {
  empresaFormSchema,
  type EmpresaFormData,
} from '@/src/types/configuracao';
import { zodResolver } from '@/src/lib/zod-resolver';

export function SecaoEmpresa() {
  const { configuracoes, atualizarConfiguracoesLocal } = useConfiguracoes();
  const [salvando, setSalvando] = useState(false);

  const form = useForm<EmpresaFormData>({
    resolver: zodResolver(empresaFormSchema),
    defaultValues: {
      empresa_nome: configuracoes.empresa_nome ?? '',
      empresa_razao_social: configuracoes.empresa_razao_social ?? '',
      empresa_cnpj: configuracoes.empresa_cnpj ?? '',
      empresa_telefone: configuracoes.empresa_telefone ?? '',
      empresa_email: configuracoes.empresa_email ?? '',
      empresa_endereco: configuracoes.empresa_endereco ?? '',
    },
  });

  useEffect(() => {
    form.reset({
      empresa_nome: configuracoes.empresa_nome ?? '',
      empresa_razao_social: configuracoes.empresa_razao_social ?? '',
      empresa_cnpj: configuracoes.empresa_cnpj ?? '',
      empresa_telefone: configuracoes.empresa_telefone ?? '',
      empresa_email: configuracoes.empresa_email ?? '',
      empresa_endereco: configuracoes.empresa_endereco ?? '',
    });
  }, [configuracoes, form]);

  const onSubmit = async (data: EmpresaFormData) => {
    try {
      setSalvando(true);
      const atualizada = await updateConfiguracoesSistema({
        configuracao: {
          empresa_nome: data.empresa_nome.trim(),
          empresa_razao_social: data.empresa_razao_social?.trim() || null,
          empresa_cnpj: data.empresa_cnpj?.trim() || null,
          empresa_telefone: data.empresa_telefone?.trim() || null,
          empresa_email: data.empresa_email?.trim() || null,
          empresa_endereco: data.empresa_endereco?.trim() || null,
        },
      });
      atualizarConfiguracoesLocal(atualizada);
      toast.success('Dados da empresa atualizados com sucesso!');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao atualizar dados da empresa';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Building2 className="size-5 text-primary" />
          <div>
            <CardTitle>Dados da Empresa</CardTitle>
            <CardDescription>
              Essas informações são exibidas no cabeçalho e rodapé dos PDFs de
              orçamento.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <FieldGroup className="gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="empresa-nome">Nome fantasia</FieldLabel>
                <Input
                  id="empresa-nome"
                  placeholder="Ex: OSControl Climatização"
                  disabled={salvando}
                  {...form.register('empresa_nome')}
                />
                <FieldError errors={[form.formState.errors.empresa_nome]} />
              </Field>

              <Field>
                <FieldLabel htmlFor="empresa-razao">Razão social</FieldLabel>
                <Input
                  id="empresa-razao"
                  placeholder="Ex: OSControl Serviços LTDA"
                  disabled={salvando}
                  {...form.register('empresa_razao_social')}
                />
                <FieldError
                  errors={[form.formState.errors.empresa_razao_social]}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="empresa-cnpj">CNPJ</FieldLabel>
                <Input
                  id="empresa-cnpj"
                  placeholder="00.000.000/0001-00"
                  disabled={salvando}
                  {...form.register('empresa_cnpj')}
                />
                <FieldError errors={[form.formState.errors.empresa_cnpj]} />
              </Field>

              <Field>
                <FieldLabel htmlFor="empresa-telefone">Telefone</FieldLabel>
                <Input
                  id="empresa-telefone"
                  placeholder="(00) 00000-0000"
                  disabled={salvando}
                  {...form.register('empresa_telefone')}
                />
                <FieldError errors={[form.formState.errors.empresa_telefone]} />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="empresa-email">E-mail comercial</FieldLabel>
              <Input
                id="empresa-email"
                type="email"
                placeholder="contato@empresa.com.br"
                disabled={salvando}
                {...form.register('empresa_email')}
              />
              <FieldError errors={[form.formState.errors.empresa_email]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="empresa-endereco">
                Endereço completo
              </FieldLabel>
              <Input
                id="empresa-endereco"
                placeholder="Rua Exemplo, nº 100 - Centro - Cidade/UF"
                disabled={salvando}
                {...form.register('empresa_endereco')}
              />
              <FieldError errors={[form.formState.errors.empresa_endereco]} />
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
            {salvando ? 'Salvando...' : 'Salvar dados da empresa'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
