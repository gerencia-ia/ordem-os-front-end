'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Check,
  ImageIcon,
  Palette,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/src/components/Ui/card';
import { Button } from '@/src/components/Ui/button';
import { Spinner } from '@/src/components/Ui/spinner';
import { cn } from '@/src/lib/utils';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import {
  removerLogoSistema,
  updateConfiguracoesSistema,
  uploadLogoSistema,
} from '@/src/services/configuracoes.service';
import type { CorPrimariaTema } from '@/src/types/configuracao';

interface PaletaCorOpcao {
  valor: CorPrimariaTema;
  nome: string;
  descricao: string;
  corClara: string;
  corEscura: string;
}

const PALETAS_CORES: PaletaCorOpcao[] = [
  {
    valor: 'azul_petroleo',
    nome: 'Azul Petróleo',
    descricao: 'Padrão equilibrado com ótimo contraste.',
    corClara: 'oklch(0.42 0.15 205)',
    corEscura: 'oklch(0.65 0.12 205)',
  },
  {
    valor: 'azul_royal',
    nome: 'Azul Royal',
    descricao: 'Corporativo clássico de alta legibilidade.',
    corClara: 'oklch(0.45 0.17 255)',
    corEscura: 'oklch(0.68 0.14 255)',
  },
  {
    valor: 'esmeralda',
    nome: 'Verde Esmeralda',
    descricao: 'Visual limpo e descansado para uso contínuo.',
    corClara: 'oklch(0.44 0.13 160)',
    corEscura: 'oklch(0.68 0.13 160)',
  },
  {
    valor: 'indigo',
    nome: 'Índigo',
    descricao: 'Moderno com destaque nítido em botões e links.',
    corClara: 'oklch(0.44 0.16 278)',
    corEscura: 'oklch(0.69 0.14 278)',
  },
  {
    valor: 'terracota',
    nome: 'Terracota',
    descricao: 'Tom quente acolhedor sem perder contraste.',
    corClara: 'oklch(0.48 0.14 42)',
    corEscura: 'oklch(0.71 0.13 48)',
  },
  {
    valor: 'grafite',
    nome: 'Grafite',
    descricao: 'Neutro sóbrio e minimalista.',
    corClara: 'oklch(0.32 0.02 250)',
    corEscura: 'oklch(0.76 0.02 250)',
  },
];

const TIPOS_LOGO_ACEITOS = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);
const TAMANHO_MAXIMO_LOGO_BYTES = 2 * 1024 * 1024;

