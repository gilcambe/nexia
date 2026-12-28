import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import qrcode from 'qrcode-generator';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { useHistorico } from '@/lib/ferramentas/useHistorico';
import { historicoPorExercicio } from '@/lib/ferramentas/historicoCarga';
import { anotarTreino } from '@/lib/ferramentas/anotar';
import { APP_URL } from '@/lib/ferramentas/cartao';

const PRONTOS = ['Supino reto', 'Supino inclinado', 'Puxada frente', 'Remada baixa', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Agachamento', 'Desenvolvimento', 'Rosca bíceps', 'Tríceps corda', 'Panturrilha'];
const link = (n: string) => `${APP_URL}/body-coach/ferramentas/etiquetas?ex=${encodeURIComponent(n)}`;
const qr = (t: string) => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createDataURL(8, 8); };
type Nfc = { write: (m: { records: { recordType: string; data: string }[] }) => Promise<void> };
// Encostou, abriu (25/12/2026): etiqueta QR ou NFC no aparelho abre o exercício com a última carga da pessoa.
export default function Etiquetas() {
  const { user } = useAuth(); const [sp, setSp] = useSearchParams(); const ex = (sp.get('ex') || '').slice(0, 60).trim(); const h = useHistorico(user?.id, false); const [escolhidos, setEscolhidos] = useState<string[]>(PRONTOS.slice(0, 6)); const [novo, setNovo] = useState(''); const [msg, setMsg] = useState(''); const [kg, setKg] = useState(''); const [reps, setReps] = useState('10');
  const resumo = useMemo(() => historicoPorExercicio(h.treinos), [h.treinos]); const temNfc = 'NDEFReader' in window; const todos = [...new Set([...PRONTOS, ...escolhidos, ...resumo.map((r) => r.nome).slice(0, 12)])];
  if (ex) {
    const igual = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); const r = resumo.find((x) => igual(x.nome) === igual(ex)); const p = r?.pontos[r.pontos.length - 1]; const melhor = r ? [...r.pontos].sort((a, b) => b.carga - a.carga || b.reps - a.reps)[0] : null;
    const salvar = async () => { if (!user) return; const c = Number(kg.replace(',', '.')) || 0; const n = Math.round(Number(reps)) || 0; if (!n) return; await anotarTreino(user.id, { titulo: `${r?.nome ?? ex} (etiqueta)`, minutos: 1, series: 1, kg: c * n, melhores: c ? { [r?.nome ?? ex]: { weight: c, reps: n } } : {}, origem: 'etiqueta' }).catch(() => undefined); setMsg('Série salva.'); };
    return (
      <div className="space-y-3" data-testid="etiqueta-aberta"><Card padding="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-primary-600">Você está no aparelho</p><h2 className="font-heading text-2xl font-extrabold text-foreground-950">{r?.nome ?? ex}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-center"><div className="rounded-xl bg-background-100 p-3"><p className="text-xs text-foreground-600">Última vez</p><b className="text-lg text-foreground-950">{p ? `${p.carga} kg × ${p.reps}` : h.carregando ? '…' : 'Primeira vez'}</b></div><div className="rounded-xl bg-background-100 p-3"><p className="text-xs text-foreground-600">Melhor carga</p><b className="text-lg text-foreground-950">{melhor ? `${melhor.carga} kg × ${melhor.reps}` : '--'}</b></div></div>
        <div className="mt-3 grid grid-cols-2 gap-3"><label className="text-xs text-foreground-600">Carga (kg)<input value={kg} onChange={(e) => setKg(e.target.value)} inputMode="decimal" placeholder={p ? String(p.carga) : '0'} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-base text-foreground-950" /></label><label className="text-xs text-foreground-600">Repetições<input value={reps} onChange={(e) => setReps(e.target.value)} inputMode="numeric" className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-base text-foreground-950" /></label></div>
        {msg && <p role="status" className="mt-2 text-sm text-accent-800">{msg}</p>}<button type="button" onClick={() => void salvar()} className="mt-3 w-full rounded-xl bg-primary-500 py-3 text-sm font-bold text-white">Salvar série</button></Card>
        <Link to="/workout" className="block rounded-xl border border-background-300 py-3 text-center text-sm font-semibold text-foreground-800">Abrir o treino de hoje</Link><button type="button" onClick={() => setSp({})} className="w-full py-2 text-sm font-semibold text-primary-700">Criar etiquetas</button></div>
    );
  }
  const imprimir = () => { const w = window.open('', '_blank'); if (!w) { setMsg('Permita abrir a janela para imprimir.'); return; } const seguro = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); w.document.write(`<!doctype html><meta charset="utf-8"><title>Etiquetas Body Coach</title><style>body{font-family:system-ui;margin:10mm}div.g{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}div.e{border:1px dashed #999;border-radius:4mm;padding:4mm;text-align:center;break-inside:avoid}img{width:38mm}b{display:block;font-size:13pt}small{color:#666}</style><div class="g">${escolhidos.map((n) => `<div class="e"><img src="${qr(link(n))}" alt=""><b>${seguro(n)}</b><small>Body Coach · aponte a câmera</small></div>`).join('')}</div>`); w.document.close(); setTimeout(() => w.print(), 400); };
  const gravar = async (n: string) => { try { setMsg(`Encoste a etiqueta atrás do celular: ${n}`); const R = (window as unknown as { NDEFReader: new () => Nfc }).NDEFReader; await new R().write({ records: [{ recordType: 'url', data: link(n) }] }); setMsg(`Etiqueta gravada: ${n}.`); } catch { setMsg('Não consegui gravar. Ligue o NFC do celular e tente de novo.'); } };
  return (
    <div className="space-y-3" data-testid="etiquetas"><p className="px-1 text-sm text-foreground-700">Cole a etiqueta no aparelho da sua academia. Quem apontar a câmera abre o exercício já com a própria última carga.</p>
      {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
      <Card padding="p-4"><div className="flex flex-wrap gap-2">{todos.map((n) => { const on = escolhidos.includes(n); return <button key={n} type="button" aria-pressed={on} onClick={() => setEscolhidos((l) => (on ? l.filter((x) => x !== n) : [...l, n]))} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${on ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-700'}`}>{n}</button>; })}</div>
        <form onSubmit={(e) => { e.preventDefault(); const n = novo.trim().slice(0, 60); if (n) setEscolhidos((l) => [...new Set([...l, n])]); setNovo(''); }} className="mt-3 flex gap-2"><input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Outro aparelho" aria-label="Outro aparelho" className="min-w-0 flex-1 rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950" /><button type="submit" className="rounded-xl bg-background-200 px-4 text-sm font-semibold text-foreground-900">Somar</button></form>
        <button type="button" disabled={!escolhidos.length} onClick={imprimir} className="mt-3 w-full rounded-xl bg-primary-500 py-3 text-sm font-bold text-white disabled:opacity-50">Imprimir {escolhidos.length} etiquetas</button></Card>
      <ul className="grid grid-cols-2 gap-3">{escolhidos.map((n) => <li key={n} className="rounded-2xl border border-background-200 bg-white p-3 text-center"><img src={qr(link(n))} alt={`QR de ${n}`} className="mx-auto w-full max-w-[150px]" /><b className="text-sm text-[#111]">{n}</b>{temNfc && <button type="button" onClick={() => void gravar(n)} className="mt-1 w-full py-1.5 text-xs font-semibold text-[#c2410c]">Gravar em etiqueta NFC</button>}</li>)}</ul></div>
  );
}
