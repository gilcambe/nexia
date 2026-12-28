import { useEffect, useRef, useState } from 'react';
import Card from '@/components/base/Card';
import { bpmDoDedo } from '@/lib/ferramentas/sensores';
import { useWakeLock } from '@/lib/useWakeLock';

const CHAVE = 'bc_batimentos'; interface Med { em: number; bpm: number }
const ler = (): Med[] => { try { const l = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
// Batimentos com o dedo na câmera (25/12/2026): a luz atravessa o dedo e a cor muda a cada batida. Nada sai do celular.
export default function BatimentoDedo() {
  const [fase, setFase] = useState<'pronto' | 'medindo'>('pronto'); const [prog, setProg] = useState(0); const [dedo, setDedo] = useState(false); const [res, setRes] = useState<number | null>(null); const [erro, setErro] = useState(''); const [lista, setLista] = useState(ler); const parar = useRef<() => void>(() => undefined);
  useWakeLock(fase === 'medindo'); useEffect(() => () => parar.current(), []);
  const medir = async () => {
    setErro(''); setRes(null); setProg(0); if (!navigator.mediaDevices?.getUserMedia) { setErro('Este aparelho não libera a câmera.'); return; }
    let s: MediaStream; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 320 }, frameRate: { ideal: 30 } }, audio: false }); } catch { setErro('Permita o uso da câmera para medir.'); return; }
    const tr = s.getVideoTracks()[0]; await tr.applyConstraints({ advanced: [{ torch: true } as MediaTrackConstraintSet] }).catch(() => undefined);
    const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = s; await v.play().catch(() => undefined); setFase('medindo');
    const k = document.createElement('canvas'); k.width = 32; k.height = 24; const x = k.getContext('2d', { willReadFrequently: true })!; let am: [number, number][] = []; let id = 0; let ult = -1; let vivo = true; const fim = () => { vivo = false; cancelAnimationFrame(id); s.getTracks().forEach((t) => t.stop()); setFase('pronto'); }; parar.current = fim; const limite = performance.now() + 45000;
    const laco = () => {
      if (!vivo) return; const t = performance.now();
      if (v.currentTime !== ult && v.readyState >= 2) { ult = v.currentTime; x.drawImage(v, 0, 0, 32, 24); const d = x.getImageData(0, 0, 32, 24).data; let r = 0; let g = 0; let b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; r /= n; g /= n; b /= n; const tem = r > 60 && r > g * 1.6 && r > b * 1.6; setDedo(tem); if (tem) am.push([t, r > 250 ? g : r]); else am = []; const dur = am.length ? (t - am[0][0]) / 1000 : 0; setProg(Math.min(1, dur / 15)); if (dur >= 15) { const m = bpmDoDedo(am.slice(20)); if (m) { const l = [{ em: Date.now(), bpm: m.bpm }, ...ler()].slice(0, 60); try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch { /* cheio */ } setLista(l); setRes(m.bpm); navigator.vibrate?.(80); fim(); return; } am = am.slice(-240); } }
      if (t > limite) { setErro('O sinal ficou fraco. Cubra a câmera e a luz com o dedo, sem apertar, e fique parado.'); fim(); return; } id = requestAnimationFrame(laco);
    }; laco();
  };
  return (
    <div className="space-y-3" data-testid="batimento">
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      <Card padding="p-5"><div className="text-center"><i className={`ri-heart-pulse-fill text-6xl text-red-500 ${fase === 'medindo' && dedo ? 'animate-pulse' : ''}`}></i><p className="font-heading text-6xl font-extrabold text-foreground-950" aria-live="polite">{res ?? '--'}<span className="ml-1 text-lg font-semibold text-foreground-600">bpm</span></p>
        {fase === 'medindo' ? <><div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-full bg-background-200"><div className="h-full bg-red-500 transition-[width]" style={{ width: `${prog * 100}%` }} /></div><p className="mt-2 text-sm text-foreground-700">{dedo ? 'Medindo… fique parado' : 'Cubra a câmera de trás e a luz com o dedo'}</p><button type="button" onClick={() => parar.current()} className="mt-2 py-2 text-sm font-semibold text-foreground-700">Cancelar</button></> : <button type="button" onClick={() => void medir()} className="mt-4 w-full rounded-xl bg-primary-500 py-3 text-sm font-bold text-white">{res ? 'Medir de novo' : 'Medir com o dedo'}</button>}</div></Card>
      {lista.length > 0 && <Card padding="p-4"><div className="flex items-center justify-between"><h2 className="font-heading text-base font-bold text-foreground-950">Últimas medidas</h2><button type="button" onClick={() => { localStorage.removeItem(CHAVE); setLista([]); }} className="text-xs font-semibold text-red-600">Apagar todas</button></div><ul className="mt-1 divide-y divide-background-200 text-sm">{lista.slice(0, 8).map((m) => <li key={m.em} className="flex justify-between py-2"><span className="text-foreground-700">{new Date(m.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><b className="text-foreground-950">{m.bpm} bpm</b></li>)}</ul></Card>}
      <p className="px-1 text-xs text-foreground-600">Valor aproximado, para acompanhar o treino. Não serve como exame. Se sentir dor no peito, tontura ou falta de ar, procure atendimento. A luz da câmera pode esquentar um pouco.</p>
    </div>
  );
}