export function SecaoAparencia() {
  const { configuracoes, atualizarConfiguracoesLocal } = useConfiguracoes();

  const [corEditada, setCorEditada] = useState<CorPrimariaTema | null>(null);
  const [salvandoCor, setSalvandoCor] = useState(false);

  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [removendoLogo, setRemovendoLogo] = useState(false);
  const inputLogoRef = useRef<HTMLInputElement | null>(null);

  const corSelecionada = corEditada ?? configuracoes.aparencia_cor_primaria;
  const ocupandoLogo = enviandoLogo || removendoLogo;

  const handleSalvarCor = async () => {
    try {
      setSalvandoCor(true);
      const atualizada = await updateConfiguracoesSistema({
        configuracao: {
          aparencia_cor_primaria: corSelecionada,
        },
      });
      atualizarConfiguracoesLocal(atualizada);
      setCorEditada(null);
      toast.success('Cor do tema atualizada para todo o sistema!');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao atualizar a cor do tema';
      toast.error(msg);
    } finally {
      setSalvandoCor(false);
    }
  };

  const handleSelecionarArquivo = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const arquivo = e.target.files?.[0];
    if (inputLogoRef.current) {
      inputLogoRef.current.value = '';
    }
    if (!arquivo) return;

    if (!TIPOS_LOGO_ACEITOS.has(arquivo.type)) {
      toast.error(
        'Formato inválido. Envie uma imagem PNG, JPG, WEBP ou SVG.',
      );
      return;
    }

    if (arquivo.size > TAMANHO_MAXIMO_LOGO_BYTES) {
      toast.error('A logo deve ter no máximo 2MB.');
      return;
    }

    try {
      setEnviandoLogo(true);
      const atualizada = await uploadLogoSistema(arquivo);
      atualizarConfiguracoesLocal(atualizada);
      toast.success('Logo do sistema atualizada com sucesso!');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao enviar logo do sistema';
      toast.error(msg);
    } finally {
      setEnviandoLogo(false);
    }
  };

  const handleRemoverLogo = async () => {
    try {
      setRemovendoLogo(true);
      const atualizada = await removerLogoSistema();
      atualizarConfiguracoesLocal(atualizada);
      toast.success('Logo removida. O ícone padrão foi restaurado.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao remover logo do sistema';
      toast.error(msg);
    } finally {
      setRemovendoLogo(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="size-5 text-primary" />
            <div>
              <CardTitle>Cor do Tema do Sistema</CardTitle>
              <CardDescription>
                Escolha uma paleta predefinida aplicada globalmente para todos os
                usuários. Cada usuário continua podendo alternar entre modo
                Claro e Escuro na barra superior.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PALETAS_CORES.map((paleta) => {
              const ativa = corSelecionada === paleta.valor;
              return (
                <button
                  key={paleta.valor}
                  type="button"
                  disabled={salvandoCor}
                  onClick={() => setCorEditada(paleta.valor)}
                  className={cn(
                    'relative flex flex-col items-start gap-2.5 rounded-lg border p-4 text-left transition-colors cursor-pointer',
                    ativa
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:bg-muted/50',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="size-5 rounded-full border border-black/10 shadow-xs"
                        style={{ backgroundColor: paleta.corClara }}
                        title="Tom no modo claro"
                      />
                      <span
                        className="size-5 rounded-full border border-white/15 shadow-xs"
                        style={{ backgroundColor: paleta.corEscura }}
                        title="Tom no modo escuro"
                      />
                    </div>
                    {ativa && (
                      <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-semibold">{paleta.nome}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {paleta.descricao}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>

        <CardFooter className="border-t pt-4 justify-end">
          <Button
            type="button"
            onClick={handleSalvarCor}
            disabled={salvandoCor}
          >
            {salvandoCor ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Save className="size-4" />
            )}
            {salvandoCor ? 'Salvando...' : 'Salvar cor do tema'}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ImageIcon className="size-5 text-primary" />
            <div>
              <CardTitle>Logo do Sistema</CardTitle>
              <CardDescription>
                Personalize a marca exibida na barra lateral para toda a equipe.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border p-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border bg-muted/40 overflow-hidden">
              {configuracoes.logo_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={configuracoes.logo_url}
                  alt={configuracoes.empresa_nome || 'Logo do sistema'}
                  className="size-full object-contain p-1.5"
                />
              ) : (
                <span className="font-bold text-primary text-lg">OS</span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">
                {configuracoes.logo_url
                  ? 'Logo personalizada ativa'
                  : 'Nenhuma logo personalizada'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Formatos aceitos: PNG, JPG, WEBP ou SVG • Tamanho máximo: 2MB.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputLogoRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={handleSelecionarArquivo}
                disabled={ocupandoLogo}
              />

              <Button
                type="button"
                variant="outline"
                onClick={() => inputLogoRef.current?.click()}
                disabled={ocupandoLogo}
              >
                {enviandoLogo ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <Upload className="size-4" />
                )}
                {enviandoLogo
                  ? 'Enviando...'
                  : configuracoes.logo_url
                    ? 'Alterar logo'
                    : 'Enviar logo'}
              </Button>

              {configuracoes.logo_url && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleRemoverLogo}
                  disabled={ocupandoLogo}
                >
                  {removendoLogo ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                  {removendoLogo ? 'Removendo...' : 'Remover'}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
