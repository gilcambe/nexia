import React from 'react';

export interface MarcaProps {
  className?: string;
  tamanho?: 'sm' | 'md' | 'lg';
  subtitulo?: string;
  produto?: string;
}

export function Marca({
  className = '',
  tamanho = 'md',
  subtitulo,
  produto = 'Contabilidade',
}: MarcaProps) {
  const tamanhoTexto =
    tamanho === 'sm' ? 'text-sm' : tamanho === 'lg' ? 'text-2xl' : 'text-base';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 font-bold text-white shadow-sm">
        K
      </div>
      <div className="min-w-0 leading-tight">
        <div className={`font-bold tracking-tight text-neutral-900 ${tamanhoTexto}`}>
          KERNEX{produto ? <span className="ml-1.5 font-normal text-emerald-600">{produto}</span> : null}
        </div>
        {subtitulo ? (
          <p className="truncate text-xs text-neutral-500">{subtitulo}</p>
        ) : null}
      </div>
    </div>
  );
}

export default Marca;
