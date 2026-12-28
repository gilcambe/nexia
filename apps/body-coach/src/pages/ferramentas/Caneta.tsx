import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import { useNutrition } from '@/components/feature/NutritionContext';

// Quem usa caneta emagrecedora com receita: proteger o músculo. O app não fala de dose nem de remédio.
export default function Caneta() {
  const { totals, targets, water, waterGoal } = useNutrition();
  const barra = (nome: string, v: number, meta: number, u: string) => (
    <div className="mt-2"><p className="flex justify-between text-sm text-foreground-900"><b>{nome}</b><span>{v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de {meta.toLocaleString('pt-BR')} {u}</span></p><div className="mt-1 h-2 rounded-full bg-background-200"><div className="h-2 rounded-full bg-primary-500" style={{ width: `${Math.min(100, (v / Math.max(0.1, meta)) * 100)}%` }}></div></div></div>
  );
  return (
    <div className="space-y-3" data-testid="caneta">
      <Card padding="p-3"><h2 className="font-heading text-base font-semibold text-foreground-950">Hoje, para não perder músculo</h2>
        {barra('Proteína', Math.round(totals.protein), targets.protein, 'g')}{barra('Água', water, waterGoal, 'L')}
        <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm font-semibold"><Link to="/nutrition" className="rounded-xl bg-primary-500 py-2.5 text-white">Registrar comida</Link><Link to="/workout" className="rounded-xl border border-background-200 py-2.5 text-foreground-800">Treinar força</Link></div></Card>
      <Card padding="p-3"><h2 className="font-heading text-base font-semibold text-foreground-950">O que ajuda</h2>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-foreground-800"><li>Treino de força 2 a 3 vezes por semana.</li><li>Comece o prato pela proteína: ovo, frango, peixe, iogurte.</li><li>Porções pequenas, mais vezes ao dia.</li><li>Goles de água o dia todo, mesmo sem sede.</li><li>Acompanhe a massa muscular na balança, não só o peso.</li></ul></Card>
      <Card padding="p-3"><h2 className="font-heading text-base font-semibold text-foreground-950">Procure o médico</h2><p className="mt-1 text-sm text-foreground-800">Dor forte na barriga que não passa, vômito que não deixa beber água, tontura ou desmaio: procure atendimento. Dose, troca e parada do remédio são só com o médico que receitou.</p></Card>
    </div>
  );
}
