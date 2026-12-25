import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import AvatarAnimado from '@/components/feature/AvatarAnimado';
import { useAuth } from '@/components/feature/AuthContext';
import { listUserDocs } from '@/lib/userData';
import { diasPorSemana } from '@/lib/ficha';
import { useHistorico } from '@/lib/ferramentas/useHistorico';
import { chefao, mediaDasSemanas, missoes, ROTA, semanaDe, viagem } from '@/lib/ferramentas/jogos';
import type { SessaoCardio } from '@/lib/ferramentas/cardio';
import { usePersonagem } from '@/lib/avatar/usePersonagem';
import type { Movimento } from '@/lib/avatar/movimentos';

const RELAMPAGO: { t: string; m: Movimento; s: number }[] = [{ t: '10 flexões (pode apoiar o joelho)', m: 'flexao', s: 45 }, { t: '15 agachamentos', m: 'agachamento', s: 50 }, { t: '60 segundos de corda (com ou sem corda)', m: 'corda', s: 60 }, { t: '45 segundos de boxe', m: 'boxe', s: 45 }, { t: '20 agachamentos sem parar', m: 'agachamento', s: 60 }];

// Jogos (25/12/2026): só andam com treino de verdade registrado no app. Nada de ponto por abrir a tela.
export default function Jogos() {
  const { user, profile } = useAuth(); const { personagem: heroi } = usePersonagem(); const h = useHistorico(user?.id, false); const [ref, setRef] = useState<string[]>([]); const [rel, setRel] = useState<{ i: number; falta: number } | null>(null); const [feito, setFeito] = useState('');
  useEffect(() => { if (user) void listUserDocs<{ created_at?: string }>(user.id, 'meals', 'created_at', 'desc').then((l) => setRef(l.flatMap((x) => (x.created_at ? [x.created_at] : [])))).catch(() => undefined); }, [user]);
  const cardio = ((profile as unknown as { cardio?: SessaoCardio[] } | null)?.cardio ?? []) as SessaoCardio[]; const dias = Math.min(6, Math.max(2, diasPorSemana(profile?.onboarding as Record<string, unknown> | undefined)));
  const j = useMemo(() => { const s = semanaDe(h.treinos, cardio, ref); return { s, m: missoes(s, mediaDasSemanas(h.treinos, cardio, ref), dias), c: chefao(s, dias), v: viagem(h.treinos, cardio) }; }, [h.treinos, cardio, ref, dias]);
  useEffect(() => { if (!rel) return undefined; if (rel.falta <= 0) { setFeito(`Desafio cumprido: ${RELAMPAGO[rel.i].t}. Mandou bem!`); setRel(null); return undefined; } const id = setTimeout(() => setRel({ ...rel, falta: rel.falta - 1 }), 1000); return () => clearTimeout(id); }, [rel]);
  if (h.carregando) return <p className="p-6 text-center text-sm text-foreground-600">Carregando os seus treinos…</p>;
  const venceu = j.c.vida === 0; const vidaPct = (j.c.vida / j.c.total) * 100; const xp = j.m.filter((m) => m.feito >= m.meta).reduce((a, m) => a + m.xp, 0);
  return (
    <div className="space-y-3" data-testid="jogos">
      <Card padding="p-0">
        <div className="relative"><AvatarAnimado movimento={rel ? RELAMPAGO[rel.i].m : venceu ? 'vitoria' : heroi.sexo === 'f' ? 'boxe' : 'kettlebell'} className="h-72 rounded-b-none" />
          <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/85 via-black/50 to-transparent p-4 pb-12 text-white"><p className="text-xs font-semibold uppercase tracking-wide" style={{ color: j.c.cor }}>Chefão da semana</p><p className="font-heading text-xl font-extrabold">{j.c.nome}</p><div className="mt-2 h-3 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${vidaPct}%`, background: j.c.cor }} /></div><p className="mt-1 text-xs text-white/80">{venceu ? 'Derrotado! Você venceu a semana.' : `Vida: ${j.c.vida} de ${j.c.total}`}</p></div>
          {rel && <b className="absolute inset-x-0 bottom-3 text-center font-heading text-5xl text-white [text-shadow:0_2px_10px_#000]">{rel.falta}</b>}</div>
        <div className="p-4">{!venceu && <p className="text-sm italic text-foreground-700">“{j.c.fala}”</p>}
          {j.c.dano.length ? <ul className="mt-2 space-y-1 text-sm">{j.c.dano.map((d) => <li key={d.nome} className="flex justify-between"><span className="text-foreground-700">{d.nome}</span><b className="text-foreground-950">−{d.pontos}</b></li>)}</ul> : <p className="mt-2 text-sm text-foreground-700">Ele ainda está inteiro. O primeiro treino da semana já tira 120 de vida.</p>}
          {!venceu && <Link to="/workout" className="mt-3 block rounded-xl bg-primary-500 py-3 text-center text-sm font-bold text-white">Treinar e atacar</Link>}</div>
      </Card>
      <Card padding="p-4">
        <div className="flex items-baseline justify-between"><h2 className="font-heading text-base font-bold text-foreground-950">Missões da semana</h2><span className="text-xs font-semibold text-primary-700">{xp} pontos</span></div>
        <ul className="mt-2 space-y-3">{j.m.map((m) => { const ok = m.feito >= m.meta; return <li key={m.id}><div className="flex items-center gap-2 text-sm"><i className={`${ok ? 'ri-checkbox-circle-fill text-green-600' : `${m.icone} text-primary-600`} text-lg`}></i><span className="flex-1 text-foreground-900">{m.nome}</span><span className="text-xs text-foreground-600">{Math.round(m.feito).toLocaleString('pt-BR')}/{m.meta.toLocaleString('pt-BR')}</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-background-200"><div className={`h-full rounded-full ${ok ? 'bg-green-600' : 'bg-primary-500'}`} style={{ width: `${Math.min(100, (m.feito / m.meta) * 100)}%` }} /></div></li>; })}</ul>
        <p className="mt-3 text-xs text-foreground-600">As metas sobem aos poucos, conforme o que você fez nas últimas 4 semanas.</p>
      </Card>
      <Card padding="p-4">
        <h2 className="font-heading text-base font-bold text-foreground-950">Volta ao Brasil</h2>
        <p className="mt-1 text-sm text-foreground-700">{j.v.para ? <>Você passou por <b>{j.v.de}</b>. Faltam <b>{j.v.falta} km</b> para <b>{j.v.para}</b>.</> : <>Você cruzou o país e chegou a <b>{j.v.de}</b>!</>}</p>
        <div className="relative mt-3 h-2 rounded-full bg-background-200"><div className="h-full rounded-full bg-primary-500" style={{ width: `${j.v.parte * 100}%` }} /><span className="absolute -top-2.5 -ml-2.5 text-xl" style={{ left: `${j.v.parte * 100}%` }}>🏃</span></div>
        <p className="mt-2 text-xs text-foreground-600">{j.v.visitadas} de {ROTA.length} cidades · {j.v.km} km. Cada km de cardio vale 1 km e cada treino vale 5 km.</p>
      </Card>
      <Card padding="p-4">
        <h2 className="font-heading text-base font-bold text-foreground-950">Desafio relâmpago</h2><p className="mt-1 text-sm text-foreground-700">Menos de um minuto, junto com o seu avatar.</p>
        {feito && <p role="status" className="mt-2 rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{feito}</p>}
        <button type="button" disabled={!!rel} onClick={() => { const i = Math.floor(Math.random() * RELAMPAGO.length); setFeito(''); setRel({ i, falta: RELAMPAGO[i].s }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="mt-3 w-full rounded-xl border border-primary-300 py-3 text-sm font-bold text-primary-700 disabled:opacity-60">{rel ? RELAMPAGO[rel.i].t : 'Sortear um desafio'}</button>
      </Card>
    </div>
  );
}
