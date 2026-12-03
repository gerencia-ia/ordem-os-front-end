'use client';

import { useMemo } from 'react';
import {
  ModalFormulario,
  ModalFormularioBody,
  ModalFormularioFooter,
  ModalFormularioHeader,
} from '@/src/components/Ui/modal-formulario';
import { Button } from '@/src/components/Ui/button';
import { Input } from '@/src/components/Ui/input';
import { Field, FieldGroup, FieldLabel } from '@/src/components/Ui/field';
import {
  ComboboxSingle,
  type ComboboxOption,
} from '@/src/components/Ui/combobox';
import { Spinner } from '@/src/components/Ui/spinner';
import { Badge } from '@/src/components/Ui/badge';
import type { Material } from '@/src/types/material';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  materiais: Material[];
  loading: boolean;
  materialId: string;
  nome: string;
  valor: string;
  onMaterialIdChange: (value: string) => void;
  onNomeChange: (value: string) => void;
  onValorChange: (value: string) => void;
  onSalvar: () => void;
  salvando: boolean;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);

export function OrdemModalAdicionarMaterial({
  open,
  onOpenChange,
  materiais,
  loading,
  materialId,
  nome,
  valor,
  onMaterialIdChange,
  onNomeChange,
  onValorChange,
  onSalvar,
  salvando,
}: Props) {
  const materialSelecionado = useMemo(
    () => materiais.find((m) => String(m.id) === materialId),
    [materiais, materialId],
  );
  const isCatalogo = materialId !== 'avulso' && Boolean(materialSelecionado);

  const materialOptions: ComboboxOption[] = useMemo(
    () => [
      {
        value: 'avulso',
        label: 'Lançamento avulso',
        description: 'Informar nome e valor manualmente',
      },
      ...materiais.map((m) => ({
        value: String(m.id),
        label: m.nome,
        meta: formatarMoeda(Number(m.valor_referencia ?? 0)),
      })),
    ],
    [materiais],
  );

  return (
    <ModalFormulario open={open} onOpenChange={onOpenChange} tamanho="md">
      <ModalFormularioHeader
        title="Lançar material na OS"
        description="Selecione um item do catálogo ou informe um material avulso."
      />

      <ModalFormularioBody>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="material-os-catalogo">
              Material cadastrado
            </FieldLabel>
            <ComboboxSingle
              id="material-os-catalogo"
              options={materialOptions}
              value={materialId}
              onValueChange={(val) => onMaterialIdChange(val || 'avulso')}
              placeholder="Lançamento avulso"
              searchPlaceholder="Buscar material..."
              emptyMessage="Nenhum material encontrado."
              disabled={loading || salvando}
            />
          </Field>

          {isCatalogo && materialSelecionado ? (
            <div className="rounded-md border bg-muted/40 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">
                    {materialSelecionado.nome}
                  </span>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    Catálogo
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Nome e valor definidos pelo catálogo
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums shrink-0">
                {formatarMoeda(
                  Number(materialSelecionado.valor_referencia ?? 0),
                )}
              </span>
            </div>
          ) : (
            <>
              <Field>
                <FieldLabel htmlFor="material-os-nome">Nome</FieldLabel>
                <Input
                  id="material-os-nome"
                  value={nome}
                  onChange={(event) => onNomeChange(event.target.value)}
                  placeholder="Nome do material"
                  disabled={salvando}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="material-os-valor">
                  Valor lançado (R$)
                </FieldLabel>
                <Input
                  id="material-os-valor"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={valor}
                  onChange={(event) => onValorChange(event.target.value)}
                  placeholder="0,00"
                  disabled={salvando}
                />
              </Field>
            </>
          )}
        </FieldGroup>
      </ModalFormularioBody>

      <ModalFormularioFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={salvando}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          onClick={onSalvar}
          disabled={
            !nome.trim() ||
            valor.trim() === '' ||
            !Number.isFinite(Number(valor)) ||
            Number(valor) < 0 ||
            salvando ||
            loading
          }
        >
          {salvando && <Spinner data-icon="inline-start" />}
          {salvando ? 'Incluindo...' : 'Incluir na OS'}
        </Button>
      </ModalFormularioFooter>
    </ModalFormulario>
  );
}
