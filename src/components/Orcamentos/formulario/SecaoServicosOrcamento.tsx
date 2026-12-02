'use client';

import { useMemo, useState } from 'react';
import { CardColapsavel } from '@/src/components/Ui/card-colapsavel';
import { Badge } from '@/src/components/Ui/badge';
import { Button } from '@/src/components/Ui/button';
import { Skeleton } from '@/src/components/Ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/Ui/select';
import { Field, FieldLabel } from '@/src/components/Ui/field';
import {
  ComboboxMultiple,
  type ComboboxOption,
} from '@/src/components/Ui/combobox';
import type { Andar } from '@/src/types/andar';
import type { Equipamento } from '@/src/types/equipamento';
import type { OrcamentoServicoFormItem } from '@/src/types/orcamento';
import type { Servico } from '@/src/types/servico';
import { formatarDuracaoHHMM } from '@/src/utils/date';
import { AlertTriangle, Cpu, Layers, Minus, Plus, Trash2, Wrench } from 'lucide-react';

interface SecaoServicosOrcamentoProps {
  andares: Andar[];
  servicos: Servico[];
  equipamentosSelecionados: Equipamento[];
  equipamentosDisponiveis?: Equipamento[];
  clienteId?: number;
  orcamentoServicosSelecionados: OrcamentoServicoFormItem[];
  valorTotal: number;
  loading: boolean;
  somenteLeitura?: boolean;
  errorMessage?: string;
  onChangeServicosEquipamento: (
    equipamentoId: number,
    valorPorAndarIds: number[],
  ) => void;
  onChangeServicosAvulsosPorAndar: (
    andarId: number,
    valorPorAndarIds: number[],
  ) => void;
  onAssociarEquipamento?: (
    indice: number,
    equipamentoId: number | null,
  ) => void;
  onAlterarQuantidade: (
    equipamentoId: number | null,
    valorPorAndarId: number,
    quantidade: number,
  ) => void;
  onRemoverServico: (
    equipamentoId: number | null,
    valorPorAndarId: number,
  ) => void;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);

