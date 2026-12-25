import { useEffect, useRef, useState } from 'react';
import { clipe, MOVIMENTOS, type Movimento } from '@/lib/avatar/movimentos';
import { criarPintor, type Pintor } from '@/lib/avatar/pintor';
import { cenaComBicicleta } from '@/lib/avatar/bicicleta';
import { usePersonagem } from '@/lib/avatar/usePersonagem';

const BASE = `${import.meta.env.BASE_URL}avatar/`;
/** O personagem da pessoa fazendo o movimento: captado de gente de verdade e pintado na hora com a pele, a roupa e o cenário dele. */
export default function AvatarAnimado({ movimento, velocidade = 1, className = 'h-80', onTela }: { movimento: Movimento; velocidade?: number; className?: string; onTela?: (c: HTMLCanvasElement | null) => void }) {
  const { personagem: p } = usePersonagem(); const nome = clipe(movimento, p.sexo); const v = useRef<HTMLVideoElement>(null); const c = useRef<HTMLCanvasElement>(null); const pintor = useRef<Pintor | null>(null); const [estado, setEstado] = useState<'indo' | 'ok' | 'erro'>('indo');
  useEffect(() => {
    const cv = c.current; const vd = v.current; if (!cv || !vd) return undefined; pintor.current = criarPintor(cv); if (!pintor.current) { setEstado('erro'); return undefined; } onTela?.(cv); let id = 0; let ult = 0;
    const laco = (t: number) => { id = requestAnimationFrame(laco); if (t - ult < 30 || document.hidden) return; ult = t; pintor.current?.quadro(vd); if (vd.readyState >= 2) setEstado('ok'); }; id = requestAnimationFrame(laco);
    const volta = () => { if (!document.hidden) void vd.play().catch(() => undefined); }; document.addEventListener('visibilitychange', volta);
    return () => { cancelAnimationFrame(id); document.removeEventListener('visibilitychange', volta); pintor.current = null; onTela?.(null); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const vd = v.current; if (!vd) return; vd.muted = true; vd.src = `${BASE}${nome}.mp4`; void vd.play().catch(() => undefined); }, [nome]);
  useEffect(() => { if (v.current) { v.current.defaultPlaybackRate = velocidade; v.current.playbackRate = velocidade; } }, [velocidade, nome]);
  useEffect(() => { pintor.current?.cor({ pele: p.pele, roupa: p.roupa, cabelo: p.cabelo, real: MOVIMENTOS.find((m) => m.id === movimento)?.real ?? 0, parado: movimento === 'bike' }); }, [p.pele, p.roupa, p.cabelo, movimento]);
  useEffect(() => { let vivo = true; const i = new Image(); i.onload = () => { if (vivo) pintor.current?.cena(movimento === 'bike' ? cenaComBicicleta(i, p.sexo) : i); }; i.src = `${BASE}cena-${p.cena}.webp`; return () => { vivo = false; }; }, [p.cena, p.sexo, movimento]);
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#1a0b2e] ${className}`} data-testid="avatar-animado" data-clipe={nome} data-estado={estado}>
      {estado !== 'ok' && <img src={`${BASE}${p.id}.webp`} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />}
      <video ref={v} loop muted playsInline preload="auto" onError={() => setEstado('erro')} className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0" aria-hidden="true" />
      <canvas ref={c} className={`absolute inset-0 h-full w-full object-cover ${estado === 'ok' ? '' : 'opacity-0'}`} role="img" aria-label={`${p.nome} fazendo o exercício`} />
    </div>
  );
}
