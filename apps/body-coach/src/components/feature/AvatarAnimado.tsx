import { useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { lerClipe, ouvirClipes } from '@/lib/avatar/clipes';
import { clipe, MOVIMENTOS, type Movimento } from '@/lib/avatar/movimentos';
import { criarPintor, type Pintor } from '@/lib/avatar/pintor';
import { cenaComBicicleta } from '@/lib/avatar/bicicleta';
import { usePersonagem } from '@/lib/avatar/usePersonagem';
import type { Clipe } from '@/lib/avatar/transformar';

const BASE = `${import.meta.env.BASE_URL}avatar/`;
/** O personagem se mexendo. Ordem: o movimento gravado pela pessoa, a foto dela (em `capa`), ou o personagem do app pintado na hora. */
export default function AvatarAnimado({ movimento, velocidade = 1, className = 'h-80', onTela }: { movimento: Movimento | 'capa'; velocidade?: number; className?: string; onTela?: (c: HTMLCanvasElement | null) => void }) {
  const { user } = useAuth(); const { personagem: p } = usePersonagem(); const eu = movimento === 'capa' ? p.eu : undefined; const nome = movimento === 'capa' ? '' : clipe(movimento, p.sexo); const v = useRef<HTMLVideoElement>(null); const c = useRef<HTMLCanvasElement>(null); const pintor = useRef<Pintor | null>(null); const [estado, setEstado] = useState<'indo' | 'ok' | 'erro'>('indo'); const [meu, setMeu] = useState<Clipe | null | undefined>(undefined); const vel = useRef(velocidade); vel.current = velocidade;
  const fonte = useRef<'video' | 'foto' | 'clipe' | ''>(''); const pronto = useRef(false);
  useEffect(() => { let vivo = true; const ler = () => { if (!user || movimento === 'capa') { setMeu(null); return; } void lerClipe(user.id, movimento).then((x) => { if (vivo) setMeu(x ?? null); }); }; ler(); const tira = ouvirClipes(ler); return () => { vivo = false; tira(); }; }, [user, movimento]);
  useEffect(() => {
    const cv = c.current; const vd = v.current; if (!cv || !vd) return undefined; pintor.current = criarPintor(cv); if (!pintor.current) { setEstado('erro'); return undefined; } onTela?.(cv); let id = 0; let ult = 0;
    const laco = (t: number) => { id = requestAnimationFrame(laco); if (t - ult < 30 || document.hidden) return; ult = t; if (fonte.current === 'video') { pintor.current?.quadro(vd); if (vd.readyState >= 2) setEstado('ok'); } else if (pronto.current) { pintor.current?.quadro(null); setEstado('ok'); } }; id = requestAnimationFrame(laco);
    const volta = () => { if (!document.hidden && fonte.current === 'video') void vd.play().catch(() => undefined); }; document.addEventListener('visibilitychange', volta);
    return () => { cancelAnimationFrame(id); document.removeEventListener('visibilitychange', volta); pintor.current = null; onTela?.(null); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const vd = v.current; const pt = pintor.current; if (!vd || !pt || meu === undefined) return undefined; let vivo = true; pronto.current = false; vd.pause();
    if (eu) { fonte.current = 'foto'; const i = new Image(); i.onload = () => { if (vivo) { pt.fiel(true, p.rosto ?? { x: 0.5, y: 0.25, h: 0.2 }); pt.quadro(i); pronto.current = true; } }; i.src = eu; } else if (meu) {
      fonte.current = 'clipe'; pt.fiel(true, null); const n = meu.quadros.length; let k = 0; let passo = 1; let id: ReturnType<typeof setTimeout>;
      const anda = async () => { const t0 = performance.now(); const b = await createImageBitmap(meu.quadros[k]).catch(() => null); if (!vivo) { b?.close(); return; } if (b) { pt.quadro(b); b.close(); pronto.current = true; } if (meu.vaiVolta) { if (k + passo >= n || k + passo < 0) passo = -passo; k = Math.max(0, Math.min(n - 1, k + passo)); } else k = (k + 1) % n; id = setTimeout(() => void anda(), Math.max(4, 1000 / (meu.fps * vel.current) - (performance.now() - t0))); }; void anda();
      return () => { vivo = false; clearTimeout(id); };
    } else if (nome) { fonte.current = 'video'; pt.fiel(false, null); vd.muted = true; let u = '';
      // Baixa inteiro antes de tocar: o iPhone só toca direto do endereço se o servidor entregar em pedaços.
      void fetch(`${BASE}${nome}.mp4`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b) => { if (!vivo) return; u = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); vd.src = u; vd.playbackRate = vel.current; void vd.play().catch(() => undefined); }).catch(() => { if (vivo) setEstado('erro'); });
      return () => { vivo = false; vd.pause(); if (u) URL.revokeObjectURL(u); }; }
    return () => { vivo = false; };
  }, [nome, meu, eu]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (v.current) { v.current.defaultPlaybackRate = velocidade; v.current.playbackRate = velocidade; } }, [velocidade, nome]);
  const doApp = !eu && !meu; useEffect(() => { pintor.current?.cor({ pele: p.pele, roupa: p.roupa, cabelo: p.cabelo, real: doApp ? MOVIMENTOS.find((m) => m.id === movimento)?.real ?? 0 : 0, parado: doApp && movimento === 'bike' }); }, [p.pele, p.roupa, p.cabelo, movimento, doApp]);
  useEffect(() => { let vivo = true; const i = new Image(); i.onload = () => { if (vivo) pintor.current?.cena(doApp && movimento === 'bike' ? cenaComBicicleta(i, p.sexo) : i); }; i.src = `${BASE}cena-${p.cena}.webp`; return () => { vivo = false; }; }, [p.cena, p.sexo, movimento, doApp]);
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#1a0b2e] ${className}`} data-testid="avatar-animado" data-clipe={eu ? 'foto' : meu ? 'meu' : nome} data-estado={estado}>
      {estado !== 'ok' && <img src={p.foto || `${BASE}${p.id}.webp`} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />}
      <video ref={v} loop muted playsInline preload="auto" onError={() => { if (fonte.current === 'video') setEstado('erro'); }} className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0" aria-hidden="true" />
      <canvas ref={c} className={`absolute inset-0 h-full w-full object-cover ${estado === 'ok' ? '' : 'opacity-0'}`} role="img" aria-label={`${p.nome} fazendo o exercício`} />
    </div>
  );
}
