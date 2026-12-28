// Fantasma da musculação (25/12/2026): você contra a sua melhor série da última vez, série por série.
export default function Fantasma({ antes, feitas }: { antes?: { weight: number; reps: number }; feitas: { weight: number; reps: number }[] }) {
  if (!antes || !(antes.weight > 0)) return null;
  const pontos = (x: { weight: number; reps: number }) => x.weight * (1 + x.reps / 30); const melhor = [...feitas].sort((a, b) => pontos(b) - pontos(a))[0]; const dif = melhor ? Math.round((pontos(melhor) / pontos(antes) - 1) * 100) : null; const k = (n: number) => n.toLocaleString('pt-BR');
  return <p className="mb-2 flex items-center gap-2 rounded-xl bg-background-100 px-3 py-2 text-sm text-foreground-800" data-testid="fantasma"><span aria-hidden="true">👻</span><span className="flex-1">Seu fantasma: <b>{k(antes.weight)} kg × {antes.reps}</b></span>{dif != null && <b className={dif >= 0 ? 'text-green-700' : 'text-foreground-600'}>{dif > 0 ? `você +${dif}%` : dif === 0 ? 'empate' : `ele +${-dif}%`}</b>}</p>;
}
