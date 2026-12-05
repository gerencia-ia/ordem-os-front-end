'use client';

import { useRouter } from 'next/navigation';
import { LogOut, Menu, Moon, Settings, Sun, User, UserCircle } from 'lucide-react';
import { useTheme } from 'next-themes';
import { NotificacoesPopover } from '@/src/components/Notificacoes/NotificacoesPopover';
import { Button } from '@/src/components/Ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/Ui/dropdown-menu';
import { useConfiguracoes } from '@/src/hooks/useConfiguracoes';
import { logoutUsuario, getUsuario } from '@/src/services/auth.service';
import { formatarCpf } from '@/src/utils/cpf';

interface BarraNavegacaoProps {
  onMenuToggle: () => void;
}

export function BarraNavegacao({ onMenuToggle }: BarraNavegacaoProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { meuPerfil } = useConfiguracoes();
  const usuario = meuPerfil ?? getUsuario();

  const handleLogout = async () => {
    await logoutUsuario();
  };

  const roleNome =
    typeof usuario?.role === 'object' && usuario?.role !== null
      ? usuario.role.nome
      : typeof usuario?.role === 'string'
        ? usuario.role
        : '-';

  return (
    <div className="flex items-center justify-between bg-card border-b border-border px-6 py-3 sticky top-0 z-40 shadow-sm">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuToggle}
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <h1 className="text-xl font-bold text-primary hidden sm:block">
          Ordem de Serviço
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <NotificacoesPopover />

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label="Alternar tema claro ou escuro"
          title="Alternar tema claro ou escuro"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <User className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-52">
            {/* Informações do usuário */}
            <div className="px-3 py-2">
              <p className="font-semibold text-sm truncate">
                {usuario?.nome ?? 'Usuário'}
              </p>

              <p className="text-xs text-muted-foreground">
                CPF: {formatarCpf(usuario?.cpf)}
              </p>

              <p className="text-xs text-muted-foreground">
                Perfil: {roleNome}
              </p>
            </div>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => router.push('/configuracoes?aba=conta')}
            >
              <UserCircle className="mr-2 h-4 w-4" />
              Meu Perfil
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => router.push('/configuracoes')}>
              <Settings className="mr-2 h-4 w-4" />
              Configurações
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
