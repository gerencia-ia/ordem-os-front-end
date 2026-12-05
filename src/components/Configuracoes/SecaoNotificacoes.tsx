'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Bell, Save } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/src/components/Ui/card';
import { Button } from '@/src/components/Ui/button';
import { Switch } from '@/src/components/Ui/switch';
import { Separator } from '@/src/components/Ui/separator';
import { Label } from '@/src/components/Ui/label';
import { Spinner } from '@/src/components/Ui/spinner';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { usePermissions } from '@/src/hooks/usePermissions';
import { updateMinhasPreferencias } from '@/src/services/configuracoes.service';
import type { PreferenciasNotificacao } from '@/src/types/configuracao';
import type { NotificacaoTipo } from '@/src/types/notificacao';
import { ROTULOS_TIPO_NOTIFICACAO } from '@/src/utils/notificacoes';

const DESCRICOES_TIPO_NOTIFICACAO: Record<NotificacaoTipo, string> = {
  os_tecnico_atribuido: 'Quando você for atribuído a uma Ordem de Serviço.',
  os_tecnico_removido: 'Quando você for removido de uma Ordem de Serviço.',
  os_concluida: 'Quando um técnico concluir uma Ordem de Serviço.',
  orcamento_aprovado: 'Quando um orçamento for marcado como aprovado.',
  orcamento_recusado: 'Quando um orçamento for marcado como recusado.',
  orcamento_convertido:
    'Quando um orçamento for convertido em Ordem de Serviço.',
};

const TIPOS_POR_PERFIL: Record<'tecnico' | 'gestao', NotificacaoTipo[]> = {
  tecnico: ['os_tecnico_atribuido', 'os_tecnico_removido'],
  gestao: [
    'os_concluida',
    'orcamento_aprovado',
    'orcamento_recusado',
    'orcamento_convertido',
  ],
};

export function SecaoNotificacoes() {
  const { preferencias, atualizarPreferenciasLocal } = useConfiguracoes();
  const { isTecnico } = usePermissions();

  const [rascunho, setRascunho] = useState<PreferenciasNotificacao | null>(
    null,
  );
  const [salvando, setSalvando] = useState(false);

  const exibirToast =
    rascunho?.exibir_toast_tempo_real ?? preferencias.exibir_toast_tempo_real;
  const tiposDesativados =
    rascunho?.tipos_desativados ?? preferencias.tipos_desativados;

  const tiposVisiveis = useMemo<NotificacaoTipo[]>(() => {
    return isTecnico ? TIPOS_POR_PERFIL.tecnico : TIPOS_POR_PERFIL.gestao;
  }, [isTecnico]);

  const setExibirToast = (valor: boolean) => {
    setRascunho((prev) => ({
      exibir_toast_tempo_real: valor,
      tipos_desativados:
        prev?.tipos_desativados ?? preferencias.tipos_desativados,
    }));
  };

  const toggleTipo = (tipo: NotificacaoTipo, ativo: boolean) => {
    setRascunho((prev) => {
      const base = prev ?? preferencias;
      const atuais = base.tipos_desativados;
      const novosTipos = ativo
        ? atuais.filter((t) => t !== tipo)
        : atuais.includes(tipo)
          ? atuais
          : [...atuais, tipo];
      return {
        exibir_toast_tempo_real: base.exibir_toast_tempo_real,
        tipos_desativados: novosTipos,
      };
    });
  };

  const handleSalvar = async () => {
    try {
      setSalvando(true);
      const res = await updateMinhasPreferencias({
        exibir_toast_tempo_real: exibirToast,
        tipos_desativados: tiposDesativados,
      });
      atualizarPreferenciasLocal(res.preferencias_notificacao);
      setRascunho(null);
      toast.success('Preferências de notificação salvas!');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao salvar preferências de notificação';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Bell className="size-5 text-primary" />
          <div>
            <CardTitle>Notificações</CardTitle>
            <CardDescription>
              Controle como e quais notificações do sistema você deseja receber.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="switch-toast-tempo-real" className="text-sm font-medium">
              Exibir alertas (toasts) em tempo real
            </Label>
            <p className="text-xs text-muted-foreground">
              Mostra um aviso flutuante na tela sempre que chegar uma nova
              notificação.
            </p>
          </div>
          <Switch
            id="switch-toast-tempo-real"
            checked={exibirToast}
            onCheckedChange={setExibirToast}
            disabled={salvando}
          />
        </div>

        <Separator />

        <div className="flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-medium">Eventos monitorados</h3>
            <p className="text-xs text-muted-foreground">
              Desative eventos que você não precisa acompanhar no sino de
              notificações.
            </p>
          </div>

          <div className="flex flex-col divide-y rounded-lg border">
            {tiposVisiveis.map((tipo) => {
              const ativo = !tiposDesativados.includes(tipo);
              const switchId = `notif-tipo-${tipo}`;
              return (
                <div
                  key={tipo}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div className="flex flex-col gap-0.5">
                    <Label htmlFor={switchId} className="text-sm font-medium">
                      {ROTULOS_TIPO_NOTIFICACAO[tipo]}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {DESCRICOES_TIPO_NOTIFICACAO[tipo]}
                    </p>
                  </div>
                  <Switch
                    id={switchId}
                    checked={ativo}
                    onCheckedChange={(checked) => toggleTipo(tipo, checked)}
                    disabled={salvando}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>

      <CardFooter className="border-t pt-4 justify-end">
        <Button type="button" onClick={handleSalvar} disabled={salvando}>
          {salvando ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <Save className="size-4" />
          )}
          {salvando ? 'Salvando...' : 'Salvar preferências'}
        </Button>
      </CardFooter>
    </Card>
  );
}