export function SecaoServicosOrcamento({
  andares,
  servicos,
  equipamentosSelecionados,
  equipamentosDisponiveis = [],
  clienteId = 0,
  orcamentoServicosSelecionados,
  valorTotal,
  loading,
  somenteLeitura = false,
  errorMessage,
  onChangeServicosEquipamento,
  onChangeServicosAvulsosPorAndar,
  onAssociarEquipamento,
  onAlterarQuantidade,
  onRemoverServico,
}: SecaoServicosOrcamentoProps) {
  const [andarSelecionadoManual, setAndarSelecionadoManual] = useState('');

  const andarSelecionadoId = useMemo(() => {
    if (andarSelecionadoManual) return andarSelecionadoManual;
    if (andares.length === 1) return String(andares[0].id);
    return '';
  }, [andarSelecionadoManual, andares]);

  const vpaLookup = useMemo(() => {
    const mapa = new Map<
      number,
      { servico: Servico; valor: number; andarId: number; andarDescricao: string }
    >();
    const andaresMap = new Map(andares.map((a) => [Number(a.id), a.descricao]));

    for (const servico of servicos) {
      for (const vpa of servico.valores_por_andares || []) {
        const andarId = Number(vpa.andar_id);
        mapa.set(Number(vpa.id), {
          servico,
          valor: Number(vpa.valor) || 0,
          andarId,
          andarDescricao:
            vpa.andar?.descricao ||
            andaresMap.get(andarId) ||
            `Andar #${andarId}`,
        });
      }
    }
    return mapa;
  }, [servicos, andares]);

  const construirOpcoesPorAndar = (andarId: number): ComboboxOption[] =>
    servicos.map((servico) => {
      const vpa = servico.valores_por_andares?.find(
        (v) => Number(v.andar_id) === andarId,
      );

      if (!vpa) {
        return {
          value: `sem-preco-${servico.id}`,
          label: servico.nome,
          disabled: true,
          disabledReason: 'Sem preço p/ andar',
        };
      }

      const tempo = servico.tempo_servico
        ? ` • ${formatarDuracaoHHMM(servico.tempo_servico)}`
        : '';

      return {
        value: String(vpa.id),
        label: servico.nome,
        meta: `${formatarMoeda(Number(vpa.valor) || 0)}${tempo}`,
      };
    });

  const itensAvulsos = useMemo(
    () =>
      orcamentoServicosSelecionados.filter(
        (item) => !item.equipamento_id || Number(item.equipamento_id) <= 0,
      ),
    [orcamentoServicosSelecionados],
  );

  const andarIdNum = Number(andarSelecionadoId) || 0;
  const opcoesAndarAtual = useMemo(
    () => (andarIdNum > 0 ? construirOpcoesPorAndar(andarIdNum) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [andarIdNum, servicos],
  );

  const valoresAvulsosAndarAtual = useMemo(() => {
    if (!andarIdNum) return [];
    return itensAvulsos
      .filter((item) => {
        const info = vpaLookup.get(Number(item.valor_por_andar_id));
        return info?.andarId === andarIdNum;
      })
      .map((item) => String(item.valor_por_andar_id));
  }, [itensAvulsos, andarIdNum, vpaLookup]);

  return (
    <CardColapsavel
      titulo={
        <span className="flex items-center gap-2">
          <span>
            Serviços e Mão de Obra{' '}
            {!somenteLeitura && <span className="text-destructive">*</span>}
          </span>
          <span className="text-muted-foreground hidden text-xs font-normal sm:inline">
            ({orcamentoServicosSelecionados.length} selecionado(s))
          </span>
        </span>
      }
      icone={<Wrench className="size-4 text-primary" />}
      resumo={`${orcamentoServicosSelecionados.length} selecionado(s) • ${formatarMoeda(valorTotal)}`}
      defaultOpenMobile={true}
      hasError={Boolean(errorMessage)}
      headerAction={
        <div className="hidden text-right sm:block">
          <span className="text-muted-foreground mr-1.5 text-xs">
            Subtotal:
          </span>
          <span className="text-success text-sm font-bold tabular-nums">
            {formatarMoeda(valorTotal)}
          </span>
        </div>
      }
      className="bg-card/40 border-border/70"
      contentClassName="flex flex-col gap-4"
    >
      {loading ? (
        <Skeleton className="h-12 w-full" />
      ) : somenteLeitura ? (
        <div className="divide-y rounded-md border bg-card/50">
          {orcamentoServicosSelecionados.map((item, indice) => {
            const vpaId = Number(item.valor_por_andar_id);
            const info = vpaLookup.get(vpaId);
            const valorUnit = info?.valor ?? 0;
            const qtd = Number(item.quantidade) || 1;
            const eqIdAtual = item.equipamento_id
              ? Number(item.equipamento_id)
              : null;
            const compativeis = info?.andarId
              ? equipamentosDisponiveis.filter(
                  (eq) => Number(eq.andar_id) === info.andarId,
                )
              : [];

            return (
              <div
                key={`readonly-${item.id ?? indice}-${vpaId}`}
                className="flex flex-col gap-2.5 px-3 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-medium text-sm">
                      {info?.servico.nome ?? 'Serviço'}
                    </p>
                    {info?.andarDescricao && (
                      <Badge variant="secondary" className="py-0 text-[10px]">
                        {info.andarDescricao}
                      </Badge>
                    )}
                    {!eqIdAtual && (
                      <Badge
                        variant="outline"
                        className="border-amber-500/50 text-amber-600 dark:text-amber-400 py-0 text-[10px]"
                      >
                        Sem equipamento
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground tabular-nums mt-0.5">
                    {qtd}x {formatarMoeda(valorUnit)} ={' '}
                    <span className="font-semibold text-foreground">
                      {formatarMoeda(valorUnit * qtd)}
                    </span>
                    {info?.servico.tempo_servico
                      ? ` • ${formatarDuracaoHHMM(info.servico.tempo_servico)}`
                      : ''}
                  </p>
                </div>

                {onAssociarEquipamento && (
                  <div className="flex flex-col gap-1 sm:w-[270px]">
                    <Select
                      value={eqIdAtual ? String(eqIdAtual) : 'nenhum'}
                      onValueChange={(val) =>
                        onAssociarEquipamento(
                          indice,
                          val === 'nenhum' ? null : Number(val),
                        )
                      }
                      disabled={!clienteId || compativeis.length === 0}
                    >
                      <SelectTrigger className="h-8 text-xs w-full">
                        <SelectValue
                          placeholder={
                            !clienteId
                              ? 'Selecione um cliente acima'
                              : compativeis.length === 0
                                ? `Sem equipamento (${info?.andarDescricao ?? 'andar'})`
                                : 'Associar equipamento...'
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nenhum">Sem equipamento</SelectItem>
                        {compativeis.map((eq) => (
                          <SelectItem key={eq.id} value={String(eq.id)}>
                            {eq.marca} ({eq.btus}) • {eq.local_instalacao}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {clienteId > 0 && compativeis.length === 0 && (
                      <span className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="size-3 shrink-0" />
                        Cadastre um equipamento para{' '}
                        {info?.andarDescricao ?? 'este andar'} acima.
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : servicos.length === 0 ? (
        <p className="text-muted-foreground py-2 text-xs italic">
          Nenhum serviço disponível no catálogo.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Bloco 1: Serviços vinculados a equipamentos selecionados */}
          {equipamentosSelecionados.length > 0 && (
            <div className="flex flex-col gap-3">
              {equipamentosSelecionados.map((eq) => {
                const eqId = Number(eq.id);
                const andarId = Number(eq.andar_id);
                const opcoesServico = construirOpcoesPorAndar(andarId);

                const selecionadosEquipamento =
                  orcamentoServicosSelecionados.filter(
                    (item) => Number(item.equipamento_id) === eqId,
                  );

                const valoresSelecionados = selecionadosEquipamento.map(
                  (item) => String(item.valor_por_andar_id),
                );

                return (
                  <div
                    key={eq.id}
                    className="border-border/70 bg-background/60 flex flex-col gap-3 rounded-lg border p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Cpu className="size-3.5 shrink-0 text-primary" />
                      <span className="font-semibold">{eq.marca}</span>
                      <span className="text-muted-foreground">
                        ({eq.btus})
                      </span>
                      <span className="text-muted-foreground">
                        • {eq.local_instalacao}
                      </span>
                      {eq.andar?.descricao && (
                        <Badge variant="secondary" className="py-0 text-[10px]">
                          {eq.andar.descricao}
                        </Badge>
                      )}
                    </div>

                    <ComboboxMultiple
                      options={opcoesServico}
                      value={valoresSelecionados}
                      onValueChange={(vals) =>
                        onChangeServicosEquipamento(
                          eqId,
                          vals
                            .map(Number)
                            .filter((id) => Number.isFinite(id) && id > 0),
                        )
                      }
                      placeholder="Selecione os serviços para este equipamento..."
                      searchPlaceholder="Buscar serviço..."
                      emptyMessage="Nenhum serviço encontrado."
                    />

                    {selecionadosEquipamento.length > 0 && (
                      <div className="divide-y rounded-md border bg-card/50">
                        {selecionadosEquipamento.map((item) => {
                          const vpaId = Number(item.valor_por_andar_id);
                          const info = vpaLookup.get(vpaId);
                          const valorUnit = info?.valor ?? 0;
                          const qtd = Number(item.quantidade) || 1;

                          return (
                            <div
                              key={`${eqId}-${vpaId}`}
                              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">
                                  {info?.servico.nome ?? 'Serviço'}
                                </p>
                                <p className="text-muted-foreground tabular-nums">
                                  {formatarMoeda(valorUnit)} un.
                                  {info?.servico.tempo_servico
                                    ? ` • ${formatarDuracaoHHMM(info.servico.tempo_servico)}`
                                    : ''}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="flex items-center rounded-md border">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="size-7 rounded-none"
                                    onClick={() =>
                                      onAlterarQuantidade(
                                        eqId,
                                        vpaId,
                                        qtd - 1,
                                      )
                                    }
                                    disabled={qtd <= 1}
                                    aria-label="Diminuir quantidade"
                                  >
                                    <Minus className="size-3" />
                                  </Button>
                                  <span className="w-7 text-center font-medium tabular-nums">
                                    {qtd}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="size-7 rounded-none"
                                    onClick={() =>
                                      onAlterarQuantidade(
                                        eqId,
                                        vpaId,
                                        qtd + 1,
                                      )
                                    }
                                    aria-label="Aumentar quantidade"
                                  >
                                    <Plus className="size-3" />
                                  </Button>
                                </div>

                                <span className="min-w-[74px] text-right font-semibold tabular-nums">
                                  {formatarMoeda(valorUnit * qtd)}
                                </span>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  className="size-7 text-muted-foreground hover:text-destructive"
                                  onClick={() => onRemoverServico(eqId, vpaId)}
                                  aria-label={`Remover ${info?.servico.nome ?? 'serviço'}`}
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Bloco 2: Seleção direta por Andar (sem equipamento) */}
          {(equipamentosSelecionados.length === 0 || itensAvulsos.length > 0) && (
            <div className="border-border/70 bg-background/60 flex flex-col gap-3 rounded-lg border p-3">
              {equipamentosSelecionados.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Layers className="size-3.5 text-primary" />
                  <span>Serviços avulsos por andar (sem equipamento)</span>
                </div>
              )}

              {andares.length === 0 ? (
                <p className="text-muted-foreground text-xs italic">
                  Nenhum andar cadastrado no sistema.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-[220px_1fr]">
                  <Field>
                    <FieldLabel htmlFor="orc-andar-servico">
                      Andar <span className="text-destructive">*</span>
                    </FieldLabel>
                    <Select
                      value={andarSelecionadoId}
                      onValueChange={setAndarSelecionadoManual}
                    >
                      <SelectTrigger id="orc-andar-servico" className="w-full">
                        <SelectValue placeholder="Selecione o andar..." />
                      </SelectTrigger>
                      <SelectContent>
                        {andares.map((andar) => (
                          <SelectItem key={andar.id} value={String(andar.id)}>
                            {andar.descricao}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="orc-servicos-andar">
                      Serviços <span className="text-destructive">*</span>
                    </FieldLabel>
                    <ComboboxMultiple
                      id="orc-servicos-andar"
                      options={opcoesAndarAtual}
                      value={valoresAvulsosAndarAtual}
                      onValueChange={(vals) => {
                        if (!andarIdNum) return;
                        onChangeServicosAvulsosPorAndar(
                          andarIdNum,
                          vals
                            .map(Number)
                            .filter((id) => Number.isFinite(id) && id > 0),
                        );
                      }}
                      disabled={!andarIdNum}
                      placeholder={
                        andarIdNum
                          ? 'Selecione os serviços para este andar...'
                          : 'Selecione o andar primeiro'
                      }
                      searchPlaceholder="Buscar serviço..."
                      emptyMessage="Nenhum serviço encontrado."
                    />
                  </Field>
                </div>
              )}

              {itensAvulsos.length > 0 && (
                <div className="divide-y rounded-md border bg-card/50">
                  {itensAvulsos.map((item) => {
                    const vpaId = Number(item.valor_por_andar_id);
                    const info = vpaLookup.get(vpaId);
                    const valorUnit = info?.valor ?? 0;
                    const qtd = Number(item.quantidade) || 1;
                    const indiceReal =
                      orcamentoServicosSelecionados.indexOf(item);
                    const compativeis =
                      clienteId > 0 && info?.andarId
                        ? equipamentosDisponiveis.filter(
                            (eq) => Number(eq.andar_id) === info.andarId,
                          )
                        : [];

                    return (
                      <div
                        key={`avulso-${vpaId}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate font-medium">
                              {info?.servico.nome ?? 'Serviço'}
                            </p>
                            {info?.andarDescricao && (
                              <Badge
                                variant="secondary"
                                className="py-0 text-[10px]"
                              >
                                {info.andarDescricao}
                              </Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground tabular-nums">
                            {formatarMoeda(valorUnit)} un.
                            {info?.servico.tempo_servico
                              ? ` • ${formatarDuracaoHHMM(info.servico.tempo_servico)}`
                              : ''}
                          </p>
                        </div>

                        {clienteId > 0 &&
                          onAssociarEquipamento &&
                          indiceReal >= 0 && (
                            <Select
                              value="nenhum"
                              onValueChange={(val) =>
                                onAssociarEquipamento(
                                  indiceReal,
                                  val === 'nenhum' ? null : Number(val),
                                )
                              }
                              disabled={compativeis.length === 0}
                            >
                              <SelectTrigger className="h-7 w-[190px] text-[11px]">
                                <SelectValue
                                  placeholder={
                                    compativeis.length === 0
                                      ? `Sem equip. (${info?.andarDescricao ?? 'andar'})`
                                      : 'Vincular equipamento...'
                                  }
                                />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="nenhum">
                                  Vincular equipamento...
                                </SelectItem>
                                {compativeis.map((eq) => (
                                  <SelectItem key={eq.id} value={String(eq.id)}>
                                    {eq.marca} ({eq.btus}) •{' '}
                                    {eq.local_instalacao}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}

                        <div className="flex items-center gap-2">
                          <div className="flex items-center rounded-md border">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="size-7 rounded-none"
                              onClick={() =>
                                onAlterarQuantidade(null, vpaId, qtd - 1)
                              }
                              disabled={qtd <= 1}
                              aria-label="Diminuir quantidade"
                            >
                              <Minus className="size-3" />
                            </Button>
                            <span className="w-7 text-center font-medium tabular-nums">
                              {qtd}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="size-7 rounded-none"
                              onClick={() =>
                                onAlterarQuantidade(null, vpaId, qtd + 1)
                              }
                              aria-label="Aumentar quantidade"
                            >
                              <Plus className="size-3" />
                            </Button>
                          </div>

                          <span className="min-w-[74px] text-right font-semibold tabular-nums">
                            {formatarMoeda(valorUnit * qtd)}
                          </span>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => onRemoverServico(null, vpaId)}
                            aria-label={`Remover ${info?.servico.nome ?? 'serviço'}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <p className="text-destructive text-xs font-medium">{errorMessage}</p>
      )}
    </CardColapsavel>
  );
}
