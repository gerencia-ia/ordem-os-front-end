'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Eye, EyeOff, Lock, Save, UserCircle } from 'lucide-react';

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
import { Badge } from '@/src/components/Ui/badge';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/src/components/Ui/field';
import { Spinner } from '@/src/components/Ui/spinner';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { getUsuario } from '@/src/services/auth.service';
import {
  alterarMinhaSenha,
  updateMeuPerfil,
} from '@/src/services/configuracoes.service';
import {
  alterarSenhaFormSchema,
  perfilFormSchema,
  type AlterarSenhaFormData,
  type PerfilFormData,
} from '@/src/types/configuracao';
import { zodResolver } from '@/src/lib/zod-resolver';
import { formatarCpf } from '@/src/utils/cpf';

export function SecaoContaSeguranca() {
  const { meuPerfil, atualizarPerfilLocal } = useConfiguracoes();
  const usuarioBase = meuPerfil ?? getUsuario();

  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmacaoSenha, setMostrarConfirmacaoSenha] = useState(false);

  const perfilForm = useForm<PerfilFormData>({
    resolver: zodResolver(perfilFormSchema),
    defaultValues: {
      nome: usuarioBase?.nome ?? '',
      email: usuarioBase?.email ?? '',
      telefone: usuarioBase?.telefone ?? '',
    },
  });

  const senhaForm = useForm<AlterarSenhaFormData>({
    resolver: zodResolver(alterarSenhaFormSchema),
    defaultValues: {
      senha_atual: '',
      nova_senha: '',
      confirmacao_senha: '',
    },
  });

  useEffect(() => {
    if (!meuPerfil) return;
    perfilForm.reset({
      nome: meuPerfil.nome ?? '',
      email: meuPerfil.email ?? '',
      telefone: meuPerfil.telefone ?? '',
    });
  }, [meuPerfil, perfilForm]);

  const onSubmitPerfil = async (data: PerfilFormData) => {
    try {
      setSalvandoPerfil(true);
      const atualizado = await updateMeuPerfil({
        user: {
          nome: data.nome.trim(),
          email: data.email.trim() || null,
          telefone: data.telefone.trim() || null,
        },
      });
      atualizarPerfilLocal(atualizado);
      toast.success('Dados da conta atualizados com sucesso!');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao atualizar dados da conta';
      toast.error(msg);
    } finally {
      setSalvandoPerfil(false);
    }
  };

  const onSubmitSenha = async (data: AlterarSenhaFormData) => {
    try {
      setSalvandoSenha(true);
      const res = await alterarMinhaSenha({
        senha_atual: data.senha_atual,
        nova_senha: data.nova_senha,
        confirmacao_senha: data.confirmacao_senha,
      });
      toast.success(res.message || 'Senha alterada com sucesso!');
      senhaForm.reset();
      setMostrarSenhaAtual(false);
      setMostrarNovaSenha(false);
      setMostrarConfirmacaoSenha(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao alterar a senha';
      toast.error(msg);
    } finally {
      setSalvandoSenha(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2">
              <UserCircle className="size-5 text-primary" />
              <div>
                <CardTitle>Dados da Conta</CardTitle>
                <CardDescription>
                  Atualize suas informações pessoais de identificação e contato.
                </CardDescription>
              </div>
            </div>
            {usuarioBase?.role?.nome && (
              <Badge variant="secondary">{usuarioBase.role.nome}</Badge>
            )}
          </div>
        </CardHeader>

        <form onSubmit={perfilForm.handleSubmit(onSubmitPerfil)}>
          <CardContent>
            <FieldGroup className="gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="perfil-cpf">CPF</FieldLabel>
                  <Input
                    id="perfil-cpf"
                    value={formatarCpf(usuarioBase?.cpf)}
                    disabled
                    readOnly
                  />
                  <FieldDescription>
                    O CPF é utilizado para login e não pode ser alterado aqui.
                  </FieldDescription>
                </Field>

                <Field>
                  <FieldLabel htmlFor="perfil-nome">Nome completo</FieldLabel>
                  <Input
                    id="perfil-nome"
                    placeholder="Seu nome"
                    disabled={salvandoPerfil}
                    {...perfilForm.register('nome')}
                  />
                  <FieldError
                    errors={[perfilForm.formState.errors.nome]}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="perfil-email">E-mail</FieldLabel>
                  <Input
                    id="perfil-email"
                    type="email"
                    placeholder="seu@email.com"
                    disabled={salvandoPerfil}
                    {...perfilForm.register('email')}
                  />
                  <FieldError
                    errors={[perfilForm.formState.errors.email]}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="perfil-telefone">Telefone</FieldLabel>
                  <Input
                    id="perfil-telefone"
                    placeholder="(00) 00000-0000"
                    disabled={salvandoPerfil}
                    {...perfilForm.register('telefone')}
                  />
                  <FieldError
                    errors={[perfilForm.formState.errors.telefone]}
                  />
                </Field>
              </div>
            </FieldGroup>
          </CardContent>

          <CardFooter className="border-t pt-4 mt-4 justify-end">
            <Button type="submit" disabled={salvandoPerfil}>
              {salvandoPerfil ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Save className="size-4" />
              )}
              {salvandoPerfil ? 'Salvando...' : 'Salvar dados'}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock className="size-5 text-primary" />
            <div>
              <CardTitle>Alterar Senha</CardTitle>
              <CardDescription>
                Escolha uma senha forte com no mínimo 6 caracteres.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <form onSubmit={senhaForm.handleSubmit(onSubmitSenha)}>
          <CardContent>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="senha-atual">Senha atual</FieldLabel>
                <div className="relative">
                  <Input
                    id="senha-atual"
                    type={mostrarSenhaAtual ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="pr-10"
                    disabled={salvandoSenha}
                    {...senhaForm.register('senha_atual')}
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenhaAtual((prev) => !prev)}
                    aria-label={
                      mostrarSenhaAtual ? 'Ocultar senha' : 'Mostrar senha'
                    }
                    className="absolute right-0 top-0 flex h-full items-center px-3 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    disabled={salvandoSenha}
                  >
                    {mostrarSenhaAtual ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                <FieldError
                  errors={[senhaForm.formState.errors.senha_atual]}
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="nova-senha">Nova senha</FieldLabel>
                  <div className="relative">
                    <Input
                      id="nova-senha"
                      type={mostrarNovaSenha ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="pr-10"
                      disabled={salvandoSenha}
                      {...senhaForm.register('nova_senha')}
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarNovaSenha((prev) => !prev)}
                      aria-label={
                        mostrarNovaSenha ? 'Ocultar senha' : 'Mostrar senha'
                      }
                      className="absolute right-0 top-0 flex h-full items-center px-3 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      disabled={salvandoSenha}
                    >
                      {mostrarNovaSenha ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  <FieldError
                    errors={[senhaForm.formState.errors.nova_senha]}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="confirmacao-senha">
                    Confirmar nova senha
                  </FieldLabel>
                  <div className="relative">
                    <Input
                      id="confirmacao-senha"
                      type={mostrarConfirmacaoSenha ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="pr-10"
                      disabled={salvandoSenha}
                      {...senhaForm.register('confirmacao_senha')}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMostrarConfirmacaoSenha((prev) => !prev)
                      }
                      aria-label={
                        mostrarConfirmacaoSenha
                          ? 'Ocultar senha'
                          : 'Mostrar senha'
                      }
                      className="absolute right-0 top-0 flex h-full items-center px-3 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      disabled={salvandoSenha}
                    >
                      {mostrarConfirmacaoSenha ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  <FieldError
                    errors={[senhaForm.formState.errors.confirmacao_senha]}
                  />
                </Field>
              </div>
            </FieldGroup>
          </CardContent>

          <CardFooter className="border-t pt-4 mt-4 justify-end">
            <Button type="submit" disabled={salvandoSenha}>
              {salvandoSenha ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Lock className="size-4" />
              )}
              {salvandoSenha ? 'Alterando...' : 'Alterar senha'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
