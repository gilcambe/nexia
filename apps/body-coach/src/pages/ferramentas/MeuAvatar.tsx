import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import AvatarAnimado from '@/components/feature/AvatarAnimado';
import { useAuth } from '@/components/feature/AuthContext';
import { CARDIOS, MOVIMENTOS, type Movimento } from '@/lib/avatar/movimentos';
import { usePersonagem } from '@/lib/avatar/usePersonagem';
import { useWakeLock } from '@/lib/useWakeLock';
import { anotarTreino } from '@/lib/ferramentas/anotar';
import { estadoFC, ouvirFC } from '@/lib/ferramentas/frequencia';
import { falar } from '@/lib/ferramentas/vozCoach';

const RITMOS = [{ v: 0.8, n: 'Leve', k: 0.8 }, { v: 1, n: 'Moderado', k: 1 }, { v: 1.25, n: 'Forte', k: 1.25 }];
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Cardio com o avatar (25/12/2026): ele faz o mesmo que você, no seu ritmo, até a meta. No fim, o cardio fica salvo.
export default function MeuAvatar() {
  const { user, profile } = useAuth(); const { personagem: heroi } = usePersonagem(); const sexo = heroi.sexo; const [mov, setMov] = useState<Movimento>('corrida'); const [ritmo, setRitmo] = useState(1); const [meta, setMeta] = useState(20);
  const [fase, setFase] = useState<'escolher' | 'indo' | 'pausa' | 'fim'>('escolher'); const [seg, setSeg] = useState(0); const [bpm, setBpm] = useState(estadoFC().bpm || 0); const [msg, setMsg] = useState(''); const base = useRef({ ini: 0, antes: 0 }); const avisos = useRef(new Set<number>());
  useWakeLock(fase === 'indo'); useEffect(() => ouvirFC((e) => setBpm(e.bpm || 0)), []);
  useEffect(() => { if (fase !== 'indo') return undefined; base.current.ini = Date.now(); const id = setInterval(() => setSeg(base.current.antes + (Date.now() - base.current.ini) / 1000), 250); return () => { clearInterval(id); base.current.antes += (Date.now() - base.current.ini) / 1000; }; }, [fase]);
  const total = meta * 60; const parte = Math.min(1, seg / total);
  useEffect(() => { for (const p of [0.5, 0.9]) if (fase === 'indo' && parte >= p && !avisos.current.has(p)) { avisos.current.add(p); falar(p === 0.5 ? 'Metade! Continue assim.' : 'Últimos minutos, vamos até o fim!'); } if (fase === 'indo' && parte >= 1) { setFase('fim'); falar('Meta batida! Parabéns!'); } }, [parte, fase]);
  const peso = Number((profile as unknown as { onboarding?: { weight?: unknown } } | null)?.onboarding?.weight) || 70; const r = RITMOS[ritmo]; const kcal = Math.round((MOVIMENTOS.find((m) => m.id === mov)?.met ?? 6) * r.k * peso * (seg / 3600)); const nome = MOVIMENTOS.find((m) => m.id === mov)!.nome;
  const zerar = () => { setSeg(0); base.current = { ini: 0, antes: 0 }; avisos.current.clear(); };
  const salvar = async () => { if (!user) return; try { await anotarTreino(user.id, { titulo: `${nome} com o avatar`, minutos: seg / 60, cardio: [{ tipo: nome, minutos: Math.max(1, Math.round(seg / 60)), km: null }], origem: 'avatar' }); setMsg('Cardio salvo no seu histórico.'); } catch { setMsg('Ficou salvo no celular. Sobe para a nuvem quando a internet voltar.'); } setFase('escolher'); zerar(); };
  return (
    <div className="space-y-3" data-testid="meu-avatar">
      <div className="relative">
        <AvatarAnimado movimento={fase === 'fim' ? 'vitoria' : fase === 'pausa' ? 'parado' : mov} velocidade={r.v} className="h-[52vh] min-h-[320px]" />
        {fase === 'indo' && Math.floor(seg) % 40 < 7 && <p className="absolute inset-x-4 bottom-4 rounded-2xl bg-black/70 px-4 py-2 text-center text-base font-bold text-white" data-testid="fala"><span className="block text-xs font-semibold text-primary-300">{heroi.nome}</span>{heroi.frases[Math.floor(seg / 40) % heroi.frases.length]}</p>}
        {fase === 'escolher' && <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1.5 text-sm font-bold text-white">{heroi.nome}</span>}
        {fase !== 'escolher' && (
          <div className="pointer-events-none absolute inset-x-0 top-0 rounded-t-2xl bg-gradient-to-b from-black/75 to-transparent p-4 pb-10 text-white">
            <div className="flex items-end justify-between"><b className="font-heading text-4xl tabular-nums">{mmss(seg)}</b><span className="text-right text-sm">{kcal} kcal*{bpm ? <><br />❤️ {bpm} bpm</> : null}</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-primary-500 transition-[width]" style={{ width: `${parte * 100}%` }} /></div>
          </div>
        )}
      </div>
      {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
      {fase === 'escolher' ? (
        <Card padding="p-4">
          <p className="text-sm font-semibold text-foreground-950">Qual cardio você vai fazer?</p>
          <div className="mt-2 flex flex-wrap gap-2">{CARDIOS(sexo).map(({ id: m, nome: n }) => <button key={m} type="button" aria-pressed={mov === m} onClick={() => setMov(m)} className={`rounded-full px-3 py-2 text-sm font-semibold ${mov === m ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-800'}`}>{n}</button>)}</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-xs text-foreground-600">Tempo<select value={meta} onChange={(e) => setMeta(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950">{[5, 10, 15, 20, 30, 40, 45, 60].map((n) => <option key={n} value={n}>{n} minutos</option>)}</select></label>
            <label className="text-xs text-foreground-600">Ritmo<select value={ritmo} onChange={(e) => setRitmo(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950">{RITMOS.map((x, i) => <option key={x.n} value={i}>{x.n}</option>)}</select></label>
          </div>
          <button type="button" onClick={() => { setMsg(''); zerar(); setFase('indo'); falar(`${nome}. ${meta} minutos. Vamos juntos!`); }} className="mt-3 w-full rounded-xl bg-primary-500 py-3 text-sm font-bold text-white">Começar junto</button>
          <p className="mt-2 text-xs text-foreground-600">Quer trocar o personagem, a pele ou o cenário? Abra <Link to="/ferramentas/personagem" className="font-semibold text-primary-700">Meu personagem</Link>.</p>
        </Card>
      ) : fase === 'fim' ? (
        <Card padding="p-4"><p className="font-heading text-lg font-bold text-foreground-950">Meta batida! 🎉</p><p className="text-sm text-foreground-700">{nome}: {Math.round(seg / 60)} minutos, cerca de {kcal} kcal.</p><button type="button" onClick={() => void salvar()} className="mt-3 w-full rounded-xl bg-primary-500 py-3 text-sm font-bold text-white">Salvar cardio</button></Card>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setFase(fase === 'indo' ? 'pausa' : 'indo')} className="rounded-xl bg-primary-500 py-3 text-sm font-bold text-white">{fase === 'indo' ? 'Pausar' : 'Continuar'}</button>
          <button type="button" onClick={() => (seg >= 60 ? void salvar() : (setFase('escolher'), zerar()))} className="rounded-xl border border-background-300 py-3 text-sm font-semibold text-foreground-800">{seg >= 60 ? 'Terminar e salvar' : 'Cancelar'}</button>
          <div className="col-span-2 flex justify-center gap-2">{RITMOS.map((x, i) => <button key={x.n} type="button" aria-pressed={ritmo === i} onClick={() => setRitmo(i)} className={`rounded-full px-4 py-2 text-xs font-semibold ${ritmo === i ? 'bg-foreground-900 text-background-50' : 'bg-background-100 text-foreground-700'}`}>{x.n}</button>)}</div>
        </div>
      )}
      <p className="text-[11px] text-foreground-500">*Calorias aproximadas, pelo seu peso e o tipo de cardio.</p>
    </div>
  );
}
