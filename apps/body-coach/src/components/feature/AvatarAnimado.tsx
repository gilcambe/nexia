import { useEffect, useRef, useState } from 'react';
import { useCorpoBase } from '@/pages/ferramentas/useCorpoBase';
import { lerAvatar } from '@/lib/avaliacao/avatar';
import { sexoDoCadastro } from '@/lib/sexoCadastro';
import { clipe, type Movimento, type SexoAvatar } from '@/lib/avatar/movimentos';

/** Sexo do avatar: o escolhido na Evolução, senão o do perfil, senão o que a pessoa marcou ao criar a conta. */
export function useSexoAvatar(): SexoAvatar { const b = useCorpoBase(); return lerAvatar(b.avatar, b.sexo ?? (sexoDoCadastro() || null)).sexo; }
/** Pessoa real fazendo o movimento, em vídeo curto que se repete sem som. Sem vídeo no aparelho, fica a foto. */
export default function AvatarAnimado({ movimento, velocidade = 1, className = 'h-80', onVideo }: { movimento: Movimento; velocidade?: number; className?: string; onVideo?: (v: HTMLVideoElement | null) => void }) {
  const sexo = useSexoAvatar(); const nome = clipe(movimento, sexo); const base = `${import.meta.env.BASE_URL}avatar/${nome}`; const v = useRef<HTMLVideoElement>(null); const [estado, setEstado] = useState<'indo' | 'ok' | 'erro'>('indo');
  useEffect(() => { const el = v.current; if (!el) return undefined; setEstado('indo'); el.defaultMuted = true; el.muted = true; const toca = () => { if (!document.hidden) void el.play().catch(() => undefined); }; toca(); onVideo?.(el); document.addEventListener('visibilitychange', toca); return () => { document.removeEventListener('visibilitychange', toca); onVideo?.(null); }; }, [nome]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (v.current) { v.current.defaultPlaybackRate = velocidade; v.current.playbackRate = velocidade; } }, [velocidade, nome]);
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#0b0c0f] ${className}`} data-testid="avatar-animado" data-clipe={nome} data-estado={estado}>
      <video key={nome} ref={v} src={`${base}.mp4`} poster={`${base}.jpg`} loop muted playsInline disablePictureInPicture preload="auto" onPlaying={() => setEstado('ok')} onError={() => setEstado('erro')} className="absolute inset-0 h-full w-full object-cover" aria-label="Avatar fazendo o exercício" />
    </div>
  );
}
