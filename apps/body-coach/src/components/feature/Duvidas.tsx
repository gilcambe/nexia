import { useState } from 'react';
import { useAuth } from './AuthContext';
import { chatApi } from '@/lib/chat';
import { setUserDoc } from '@/lib/userData';

export interface Duvida { id: string; texto: string }
// Anota a dúvida na hora em que aparece e manda todas de uma vez para o coach (ou leva no resumo da consulta).
export default function Duvidas({ com, nome }: { com?: string; nome?: string }) {
  const { user, profile, refreshProfile } = useAuth();
  const [texto, setTexto] = useState('');
  const [msg, setMsg] = useState('');
  const lista = profile?.duvidas ?? [];
  if (!user) return null;
  const gravar = async (l: Duvida[]) => { await setUserDoc(user.id, 'profile', 'main', { duvidas: l }, true); refreshProfile(); };
  const fazer = async (f: () => Promise<void>, ok = '') => { setMsg(''); try { await f(); setMsg(ok); } catch (e) { setMsg((e as Error).message || 'Não deu certo. Tente de novo.'); } };
  return (
    <div className="rounded-2xl border border-background-200 bg-background-50 p-3" data-testid="duvidas">
      <h2 className="font-heading text-base font-semibold text-foreground-950">Minhas dúvidas</h2>
      <form onSubmit={(e) => { e.preventDefault(); const t = texto.trim(); if (t) void fazer(async () => { await gravar([...lista, { id: Date.now().toString(36), texto: t }].slice(-20)); setTexto(''); }); }} className="mt-2 flex gap-2">
        <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={200} placeholder="Ex.: posso trocar o arroz por pão?" aria-label="Nova dúvida" className="min-w-0 flex-1 rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm" />
        <button type="submit" disabled={!texto.trim()} className="rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white disabled:opacity-50">Anotar</button>
      </form>
      <ul className="mt-1">{lista.map((d) => <li key={d.id} className="flex items-start gap-2 py-1.5 text-sm text-foreground-900"><span className="flex-1">{d.texto}</span><button type="button" onClick={() => void fazer(() => gravar(lista.filter((x) => x.id !== d.id)))} className="text-xs font-semibold text-rose-600">Apagar</button></li>)}</ul>
      {com && lista.length > 0 && <button type="button" onClick={() => void fazer(async () => { await chatApi({ acao: 'enviar', com, texto: `Minhas dúvidas:\n${lista.map((d) => `- ${d.texto}`).join('\n')}`.slice(0, 1500) }); await gravar([]); }, 'Enviadas!')} className="mt-1 w-full rounded-xl border border-primary-300 py-2.5 text-sm font-semibold text-primary-700">Mandar todas para {nome || 'o coach'}</button>}
      {msg && <p role="status" className="mt-1 text-sm text-foreground-700">{msg}</p>}
    </div>
  );
}
