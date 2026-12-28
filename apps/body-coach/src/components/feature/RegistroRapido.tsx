import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useNutrition } from './NutritionContext';
import { usePapel } from '@/lib/usePapel';
import AddMealModal from '@/pages/nutrition/components/AddMealModal';
import type { ProgressEntry } from '@/hooks/useProgressData';
import { salvarAvaliacao } from '@/lib/avaliacao/dados';
import { listUserDocs, localDateKey } from '@/lib/userData';

// Botão "+" (24/12/2026): anotar comida, água, peso, foto ou cardio de qualquer tela. Fica no topo para não tampar nada.
export default function RegistroRapido() {
  const { user } = useAuth();
  const { addMeal, addWater, water, waterGoal } = useNutrition();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const papel = usePapel(false);
  const [aberto, setAberto] = useState<'' | 'menu' | 'comida' | 'peso'>('');
  const [ok, setOk] = useState('');
  useEffect(() => { setAberto(''); setOk(''); }, [pathname]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(''); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  const beber = (l: number) => { void addWater(l); setOk(`+${l * 1000} ml de água`); };
  const [peso, setPeso] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  // Só depois de TODOS os useState/useEffect: antes ficava no meio deles e quebrava a tela ao abrir o Treino ou entrar como coach/dono (25/12/2026).
  if (papel === 'coach' || pathname === '/workout') return null;
  const kg = Number(peso.replace(',', '.'));
  // Só o peso, sem foto nem outras medidas; se já houver avaliação hoje, o número entra nela.
  const guardarPeso = async () => {
    if (!user?.id || !(kg > 25 && kg < 350)) return;
    setSalvando(true); setErro('');
    try {
      const existentes = await listUserDocs<ProgressEntry>(user.id, 'progress_entries', 'taken_at', 'asc');
      await salvarAvaliacao(user.id, { data: localDateKey(), valores: { peso: kg }, fonte: 'Manual' }, { existentes });
      setOk(`Peso de hoje: ${peso.replace('.', ',')} kg`); setPeso(''); setAberto('menu');
    } catch { setErro('Não consegui guardar agora. Confira a internet.'); } finally { setSalvando(false); }
  };
  const ir = (to: string) => { setAberto(''); navigate(to); };
  const item = 'flex flex-col items-center gap-1 rounded-2xl border border-background-200 bg-background-50 px-2 py-3 text-sm font-semibold text-foreground-900 active:scale-95';
  return (
    <>
      <button type="button" onClick={() => { setOk(''); setAberto('menu'); }} aria-label="Anotar comida, água, peso, foto ou cardio" data-testid="registro-rapido" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xl text-white active:scale-95"><i className="ri-add-line"></i></button>
      {aberto === 'comida' && createPortal(<AddMealModal onClose={() => setAberto('')} onAdd={addMeal} />, document.body)}
      {(aberto === 'menu' || aberto === 'peso') && createPortal(
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Anotar">
          <div className="absolute inset-0 bg-black/50" onClick={() => setAberto('')} />
          <div className="absolute inset-x-0 bottom-0 mx-auto max-h-[85vh] max-w-md overflow-y-auto rounded-t-2xl bg-background-50 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" data-testid="folha-registro">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-foreground-950">{aberto === 'peso' ? 'Meu peso hoje' : 'O que você quer anotar?'}</h2><button type="button" onClick={() => setAberto('')} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center text-xl text-foreground-600"><i className="ri-close-line"></i></button></div>
            {aberto === 'peso' ? <form onSubmit={(e) => { e.preventDefault(); void guardarPeso(); }} className="space-y-3">
              <label className="flex items-center gap-2 rounded-2xl border border-background-300 px-4"><input autoFocus inputMode="decimal" value={peso} onChange={(e) => setPeso(e.target.value.replace(/[^0-9.,]/g, '').slice(0, 6))} placeholder="72,5" aria-label="Peso em quilos" className="min-w-0 flex-1 bg-transparent py-4 text-2xl font-bold text-foreground-950 outline-none" /><span className="text-lg text-foreground-600">kg</span></label>
              {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
              <button type="submit" disabled={salvando || !(kg > 25 && kg < 350)} className="w-full rounded-2xl bg-primary-500 py-3.5 text-base font-bold text-white disabled:opacity-50">{salvando ? 'Guardando…' : 'Guardar'}</button>
            </form> : (
              <>
                <div className="flex items-center gap-2 rounded-2xl border border-background-200 p-3">
                  <i className="ri-drop-line text-2xl text-sky-500"></i>
                  <span className="min-w-0 flex-1 text-sm font-semibold text-foreground-900">Água<span className="block text-xs font-normal text-foreground-600">{water.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} de {waterGoal.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L</span></span>
                  {[0.25, 0.5].map((l) => <button key={l} type="button" onClick={() => beber(l)} className="rounded-xl bg-sky-600 px-3 py-2.5 text-sm font-bold text-white active:scale-95">+{l * 1000} ml</button>)}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  <button type="button" onClick={() => setAberto('comida')} className={item}><i className="ri-restaurant-line text-2xl text-primary-600"></i>Comida</button>
                  <button type="button" onClick={() => setAberto('peso')} className={item}><i className="ri-scales-3-line text-2xl text-primary-600"></i>Peso</button>
                  <button type="button" onClick={() => ir('/evolution?aba=fotos')} className={item}><i className="ri-camera-line text-2xl text-primary-600"></i>Foto</button>
                  <button type="button" onClick={() => ir('/ferramentas/cardio')} className={item}><i className="ri-run-line text-2xl text-primary-600"></i>Cardio</button>
                </div>
                {ok && <p role="status" className="mt-3 text-center text-sm font-semibold text-emerald-700"><i className="ri-check-line mr-1"></i>{ok}</p>}
              </>
            )}
          </div>
        </div>, document.body)}
    </>
  );
}
