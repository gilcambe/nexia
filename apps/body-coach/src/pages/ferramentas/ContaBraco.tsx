import { useEffect, useRef, useState } from 'react';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { ContadorMovimento } from '@/lib/ferramentas/sensores';
import { anotarTreino } from '@/lib/ferramentas/anotar';
import { falar } from '@/lib/ferramentas/vozCoach';
import { useWakeLock } from '@/lib/useWakeLock';

const EX = ['Rosca bíceps', 'Desenvolvimento', 'Elevação lateral', 'Remada', 'Supino', 'Puxada', 'Tríceps corda', 'Agachamento', 'Polichinelo'];
type Evt = typeof DeviceMotionEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };
// Celular no braço (25/12/2026): conta as repetições pelo sensor de movimento, sem câmera e sem internet.
export default function ContaBraco() {
  const { user } = useAuth(); const [ex, setEx] = useState(EX[0]); const [kg, setKg] = useState(''); const [reps, setReps] = useState(0); const [fase, setFase] = useState<'pronto' | 'indo' | 'fim'>('pronto'); const [erro, setErro] = useState(''); const [ok, setOk] = useState(''); const c = useRef(new ContadorMovimento()); const chegou = useRef(false); const ini = useRef(0);
  useWakeLock(fase === 'indo');
  useEffect(() => {
    if (fase !== 'indo') return undefined; c.current = new ContadorMovimento(); chegou.current = false; ini.current = Date.now();
    const f = (e: DeviceMotionEvent) => { const g = e.accelerationIncludingGravity; if (g?.x == null || g.y == null || g.z == null) return; chegou.current = true; if (c.current.leitura(g.x, g.y, g.z, performance.now())) { setReps(c.current.reps); navigator.vibrate?.(40); falar(String(c.current.reps), true); } };
    window.addEventListener('devicemotion', f); const id = setTimeout(() => { if (!chegou.current) { setErro('Este aparelho não tem sensor de movimento ou o navegador bloqueou. Tente no celular, pelo app instalado.'); setFase('pronto'); } }, 2500);
    return () => { window.removeEventListener('devicemotion', f); clearTimeout(id); };
  }, [fase]);
  const comecar = async () => { setErro(''); setOk(''); setReps(0); const E = window.DeviceMotionEvent as Evt | undefined; if (!E) { setErro('Este aparelho não tem sensor de movimento.'); return; } if (E.requestPermission && (await E.requestPermission().catch(() => 'denied')) !== 'granted') { setErro('Permita o uso do sensor de movimento para contar.'); return; } setFase('indo'); falar('Pode começar', true); };
  const salvar = async () => { if (!user) return; const p = Number(kg.replace(',', '.')) || 0; await anotarTreino(user.id, { titulo: `${ex} (celular no braço)`, minutos: (Date.now() - ini.current) / 60000, series: 1, kg: p * reps, melhores: p ? { [ex]: { weight: p, reps } } : {}, origem: 'braco' }).catch(() => undefined); setOk(`Série salva: ${reps} repetições de ${ex}.`); setFase('pronto'); };
  return (
    <div className="space-y-3" data-testid="conta-braco">
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}{ok && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{ok}</p>}
      <Card padding="p-5"><p className="text-center text-sm text-foreground-600">{fase === 'indo' ? 'Contando…' : 'Repetições'}</p><p className="text-center font-heading text-8xl font-extrabold tabular-nums text-foreground-950" aria-live="polite">{reps}</p>
        {fase === 'pronto' && <><label className="mt-3 block text-xs text-foreground-600">Exercício<select value={ex} onChange={(e) => setEx(e.target.value)} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950">{EX.map((x) => <option key={x}>{x}</option>)}</select></label><button type="button" onClick={() => void comecar()} className="mt-3 w-full rounded-xl bg-primary-500 py-3 text-sm font-bold text-white">Começar a contar</button></>}
        {fase === 'indo' && <button type="button" onClick={() => setFase('fim')} className="mt-3 w-full rounded-xl bg-foreground-900 py-3 text-sm font-bold text-background-50">Terminei a série</button>}
        {fase === 'fim' && <div className="mt-3 space-y-2"><div className="flex items-center justify-center gap-4"><button type="button" aria-label="Tirar uma" onClick={() => setReps((r) => Math.max(0, r - 1))} className="h-11 w-11 rounded-full bg-background-200 text-xl text-foreground-900">−</button><span className="text-sm text-foreground-700">Corrigir</span><button type="button" aria-label="Somar uma" onClick={() => setReps((r) => r + 1)} className="h-11 w-11 rounded-full bg-background-200 text-xl text-foreground-900">+</button></div><input value={kg} onChange={(e) => setKg(e.target.value)} inputMode="decimal" placeholder="Carga em kg (opcional)" aria-label="Carga em kg" className="w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950" /><button type="button" disabled={!reps} onClick={() => void salvar()} className="w-full rounded-xl bg-primary-500 py-3 text-sm font-bold text-white disabled:opacity-50">Salvar série</button><button type="button" onClick={() => setFase('pronto')} className="w-full py-2 text-sm font-semibold text-foreground-700">Descartar</button></div>}
      </Card>
      <p className="px-1 text-sm text-foreground-700">Prenda o celular no braço ou segure firme junto com o peso. Faça as repetições completas: movimento curto não conta. No agachamento, deixe no bolso da frente.</p>
    </div>
  );
}
