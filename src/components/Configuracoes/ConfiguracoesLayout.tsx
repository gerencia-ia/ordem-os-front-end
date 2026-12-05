'use client';

import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Bell,
  Building2,
  ClipboardList,
  FileText,
  Palette,
  Settings,
  UserCircle,
  type LucideIcon,
} from 'lucide-react';

import { Skeleton } from '@/src/components/Ui/skeleton';
import { cn } from '@/src/lib/utils';
import { usePermissions } from '@/src/hooks/usePermissions';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { SecaoContaSeguranca } from './SecaoContaSeguranca';
import { SecaoNotificacoes } from './SecaoNotificacoes';
import { SecaoEmpresa } from './SecaoEmpresa';
import { SecaoAparencia } from './SecaoAparencia';
import { SecaoOrcamentos } from './SecaoOrcamentos';
import { SecaoOrdens } from './SecaoOrdens';

type AbaId =
  | 'conta'
  | 'notificacoes'
  | 'empresa'
  | 'aparencia'
  | 'orcamentos'
  | 'ordens';

interface AbaConfig {
  id: AbaId;
  label: string;
  grupo: 'Pessoal' | 'Sistema';
  icon: LucideIcon;
  visivel: boolean;
}

export function ConfiguracoesLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { perfil, pode } = usePermissions();
  const { carregando } = useConfiguracoes();

  const podeEmpresaEAparencia = perfil
    ? pode.gerenciarConfiguracoesEmpresaEAparencia(perfil)
    : false;
  const podeOperacionais = perfil
    ? pode.gerenciarConfiguracoesOperacionais(perfil)
    : false;

  const abasDisponiveis = useMemo<AbaConfig[]>(() => {
    const todas: AbaConfig[] = [
      {
        id: 'conta',
        label: 'Conta e Segurança',
        grupo: 'Pessoal',
        icon: UserCircle,
        visivel: true,
      },
      {
        id: 'notificacoes',
        label: 'Notificações',
        grupo: 'Pessoal',
        icon: Bell,
        visivel: true,
      },
      {
        id: 'empresa',
        label: 'Dados da Empresa',
        grupo: 'Sistema',
        icon: Building2,
        visivel: podeEmpresaEAparencia,
      },
      {
        id: 'aparencia',
        label: 'Aparência',
        grupo: 'Sistema',
        icon: Palette,
        visivel: podeEmpresaEAparencia,
      },
      {
        id: 'orcamentos',
        label: 'Orçamentos',
        grupo: 'Sistema',
        icon: FileText,
        visivel: podeOperacionais,
      },
      {
        id: 'ordens',
        label: 'Ordens de Serviço',
        grupo: 'Sistema',
        icon: ClipboardList,
        visivel: podeOperacionais,
      },
    ];

    return todas.filter((aba) => aba.visivel);
  }, [podeEmpresaEAparencia, podeOperacionais]);

  const abaParam = searchParams.get('aba') as AbaId | null;
  const abaAtiva: AbaId = useMemo(() => {
    if (abaParam && abasDisponiveis.some((a) => a.id === abaParam)) {
      return abaParam;
    }
    return 'conta';
  }, [abaParam, abasDisponiveis]);

  const selecionarAba = (id: AbaId) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('aba', id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const abasPessoais = abasDisponiveis.filter((a) => a.grupo === 'Pessoal');
  const abasSistema = abasDisponiveis.filter((a) => a.grupo === 'Sistema');

  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div>
        <div className="flex items-center gap-2">
          <Settings className="size-6 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Configurações</h1>
        </div>
        <p className="text-sm text-muted-foreground mt-0.5">
          Gerencie suas preferências pessoais e os parâmetros do sistema
        </p>
      </div>

      {/* Navegação mobile (abas horizontais) */}
      <nav
        aria-label="Seções de configuração"
        className="flex lg:hidden gap-2 overflow-x-auto pb-1"
      >
        {abasDisponiveis.map((aba) => {
          const Icon = aba.icon;
          const ativa = aba.id === abaAtiva;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => selecionarAba(aba.id)}
              className={cn(
                'flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium transition-colors shrink-0 cursor-pointer',
                ativa
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-muted-foreground border-border hover:bg-muted/60',
              )}
            >
              <Icon className="size-4" />
              <span>{aba.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Navegação lateral desktop */}
        <aside
          aria-label="Menu de configurações"
          className="hidden lg:flex w-60 shrink-0 flex-col gap-5"
        >
          <div className="flex flex-col gap-1">
            <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Pessoal
            </p>
            {abasPessoais.map((aba) => {
              const Icon = aba.icon;
              const ativa = aba.id === abaAtiva;
              return (
                <button
                  key={aba.id}
                  type="button"
                  onClick={() => selecionarAba(aba.id)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-left cursor-pointer',
                    ativa
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{aba.label}</span>
                </button>
              );
            })}
          </div>

          {abasSistema.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Sistema
              </p>
              {abasSistema.map((aba) => {
                const Icon = aba.icon;
                const ativa = aba.id === abaAtiva;
                return (
                  <button
                    key={aba.id}
                    type="button"
                    onClick={() => selecionarAba(aba.id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-left cursor-pointer',
                      ativa
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{aba.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Painel da seção ativa */}
        <div className="w-full flex-1 max-w-3xl">
          {carregando ? (
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-6">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-72" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <>
              {abaAtiva === 'conta' && <SecaoContaSeguranca />}
              {abaAtiva === 'notificacoes' && <SecaoNotificacoes />}
              {abaAtiva === 'empresa' && podeEmpresaEAparencia && (
                <SecaoEmpresa />
              )}
              {abaAtiva === 'aparencia' && podeEmpresaEAparencia && (
                <SecaoAparencia />
              )}
              {abaAtiva === 'orcamentos' && podeOperacionais && (
                <SecaoOrcamentos />
              )}
              {abaAtiva === 'ordens' && podeOperacionais && <SecaoOrdens />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
