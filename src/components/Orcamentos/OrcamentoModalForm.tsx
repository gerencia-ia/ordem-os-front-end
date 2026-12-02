'use client';

import {
  ModalFormulario,
  ModalFormularioBody,
  ModalFormularioFooter,
  ModalFormularioHeader,
} from '@/src/components/Ui/modal-formulario';
import { CardColapsavel } from '@/src/components/Ui/card-colapsavel';
import { Button } from '@/src/components/Ui/button';
import { Input } from '@/src/components/Ui/input';
import { Textarea } from '@/src/components/Ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/Ui/select';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/src/components/Ui/field';
import { Spinner } from '@/src/components/Ui/spinner';
import { useOrcamentoForm } from '@/src/hooks/useOrcamentoForm';
import {
  ORCAMENTO_STATUS_EDITAVEIS_OPTIONS,
  type Orcamento,
  type OrcamentoStatusEditavel,
} from '@/src/types/orcamento';
import { SecaoClienteEndereco } from '@/src/components/Ordens/formulario/SecaoClienteEndereco';
import { SecaoEquipamentos } from '@/src/components/Ordens/formulario/SecaoEquipamentos';
import { SecaoServicosOrcamento } from './formulario/SecaoServicosOrcamento';
import { SecaoMateriais } from '@/src/components/Ordens/formulario/SecaoMateriais';
import { CalendarClock, FileText, Lock, Pencil, PlusCircle } from 'lucide-react';

interface OrcamentoModalFormProps {
  aberto: boolean;
  orcamentoInicial?: Orcamento | null;
  onOpenChange: (aberto: boolean) => void;
  onSucesso: () => void;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);

