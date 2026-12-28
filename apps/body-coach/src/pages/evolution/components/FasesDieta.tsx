import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { cicloVale } from '@/lib/cicloDieta';
import { hojeDaDieta } from '@/lib/diaDieta';
import { fasesDaDieta } from '@/lib/fasesDieta';
import type { ItemSerie } from '@/lib/avaliacao/serie';

const br = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const muda = (n: number | null, u: string) => (n == null ? null : `${n > 0 ? '+' : ''}${n.toLocaleString('pt-BR')} ${u}`);

// Rodízio de dietas: o que cada fase mudou no peso, na gordura e na cintura.
export default function FasesDieta({ serie }: { serie: ItemSerie[] }) {
  const { profile } = useAuth();
  const c = profile?.ciclo_dieta;
  if (!cicloVale(profile?.plano_nutri, c)) return null;
  const fases = fasesDaDieta(c, serie.map((s) => ({ data: s.data, ...s.av.valores })), hojeDaDieta(profile));
  if (!fases.length) return null;
  return (
    <Card padding="p-3">
      <h2 className="font-heading text-base font-semibold text-foreground-950">Cada fase da dieta</h2>
      <ul className="mt-1 divide-y divide-background-200" data-testid="fases-dieta">
        {fases.map((f) => {
          const t = [muda(f.peso, 'kg'), muda(f.gordura, '% de gordura'), muda(f.cintura, 'cm de cintura')].filter(Boolean);
          return <li key={f.de} className="py-2 text-sm text-foreground-900"><b>{f.nome}</b> <span className="text-xs text-foreground-500">{br(f.de)} a {br(f.ate)}</span><span className="block text-foreground-700">{t.length ? t.join(' · ') : 'Faltam medidas: anote o peso no começo e no fim da fase.'}</span></li>;
        })}
      </ul>
    </Card>
  );
}
