import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { CARDIOS, CORPOS, FORCA, type Movimento } from '@/lib/avatar/movimentos';
import { barras, CENAS, HEROIS, nivel, type Personagem } from '@/lib/avatar/personagens';
import { usePersonagem } from '@/lib/avatar/usePersonagem';
import { diasPorSemana } from '@/lib/ficha';
import type { SessaoCardio } from '@/lib/ferramentas/cardio';
import { useHistorico } from '@/lib/ferramentas/useHistorico';
import { falar } from '@/lib/ferramentas/vozCoach';
import { listUserDocs } from '@/lib/userData';

const BASE = `${import.meta.env.BASE_URL}avatar3d/`;
// Clipes reais, um por movimento (public/avatar-real/<base>-<id>.mp4). Masculino (nexia-m) tem cansado; feminino (kernex-f) ainda não.
const CLIPES_M = new Set<string>(['corrida', 'caminhada', 'polichinelo', 'burpee', 'boxe', 'bike', 'corda', 'remo', 'agachamento', 'flexao', 'rosca', 'desenvolvimento', 'supino', 'vitoria', 'cansado']);
const CLIPES_F = new Set<string>(['corrida', 'caminhada', 'polichinelo', 'burpee', 'boxe', 'bike', 'corda', 'remo', 'agachamento', 'flexao', 'rosca', 'desenvolvimento', 'supino', 'vitoria']);
/** Barras com os treinos de verdade da pessoa. */
export function useBarras() {
  const { user, profile } = useAuth(); const h = useHistorico(user?.id, false); const [ref, setRef] = useState<string[]>([]);
  useEffect(() => { if (user) void listUserDocs<{ created_at?: string }>(user.id, 'meals', 'created_at', 'desc').then((l) => setRef(l.flatMap((x) => (x.created_at ? [x.created_at] : [])))).catch(() => undefined); }, [user]);
  const pf = profile as unknown as { cardio?: SessaoCardio[]; onboarding?: Record<string, unknown> } | null; const dias = Math.min(6, Math.max(2, diasPorSemana(pf?.onboarding)));
  return useMemo(() => barras(h.treinos, pf?.cardio ?? [], ref, Number(pf?.onboarding?.weight) || 70, dias), [h.treinos, pf, ref, dias]);
}
// Meu personagem: atleta real (vídeo fotorrealista por sexo), com barras que só sobem treinando.
export default function MeuPersonagem() {
  const { personagem: p, escolha, salvar } = usePersonagem(); const b = useBarras(); const [msg, setMsg] = useState(''); const [mov, setMov] = useState<Movimento | 'supino'>('parado'); const [perto, setPerto] = useState(false); const [nome, setNome] = useState(''); const [lema, setLema] = useState('');
  useEffect(() => { setNome(p.nome); setLema(p.lema); }, [p.nome, p.lema]);
  const muda = async (x: Partial<Personagem>) => { setMsg(''); try { await salvar({ ...(escolha ?? {}), base: p.id, ...x }); } catch { setMsg('Sem internet agora. A escolha vale neste celular e você pode salvar de novo depois.'); } };
  const chip = (on: boolean) => `shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${on ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-800'}`;
  // Vídeo do atleta por movimento: cada sexo tem um clipe real por exercício
  // (<base>-<id>.mp4); movimento sem clipe próprio cai no parado (idle <base>).
  const base = p.sexo === 'f' ? 'kernex-f' : 'nexia-m';
  const clipes = p.sexo === 'f' ? CLIPES_F : CLIPES_M;
  const arq = mov !== 'parado' && clipes.has(mov) ? `${base}-${mov}` : base;
  return (
    <div className="space-y-3" data-testid="meu-personagem">
      <div className="relative aspect-[4/5] max-h-[68vh] w-full overflow-hidden rounded-2xl bg-[#1a0b2e] text-white">
        <video key={arq} src={`${import.meta.env.BASE_URL}avatar-real/${arq}.mp4`} autoPlay loop muted playsInline aria-label={`Atleta ${p.nome}`} className={`h-full w-full object-cover object-top transition-transform duration-500 ${perto ? 'scale-150' : 'scale-100'}`} />
        <button type="button" onClick={() => setPerto(!perto)} aria-pressed={perto} data-testid="ver-de-perto" className="absolute right-3 top-3 z-10 flex h-11 items-center gap-1.5 rounded-full bg-black/60 px-4 text-sm font-semibold text-[#ffffff]"><i className={perto ? 'ri-zoom-out-line' : 'ri-zoom-in-line'}></i>{perto ? 'Corpo todo' : 'Ver de perto'}</button>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-3 pt-10" data-testid="ficha-personagem">
          <div className="flex items-end justify-between"><b className="font-heading text-2xl font-extrabold leading-none">{p.nome}</b><span className="rounded-lg bg-primary-500 px-2 py-1 text-sm font-extrabold">Nível {nivel(b)}</span></div>
          <p className="mt-1 text-sm italic text-white/85">“{p.lema}”</p>
        </div>
      </div>
      <Card padding="p-4"><ul className="space-y-2" data-testid="barras">{b.map((x) => <li key={x.nome}><div className="flex items-baseline justify-between text-sm"><b className="text-foreground-950">{x.nome}</b><span className="text-xs text-foreground-600">{x.como} · <b className="text-foreground-950">{x.valor}</b></span></div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-background-200"><div className="h-full rounded-full bg-gradient-to-r from-[#ffb25a] to-[#ff3f2e] transition-[width] duration-700" style={{ width: `${x.valor}%` }} /></div></li>)}</ul><p className="mt-2 text-xs text-foreground-600">Só conta o que você registrou nas últimas 4 semanas.</p></Card>
      {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
      <div className="flex gap-1.5 overflow-x-auto pb-1"><button type="button" aria-pressed={mov === 'parado'} onClick={() => setMov('parado')} className={chip(mov === 'parado')}>Parado</button>{[...CARDIOS, ...FORCA].map((m) => <button key={m.id} type="button" aria-pressed={mov === m.id} onClick={() => { setMov(m.id); falar(p.frases[Math.floor(Math.random() * p.frases.length)]); }} className={chip(mov === m.id)}>{m.nome}</button>)}<button type="button" aria-pressed={mov === 'supino'} onClick={() => { setMov('supino'); falar(p.frases[Math.floor(Math.random() * p.frases.length)]); }} className={chip(mov === 'supino')}>Supino</button></div>
      <div className="grid grid-cols-2 gap-2"><Link to="/ferramentas/avatar" className="rounded-xl bg-primary-500 py-3 text-center text-sm font-bold text-white">Fazer cardio junto</Link><Link to="/ferramentas/publicar?tema=personagem" className="rounded-xl border border-primary-300 py-3 text-center text-sm font-bold text-primary-700">Postar a ficha</Link></div>
      <Card padding="p-4"><p className="text-sm font-semibold text-foreground-950">Escolha o atleta</p>
        <div className="mt-2 grid grid-cols-2 gap-2">{HEROIS.map((h) => <button key={h.id} type="button" aria-pressed={p.id === h.id} onClick={() => { setMov('parado'); void salvar({ base: h.id, cena: p.cena }).catch(() => undefined); }} className={`overflow-hidden rounded-xl border-2 ${p.id === h.id ? 'border-primary-500' : 'border-transparent'}`}><img src={`${BASE}${CORPOS[h.sexo].foto}`} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover object-top" /><span className="block bg-background-100 py-1.5 text-xs font-semibold text-foreground-900">{h.nome}</span></button>)}</div>
      </Card>
      <Card padding="p-4"><p className="text-sm font-semibold text-foreground-950">Deixe com a sua cara</p>
        <label className="mt-2 block text-xs text-foreground-600">Nome<input value={nome} maxLength={24} onChange={(e) => setNome(e.target.value)} onBlur={() => nome.trim() !== p.nome && void muda({ nome: nome.trim() })} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950" /></label>
        <label className="mt-2 block text-xs text-foreground-600">Frase<input value={lema} maxLength={48} onChange={(e) => setLema(e.target.value)} onBlur={() => lema.trim() !== p.lema && void muda({ lema: lema.trim() })} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950" /></label>
        <p className="mt-3 text-xs text-foreground-600">Onde treinar</p>
        <div className="mt-1 flex flex-wrap gap-2">{CENAS.map((x) => <button key={x.id} type="button" aria-pressed={p.cena === x.id} onClick={() => void muda({ cena: x.id })} className={chip(p.cena === x.id)}>{x.nome}</button>)}</div>
      </Card>
    </div>
  );
}
