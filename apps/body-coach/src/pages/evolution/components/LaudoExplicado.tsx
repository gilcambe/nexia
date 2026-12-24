import Card from '@/components/base/Card';
import { explicarLaudo } from '@/lib/explicarLaudo';
import type { ItemSerie } from '@/lib/avaliacao/serie';

// O laudo em 3 frases: o que melhorou, o que piorou e no que focar (só os números da pessoa).
export default function LaudoExplicado({ serie }: { serie: ItemSerie[] }) {
  const e = explicarLaudo(serie);
  if (!e) return null;
  const linha = (icone: string, cor: string, titulo: string, texto: string) => (
    <p className="flex gap-2 text-sm text-foreground-800"><i className={`${icone} ${cor} text-lg leading-5`}></i><span><strong>{titulo}</strong> {texto}</span></p>
  );
  return (
    <Card padding="p-4">
      <div className="space-y-2" data-testid="laudo-explicado">
        <h2 className="font-heading text-base font-semibold text-foreground-950">O que mudou desde {e.desde}</h2>
        {linha('ri-arrow-up-circle-line', 'text-emerald-600', 'Melhorou:', e.melhorou)}
        {linha('ri-arrow-down-circle-line', 'text-red-600', 'Piorou:', e.piorou)}
        {linha('ri-focus-3-line', 'text-primary-600', 'Foque em:', e.foco)}
      </div>
    </Card>
  );
}
