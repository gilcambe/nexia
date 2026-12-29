import { useEffect, useRef } from 'react';
import { arquivoClipe, type MovClipe } from '@/lib/avatar/clipeReal';
import { usePersonagem } from '@/lib/avatar/usePersonagem';

const BASE = `${import.meta.env.BASE_URL}avatar-real/`;

// Atleta real em vídeo (substitui o antigo 3D AvatarAnimado): um clipe fotorrealista por movimento,
// escolhido pelo sexo do personagem. Movimento sem clipe próprio mostra o parado.
// Modo tela (padrão): mostra o vídeo. Modo canvas (quando vem onTela): desenha os quadros do vídeo
// num canvas do tamanho `fixo`, para a arte de compartilhar (Publicar) assar imagem/vídeo com o avatar.
export default function AvatarVideo({ movimento, className = 'h-80', perto = false, onTela, fixo }: { movimento: MovClipe; className?: string; perto?: boolean; onTela?: (c: HTMLCanvasElement | null) => void; fixo?: [number, number] }) {
  const { personagem: p } = usePersonagem();
  const arq = arquivoClipe(p.sexo, movimento);
  const src = `${BASE}${arq}.mp4`;
  const vid = useRef<HTMLVideoElement>(null);
  const cnv = useRef<HTMLCanvasElement>(null);

  // Modo canvas: bombeia os quadros do vídeo para o canvas enquanto ele existir.
  useEffect(() => {
    if (!onTela) return undefined;
    const v = vid.current, c = cnv.current; if (!v || !c) return undefined;
    const x = c.getContext('2d'); if (!x) return undefined;
    let vivo = true, avisou = false; let raf = 0;
    const laco = () => {
      if (!vivo) return;
      if (v.readyState >= 2 && v.videoWidth) {
        const k = Math.max(c.width / v.videoWidth, c.height / v.videoHeight);
        const dw = v.videoWidth * k, dh = v.videoHeight * k;
        x.drawImage(v, (c.width - dw) / 2, 0, dw, dh);
        if (!avisou) { avisou = true; onTela(c); }
      }
      raf = requestAnimationFrame(laco);
    };
    raf = requestAnimationFrame(laco);
    return () => { vivo = false; cancelAnimationFrame(raf); onTela(null); };
  }, [onTela, arq]);

  if (onTela) {
    // Escondido: serve só para alimentar o canvas da arte de compartilhar.
    return (
      <>
        <video ref={vid} key={arq} src={src} autoPlay loop muted playsInline aria-hidden className="pointer-events-none absolute h-2 w-2 opacity-0" />
        <canvas ref={cnv} width={fixo?.[0] ?? 720} height={fixo?.[1] ?? 1000} className="pointer-events-none absolute h-2 w-2 opacity-0" aria-hidden />
      </>
    );
  }
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#15171c] ${className}`} data-testid="avatar-animado" data-movimento={movimento}>
      <video ref={vid} key={arq} src={src} autoPlay loop muted playsInline aria-label={`${p.nome} fazendo o exercício`} className={`absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 ${perto ? 'scale-150' : 'scale-100'}`} />
    </div>
  );
}
