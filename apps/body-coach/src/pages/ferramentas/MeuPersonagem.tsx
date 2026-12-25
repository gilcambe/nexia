import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import AvatarAnimado from '@/components/feature/AvatarAnimado';
import { useAuth } from '@/components/feature/AuthContext';
import { PELES } from '@/lib/avaliacao/avatar';
import { CARDIOS, MOVIMENTOS, type Movimento } from '@/lib/avatar/movimentos';
import { barras, CENAS, HEROIS, nivel, PEDIDO_IA, type Personagem } from '@/lib/avatar/personagens';
import { usePersonagem } from '@/lib/avatar/usePersonagem';
import { diasPorSemana } from '@/lib/ficha';
import type { SessaoCardio } from '@/lib/ferramentas/cardio';
import { useHistorico } from '@/lib/ferramentas/useHistorico';
import { falar } from '@/lib/ferramentas/vozCoach';
import { apagarClipe, listarClipes, ouvirClipes, salvarClipe } from '@/lib/avatar/clipes';
import { listUserDocs } from '@/lib/userData';

const BASE = `${import.meta.env.BASE_URL}avatar/`;
/** Barras com os treinos de verdade da pessoa. */
export function useBarras() {
  const { user, profile } = useAuth(); const h = useHistorico(user?.id, false); const [ref, setRef] = useState<string[]>([]);
  useEffect(() => { if (user) void listUserDocs<{ created_at?: string }>(user.id, 'meals', 'created_at', 'desc').then((l) => setRef(l.flatMap((x) => (x.created_at ? [x.created_at] : [])))).catch(() => undefined); }, [user]);
  const pf = profile as unknown as { cardio?: SessaoCardio[]; onboarding?: Record<string, unknown> } | null; const dias = Math.min(6, Math.max(2, diasPorSemana(pf?.onboarding)));
  return useMemo(() => barras(h.treinos, pf?.cardio ?? [], ref, Number(pf?.onboarding?.weight) || 70, dias), [h.treinos, pf, ref, dias]);
}
// Meu personagem (25/12/2026): a pessoa vira personagem de jogo, com ficha de barras que só sobem treinando.
export default function MeuPersonagem() {
  const { user } = useAuth(); const { personagem: p, escolha, salvar } = usePersonagem(); const [fazendo, setFazendo] = useState(''); const [meus, setMeus] = useState<string[]>([]); const vid = useRef<HTMLInputElement>(null); const b = useBarras(); const [msg, setMsg] = useState(''); const [mov, setMov] = useState<Movimento | null>(null); const [nome, setNome] = useState(''); const [lema, setLema] = useState(''); const arq = useRef<HTMLInputElement>(null);
  useEffect(() => { setNome(p.nome); setLema(p.lema); }, [p.nome, p.lema]);
  const muda = async (x: Partial<Personagem>) => { setMsg(''); try { await salvar({ ...(escolha ?? {}), base: p.id, ...x }); } catch { setMsg('Sem internet agora. A escolha vale neste celular e você pode salvar de novo depois.'); } };
  useEffect(() => { if (!user) return undefined; const l = () => void listarClipes(user.id).then(setMeus); l(); return ouvirClipes(l); }, [user]);
  const erroDe = (e: unknown) => { const m = (e as Error)?.message ?? ''; return /^(Não|O vídeo)/.test(m) ? m : 'Não consegui neste celular. Na primeira vez precisa de internet para baixar o recorte.'; };
  const foto = async (f?: File) => { if (!f) return; setFazendo('Transformando você em personagem…'); setMsg(''); try { const { fotoParaPersonagem } = await import('@/lib/avatar/transformar'); const r = await fotoParaPersonagem(f); setMov(null); await muda({ eu: r.img, rosto: r.rosto, foto: undefined }); setMsg('Pronto, esse é você!'); } catch (e) { setMsg(erroDe(e)); } finally { setFazendo(''); } };
  const filmar = async (f?: File) => { if (!f || !mov || !user) return; setFazendo('Preparando o vídeo…'); setMsg(''); try { const { videoParaPersonagem } = await import('@/lib/avatar/transformar'); const c = await videoParaPersonagem(f, (x) => setFazendo(`Pintando o seu movimento: ${Math.round(x * 100)}%`)); await salvarClipe(user.id, mov, c); setMsg('Pronto! Agora é você nesse movimento, no cardio e nos jogos também.'); } catch (e) { setMsg(erroDe(e)); } finally { setFazendo(''); } };
  const pedido = async () => { try { await navigator.clipboard.writeText(PEDIDO_IA(p.sexo)); setMsg('Pedido copiado. Cole no ChatGPT ou no Gemini junto com a sua foto e depois envie a imagem aqui.'); } catch { setMsg(PEDIDO_IA(p.sexo)); } };
  const chip = (on: boolean) => `shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${on ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-800'}`;
  return (
    <div className="space-y-3" data-testid="meu-personagem">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#1a0b2e] text-white">
        {mov || p.eu ? <AvatarAnimado movimento={mov ?? 'capa'} className="h-full rounded-none" /> : <img src={p.foto || `${BASE}${p.id}.webp`} alt={p.nome} className="h-full w-full object-cover object-top" />}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-4 pb-4 pt-20" data-testid="ficha-personagem">
          <div className="flex items-end justify-between"><b className="font-heading text-3xl font-extrabold leading-none">{p.nome}</b><span className="rounded-lg bg-primary-500 px-2 py-1 text-sm font-extrabold">Nível {nivel(b)}</span></div>
          <p className="mt-1 text-sm italic text-white/85">“{p.lema}”</p>
          <ul className="mt-2 space-y-1.5">{b.map((x) => <li key={x.nome} className="flex items-center gap-2 text-sm"><span className="w-20 shrink-0">{x.nome}</span><span className="h-2.5 flex-1 overflow-hidden rounded-sm bg-white/25"><span className="block h-full bg-gradient-to-r from-[#ffd37a] to-[#ff3f8e] transition-[width] duration-700" style={{ width: `${x.valor}%` }} /></span><span className="w-7 text-right tabular-nums">{x.valor}</span></li>)}</ul>
        </div>
        {fazendo && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 px-6 text-center" role="status"><i className="ri-magic-line animate-pulse text-5xl text-primary-300"></i><b className="text-lg">{fazendo}</b><span className="text-sm text-white/80">Tudo é feito no seu celular.</span></div>}
      </div>
      {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
      <div className="grid grid-cols-2 gap-2"><button type="button" disabled={!!fazendo} onClick={() => arq.current?.click()} className="rounded-xl bg-primary-500 py-3 text-sm font-bold text-white disabled:opacity-60"><i className="ri-camera-line mr-1"></i>{p.eu ? 'Trocar a foto' : 'Virar personagem'}</button><button type="button" disabled={!!fazendo} onClick={() => { if (!mov) setMov('corrida'); vid.current?.click(); }} className="rounded-xl border border-primary-300 py-3 text-sm font-bold text-primary-700 disabled:opacity-60"><i className="ri-vidicon-line mr-1"></i>Gravar movimento</button></div>
      <input ref={arq} type="file" accept="image/*" className="hidden" aria-label="Foto para virar personagem" onChange={(e) => { void foto(e.target.files?.[0]); e.target.value = ''; }} /><input ref={vid} type="file" accept="video/*" className="hidden" aria-label="Vídeo do movimento" onChange={(e) => { void filmar(e.target.files?.[0]); e.target.value = ''; }} />
      <p className="px-1 text-xs text-foreground-600">Foto: só você, da cintura para cima, com luz boa. Movimento: escolha abaixo e grave 4 segundos de corpo inteiro, com o celular parado.</p>
      <div className="flex gap-1.5 overflow-x-auto pb-1"><button type="button" aria-pressed={!mov} onClick={() => setMov(null)} className={chip(!mov)}>Capa</button>{[...CARDIOS(p.sexo), ...MOVIMENTOS.filter((m) => ['agachamento', 'desenvolvimento'].includes(m.id))].map((m) => <button key={m.id} type="button" aria-pressed={mov === m.id} onClick={() => { setMov(m.id); falar(p.frases[Math.floor(Math.random() * p.frases.length)]); }} className={chip(mov === m.id)}>{meus.includes(m.id) ? '⭐ ' : ''}{m.nome}</button>)}</div>
      {mov && meus.includes(mov) && <button type="button" onClick={() => user && void apagarClipe(user.id, mov)} className="w-full py-1 text-sm font-semibold text-red-600">Apagar o meu vídeo deste movimento</button>}
      {!mov && p.eu && <button type="button" onClick={() => void muda({ eu: undefined, rosto: null })} className="w-full py-1 text-sm font-semibold text-red-600">Apagar a minha foto</button>}
      <div className="grid grid-cols-2 gap-2"><Link to="/ferramentas/avatar" className="rounded-xl bg-primary-500 py-3 text-center text-sm font-bold text-white">Fazer cardio junto</Link><Link to="/ferramentas/publicar?tema=personagem" className="rounded-xl border border-primary-300 py-3 text-center text-sm font-bold text-primary-700">Postar a ficha</Link></div>
      <Card padding="p-4"><p className="text-sm font-semibold text-foreground-950">Escolha o personagem</p>
        <div className="mt-2 grid grid-cols-3 gap-2">{HEROIS.map((h) => <button key={h.id} type="button" aria-pressed={p.id === h.id} onClick={() => { setMov(null); void salvar({ base: h.id }).catch(() => undefined); }} className={`overflow-hidden rounded-xl border-2 ${p.id === h.id ? 'border-primary-500' : 'border-transparent'}`}><img src={`${BASE}${h.id}.webp`} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover object-top" /><span className="block bg-background-100 py-1.5 text-xs font-semibold text-foreground-900">{h.nome}</span></button>)}</div>
      </Card>
      <Card padding="p-4"><p className="text-sm font-semibold text-foreground-950">Deixe com a sua cara</p>
        <label className="mt-2 block text-xs text-foreground-600">Nome<input value={nome} maxLength={24} onChange={(e) => setNome(e.target.value)} onBlur={() => nome.trim() !== p.nome && void muda({ nome: nome.trim() })} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950" /></label>
        <label className="mt-2 block text-xs text-foreground-600">Frase<input value={lema} maxLength={48} onChange={(e) => setLema(e.target.value)} onBlur={() => lema.trim() !== p.lema && void muda({ lema: lema.trim() })} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-950" /></label>
        <p className="mt-3 text-xs text-foreground-600">Pele e cenário (nos movimentos)</p>
        <div className="mt-1 flex flex-wrap gap-2">{PELES.map((x) => <button key={x.id} type="button" aria-label={`Pele ${x.nome}`} aria-pressed={p.pele === x.id} onClick={() => { setMov((m) => m ?? 'corrida'); void muda({ pele: x.id }); }} className={`h-10 w-10 rounded-full border-4 ${p.pele === x.id ? 'border-primary-500' : 'border-background-200'}`} style={{ background: x.cor }} />)}{CENAS.map((x) => <button key={x.id} type="button" aria-pressed={p.cena === x.id} onClick={() => { setMov((m) => m ?? 'corrida'); void muda({ cena: x.id }); }} className={chip(p.cena === x.id)}>{x.nome}</button>)}</div>
      </Card>
      <Card padding="p-4"><p className="text-sm font-semibold text-foreground-950">Quer uma arte ainda mais caprichada?</p><p className="mt-1 text-sm text-foreground-700">Copie o pedido, cole no ChatGPT ou no Gemini com a sua foto e envie a imagem pronta aqui. Ela também ganha movimento.</p>
        <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => void pedido()} className="rounded-xl border border-primary-300 py-3 text-sm font-bold text-primary-700">Copiar pedido</button><button type="button" onClick={() => arq.current?.click()} className="rounded-xl bg-primary-500 py-3 text-sm font-bold text-white">Enviar imagem</button></div>
      </Card>
      <Card padding="p-4"><p className="text-sm font-semibold text-foreground-950">Como as barras sobem</p><ul className="mt-2 space-y-1 text-sm">{b.map((x) => <li key={x.nome} className="flex justify-between gap-3"><b className="text-foreground-950">{x.nome}</b><span className="text-right text-foreground-700">{x.como}</span></li>)}</ul><p className="mt-2 text-xs text-foreground-600">Só conta o que você registrou nas últimas 4 semanas.</p></Card>
    </div>
  );
}
