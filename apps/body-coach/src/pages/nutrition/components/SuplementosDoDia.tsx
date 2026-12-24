import { useEffect, useState } from 'react';
import type { SuplementoDaDieta } from '@/lib/suplementosDaDieta';

// Suplementos da dieta, para marcar. O que foi tomado fica guardado no celular e recomeça a cada dia da dieta.
export default function SuplementosDoDia({ uid, dia, lista }: { uid: string; dia: string; lista: SuplementoDaDieta[] }) {
  const guarda = `bc_supdieta_${uid}_${dia}`;
  const [feitos, setFeitos] = useState<string[]>([]);
  useEffect(() => { try { setFeitos(JSON.parse(localStorage.getItem(guarda) || '[]')); } catch { setFeitos([]); } }, [guarda]);
  if (!lista.length) return null;
  const marcar = (c: string) => {
    const l = feitos.includes(c) ? feitos.filter((x) => x !== c) : [...feitos, c];
    setFeitos(l);
    try { localStorage.setItem(guarda, JSON.stringify(l)); } catch { /* sem armazenamento */ }
  };
  const n = lista.filter((s) => feitos.includes(s.chave)).length;
  return (
    <div className="mt-3 rounded-xl border border-background-200 p-3" data-testid="suplementos-dieta">
      <p className="flex justify-between text-sm font-semibold text-foreground-900">Suplementos de hoje<span className="text-xs font-normal text-foreground-500">{n} de {lista.length}</span></p>
      <ul className="mt-1">
        {lista.map((s) => {
          const ok = feitos.includes(s.chave);
          return (
            <li key={s.chave}>
              <button type="button" aria-pressed={ok} onClick={() => marcar(s.chave)} className="flex w-full items-center gap-3 py-2 text-left">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${ok ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-background-300 text-transparent'}`}><i className="ri-check-line"></i></span>
                <span className="min-w-0 flex-1 text-sm text-foreground-900">{s.nome}<span className="block text-xs text-foreground-500">{[s.qtd, s.quando].filter(Boolean).join(' · ')}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
