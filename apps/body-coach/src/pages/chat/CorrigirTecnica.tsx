import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { anguloEntre, type Ponto } from '@/lib/anguloTecnica';

// Correção de técnica (15/12/2026): o coach pausa o vídeo do aluno no quadro certo, desenha por cima
// (traço livre) e mede ângulos (toca 3 pontos: o do meio é o vértice). Envia a foto marcada com um
// comentário; o áudio pode ir logo depois pelo botão de áudio da conversa.
type Marca = { tipo: 'traco'; pts: Ponto[] } | { tipo: 'angulo'; pts: Ponto[] };
const COR = '#ff5a1f';

function desenhar(ctx: CanvasRenderingContext2D, marcas: Marca[], escala: number) {
  ctx.lineWidth = 4 * escala; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = COR; ctx.fillStyle = COR;
  ctx.font = `bold ${22 * escala}px sans-serif`;
  for (const m of marcas) {
    if (m.pts.length === 0) continue;
    ctx.beginPath();
    m.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    if (m.tipo === 'angulo') {
      for (const p of m.pts) { ctx.beginPath(); ctx.arc(p.x, p.y, 6 * escala, 0, Math.PI * 2); ctx.fill(); }
      if (m.pts.length === 3) {
        const g = anguloEntre(m.pts[0], m.pts[1], m.pts[2]);
        const t = `${g}°`;
        const x = m.pts[1].x + 12 * escala; const y = m.pts[1].y - 12 * escala;
        ctx.lineWidth = 5 * escala; ctx.strokeStyle = '#000'; ctx.strokeText(t, x, y);
        ctx.fillStyle = '#fff'; ctx.fillText(t, x, y);
        ctx.strokeStyle = COR; ctx.fillStyle = COR; ctx.lineWidth = 4 * escala;
      }
    }
  }
}

export default function CorrigirTecnica({ video, onEnviar, onFechar }: { video: string; onEnviar: (imagem: string, texto: string) => Promise<void>; onFechar: () => void }) {
  const vid = useRef<HTMLVideoElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const [quadro, setQuadro] = useState<ImageBitmap | HTMLCanvasElement | null>(null);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [modo, setModo] = useState<'traco' | 'angulo'>('angulo');
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState<'' | 'enviando' | 'erro'>('');
  const desenhando = useRef(false);

  const congelar = () => {
    const v = vid.current; if (!v || !v.videoWidth) return;
    v.pause();
    const c = document.createElement('canvas');
    const lado = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * lado); c.height = Math.round(v.videoHeight * lado);
    c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
    setQuadro(c); setMarcas([]);
  };

  useEffect(() => {
    const c = tela.current; if (!c || !quadro) return;
    c.width = quadro.width; c.height = quadro.height;
    const ctx = c.getContext('2d'); if (!ctx) return;
    ctx.drawImage(quadro, 0, 0);
    desenhar(ctx, marcas, Math.max(1, c.width / 360));
  }, [quadro, marcas]);

  const ponto = (e: PointerEvent<HTMLCanvasElement>): Ponto => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
  };
  const baixo = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = ponto(e);
    if (modo === 'traco') { desenhando.current = true; e.currentTarget.setPointerCapture(e.pointerId); setMarcas((m) => [...m, { tipo: 'traco', pts: [p] }]); return; }
    setMarcas((m) => {
      const ult = m[m.length - 1];
      if (ult && ult.tipo === 'angulo' && ult.pts.length < 3) return [...m.slice(0, -1), { tipo: 'angulo', pts: [...ult.pts, p] }];
      return [...m, { tipo: 'angulo', pts: [p] }];
    });
  };
  const mover = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!desenhando.current) return;
    const p = ponto(e);
    setMarcas((m) => { const ult = m[m.length - 1]; return ult && ult.tipo === 'traco' ? [...m.slice(0, -1), { tipo: 'traco', pts: [...ult.pts, p] }] : m; });
  };
  const enviar = async () => {
    const c = tela.current; if (!c) return;
    setEstado('enviando');
    try { await onEnviar(c.toDataURL('image/jpeg', 0.8), texto.trim()); onFechar(); } catch { setEstado('erro'); }
  };
  const botaoModo = (id: 'traco' | 'angulo', nome: string, icone: string) => (
    <button type="button" onClick={() => setModo(id)} aria-pressed={modo === id} className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${modo === id ? 'bg-primary-500 text-background-50' : 'border border-background-200 text-foreground-700'}`}><i className={icone}></i>{nome}</button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" role="dialog" aria-label="Corrigir técnica" data-testid="corrigir-tecnica">
      <div className="flex max-h-[95vh] w-full max-w-lg flex-col gap-2 overflow-y-auto rounded-t-3xl bg-background-50 p-4 shadow-xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-bold text-foreground-950">Corrigir técnica</h3>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-500"><i className="ri-close-line text-2xl"></i></button>
        </div>
        {!quadro ? (
          <>
            <p className="text-xs text-foreground-500">Pause no momento que quer corrigir e toque em "Marcar este quadro".</p>
            <video ref={vid} src={video} controls playsInline className="max-h-[55vh] w-full rounded-xl bg-black" />
            <button type="button" onClick={congelar} className="rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50" data-testid="marcar-quadro"><i className="ri-camera-lens-line mr-1"></i>Marcar este quadro</button>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {botaoModo('angulo', 'Ângulo (3 toques)', 'ri-shape-line')}
              {botaoModo('traco', 'Desenhar', 'ri-pencil-line')}
              <button type="button" onClick={() => setMarcas((m) => m.slice(0, -1))} disabled={!marcas.length} className="rounded-full border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700 disabled:opacity-40"><i className="ri-arrow-go-back-line"></i> Desfazer</button>
              <button type="button" onClick={() => setQuadro(null)} className="rounded-full border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700"><i className="ri-film-line"></i> Outro quadro</button>
            </div>
            <canvas ref={tela} onPointerDown={baixo} onPointerMove={mover} onPointerUp={() => { desenhando.current = false; }} className="w-full touch-none rounded-xl bg-black" data-testid="tela-marcas" />
            <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={600} placeholder="Comentário (ex.: desça até 90° no joelho)" className="rounded-xl border border-background-200 bg-background-50 px-3 py-2 text-sm" />
            <button type="button" onClick={() => void enviar()} disabled={estado === 'enviando'} className="rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50 disabled:opacity-60" data-testid="enviar-correcao">
              {estado === 'enviando' ? 'Enviando...' : 'Enviar correção'}
            </button>
            {estado === 'erro' && <p className="text-sm text-rose-600">Não deu para enviar. Tente de novo.</p>}
            <p className="text-[11px] text-foreground-500">Quer explicar falando? Depois de enviar, grave um áudio na conversa.</p>
          </>
        )}
      </div>
    </div>
  );
}
