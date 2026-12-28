import { useEffect, useState } from 'react';
import { useAuth } from '@/components/feature/AuthContext';
import { faltamDias } from '@/lib/pausa';
import { setUserDoc } from '@/lib/userData';
import type { SuplementoDaDieta } from '@/lib/suplementosDaDieta';

// Suplementos da dieta, para marcar. O que foi tomado fica guardado no celular e recomeça a cada dia da dieta.
export default function SuplementosDoDia({ uid, dia, lista }: { uid: string; dia: string; lista: SuplementoDaDieta[] }) {
  const { profile, refreshProfile } = useAuth();
  const [estoque, setEstoque] = useState<string | null>(null);
  const [dura, setDura] = useState('');
  const [anotando, setAnotando] = useState(false);
  const acaba = profile?.estoque_sup ?? {};
  const guardarEstoque = async (nome: string, dias: number) => {
    const fim = dias > 0 ? new Date(Date.parse(`${dia}T12:00:00Z`) + dias * 86400000).toISOString().slice(0, 10) : '';
    await setUserDoc(uid, 'profile', 'main', { estoque_sup: { ...acaba, [nome]: fim } }, true).then(refreshProfile).catch(() => undefined);
    setEstoque(null); setDura('');
  };
  const textoEstoque = (nome: string) => { if (!acaba[nome]) return ''; const d = faltamDias(acaba[nome], dia); return d < 0 ? 'Já deve ter acabado' : d === 0 ? 'Acaba hoje' : `Acaba em ${d} dia${d > 1 ? 's' : ''}`; };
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
              {lista.findIndex((x) => x.nome === s.nome) === lista.indexOf(s) && (estoque === s.nome ? (
                <form onSubmit={(e) => { e.preventDefault(); void guardarEstoque(s.nome, Math.min(400, Number(dura) || 0)); }} className="mb-2 ml-9 flex items-center gap-2 text-xs text-foreground-700">Dura <input autoFocus inputMode="numeric" value={dura} onChange={(e) => setDura(e.target.value.replace(/\D/g, ''))} aria-label={`Dias que ${s.nome} ainda dura`} className="w-16 rounded-lg border border-background-200 bg-background-50 px-2 py-1.5 text-sm" /> dias <button type="submit" className="rounded-lg bg-primary-500 px-3 py-1.5 font-semibold text-white">Salvar</button></form>
              ) : (anotando || acaba[s.nome]) && <button type="button" onClick={() => setEstoque(s.nome)} className={`mb-1 ml-9 text-xs font-semibold ${acaba[s.nome] && faltamDias(acaba[s.nome], dia) <= 5 ? 'text-red-600' : 'text-primary-700'}`}>{textoEstoque(s.nome) || 'Quantos dias ainda dura?'}</button>)}
            </li>
          );
        })}
      </ul>
      <button type="button" aria-pressed={anotando} onClick={() => { setAnotando(!anotando); setEstoque(null); }} className="mt-1 text-xs font-semibold text-primary-700">{anotando ? 'Pronto' : 'Anotar quanto ainda tenho'}</button>
    </div>
  );
}
