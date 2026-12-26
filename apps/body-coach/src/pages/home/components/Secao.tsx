import type { ReactNode } from 'react';

// Bloco da tela Hoje com nome (26/12/2026, dono: "muitas informações amontoadas"). Some inteiro quando não há nada dentro.
export default function Secao({ titulo, lado, id, children }: { titulo: string; lado?: ReactNode; id: string; children: ReactNode }) {
  return (
    <section className="mt-3 flex flex-col gap-2 [&:not(:has(>*:nth-child(2)))]:hidden" data-testid={`secao-${id}`} aria-label={titulo}>
      <div className="flex items-baseline justify-between px-1">
        <h2 className="font-heading text-base font-bold text-foreground-950">{titulo}</h2>
        {lado && <span className="text-xs text-foreground-600">{lado}</span>}
      </div>
      {children}
    </section>
  );
}
