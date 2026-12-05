import { Suspense } from 'react';
import { ConfiguracoesLayout } from '@/src/components/Configuracoes/ConfiguracoesLayout';
import { Skeleton } from '@/src/components/Ui/skeleton';

function ConfiguracoesFallback() {
  return (
    <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="hidden lg:flex w-60 flex-col gap-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
        <Skeleton className="h-80 flex-1 max-w-3xl rounded-xl" />
      </div>
    </div>
  );
}

export default function PaginaConfiguracoes() {
  return (
    <Suspense fallback={<ConfiguracoesFallback />}>
      <ConfiguracoesLayout />
    </Suspense>
  );
}