export function OrcamentoModalForm({
  aberto,
  orcamentoInicial,
  onOpenChange,
  onSucesso,
}: OrcamentoModalFormProps) {
  const {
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
    onSubmit,
  } = useOrcamentoForm({
    orcamentoInicial,
    onSuccess: () => {
      onOpenChange(false);
      onSucesso();
    },
  });

  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const clienteId = Number(watch('cliente_id')) || 0;
  const statusAtual = watch('status');
  const equipamentosSelecionados = equipamentos.filter((eq) =>
    equipamentoIdsSelecionados.includes(Number(eq.id)),
  );

  return (
    <ModalFormulario open={aberto} onOpenChange={onOpenChange} tamanho="xl">
      <ModalFormularioHeader
        icon={
          isEdicao ? (
            <Pencil className="size-5" />
          ) : (
            <PlusCircle className="size-5" />
          )
        }
        title={
          isEdicao
            ? `Editar Orçamento #${orcamentoInicial?.numero_orcamento}`
            : 'Novo Orçamento'
        }
        description={
          isEdicao
            ? 'Atualize os itens, valores e condições da proposta comercial.'
            : 'Monte a proposta comercial com serviços, materiais, validade e desconto.'
        }
      />

      <form
        onSubmit={onSubmit}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <ModalFormularioBody className="flex flex-col gap-4">
          {isAprovado && (
            <div className="flex items-start gap-2.5 rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-800 dark:text-blue-300">
              <Lock className="size-4 shrink-0 mt-0.5" />
              <p>
                Este orçamento está <strong>aprovado</strong>. Não é possível
                adicionar, editar ou excluir serviços, materiais ou valores —
                apenas vincular cliente, endereço e equipamentos compatíveis aos
                serviços já cadastrados.
              </p>
            </div>
          )}

          <SecaoClienteEndereco
            form={form}
            clientes={clientes}
            clienteAtual={clienteAtual}
            loadingClientes={loadingDados}
            onClienteChange={onClienteChange}
            onAdicionarCliente={adicionarNovoCliente}
            obrigatorio={isAprovado}
            titulo={
              isAprovado
                ? 'Cliente e Local de Atendimento'
                : 'Cliente e Local (Opcional)'
            }
          />

          {clienteId > 0 && (
            <SecaoEquipamentos
              clienteId={clienteId}
              equipamentos={equipamentos}
              equipamentoIdsSelecionados={equipamentoIdsSelecionados}
              loadingEquipamentos={loadingEquipamentos}
              onChangeEquipamentos={setEquipamentosSelecionados}
              onAdicionarEquipamento={adicionarNovoEquipamento}
              titulo={
                isAprovado
                  ? 'Equipamentos Vinculados'
                  : 'Equipamentos Vinculados (Opcional)'
              }
              andaresPermitidosIds={isAprovado ? andaresPermitidosIds : undefined}
              desabilitarSelecao={isAprovado}
            />
          )}

          <SecaoServicosOrcamento
            andares={andares}
            servicos={servicos}
            equipamentosSelecionados={equipamentosSelecionados}
            equipamentosDisponiveis={equipamentos}
            clienteId={clienteId}
            orcamentoServicosSelecionados={orcamentoServicosSelecionados}
            valorTotal={valorTotalServicos}
            loading={loadingDados}
            somenteLeitura={isAprovado}
            errorMessage={
              errors.orcamento_servicos?.message ||
              errors.orcamento_servicos?.root?.message
            }
            onChangeServicosEquipamento={setServicosPorEquipamento}
            onChangeServicosAvulsosPorAndar={setServicosAvulsosPorAndar}
            onAssociarEquipamento={associarEquipamentoAoServico}
            onAlterarQuantidade={atualizarQuantidadeServico}
            onRemoverServico={removerServico}
          />

          <SecaoMateriais
            materiais={materiais}
            itens={materiaisSelecionados}
            loading={loadingDados}
            somenteLeitura={isAprovado}
            onAdicionar={adicionarMaterial}
            onRemover={removerMaterial}
          />

          <CardColapsavel
            titulo="Validade, Desconto e Condições"
            icone={<CalendarClock className="size-4 text-primary" />}
            resumo={`Status: ${statusAtual} • Desconto: ${formatarMoeda(descontoNumerico)}`}
            defaultOpenMobile={true}
            hasError={Boolean(errors.desconto || errors.data_validade)}
            className="bg-card/40 border-border/70"
            contentClassName="flex flex-col gap-4"
          >
            <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="orc-status">Status</FieldLabel>
                <Select
                  value={statusAtual}
                  onValueChange={(val) =>
                    setValue('status', val as OrcamentoStatusEditavel, {
                      shouldValidate: true,
                    })
                  }
                  disabled={isAprovado}
                >
                  <SelectTrigger id="orc-status">
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORCAMENTO_STATUS_EDITAVEIS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field data-invalid={Boolean(errors.data_validade)}>
                <FieldLabel htmlFor="orc-validade">Data de Validade</FieldLabel>
                <Input
                  id="orc-validade"
                  type="date"
                  disabled={isAprovado}
                  {...register('data_validade')}
                />
                <FieldError errors={[errors.data_validade]} />
              </Field>

              <Field data-invalid={Boolean(errors.desconto)}>
                <FieldLabel htmlFor="orc-desconto">Desconto (R$)</FieldLabel>
                <Input
                  id="orc-desconto"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  disabled={isAprovado}
                  {...register('desconto')}
                />
                <FieldError errors={[errors.desconto]} />
              </Field>
            </FieldGroup>

            <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="orc-condicoes">
                  Condições de Pagamento
                </FieldLabel>
                <Textarea
                  id="orc-condicoes"
                  rows={3}
                  placeholder="Ex.: 50% na aprovação e 50% na conclusão..."
                  disabled={isAprovado}
                  {...register('condicoes_pagamento')}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="orc-observacao">Observações</FieldLabel>
                <Textarea
                  id="orc-observacao"
                  rows={3}
                  placeholder="Informações adicionais que aparecerão no PDF..."
                  disabled={isAprovado}
                  {...register('observacao')}
                />
              </Field>
            </FieldGroup>
          </CardColapsavel>
        </ModalFormularioBody>

        <ModalFormularioFooter
          leftSlot={
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-muted-foreground text-xs">Subtotal:</span>
                <span className="text-xs font-medium tabular-nums">
                  {formatarMoeda(subtotalBruto)}
                </span>
              </div>
              {descontoNumerico > 0 && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-muted-foreground text-xs">
                    Desconto:
                  </span>
                  <span className="text-xs font-medium text-rose-600 tabular-nums">
                    - {formatarMoeda(descontoNumerico)}
                  </span>
                </div>
              )}
              <div className="flex items-baseline gap-1.5">
                <span className="text-muted-foreground text-xs font-medium">
                  Total:
                </span>
                <span className="text-success text-base font-bold tabular-nums">
                  {formatarMoeda(valorTotalFinal)}
                </span>
              </div>
            </div>
          }
        >
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando || loadingDados}>
            {salvando ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <FileText className="size-4 mr-1.5" />
            )}
            {isEdicao ? 'Salvar Alterações' : 'Criar Orçamento'}
          </Button>
        </ModalFormularioFooter>
      </form>
    </ModalFormulario>
  );
}
