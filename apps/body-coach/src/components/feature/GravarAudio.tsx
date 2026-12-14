import { useEffect, useRef, useState } from 'react';

// Recado em áudio (14/12/2026): toca para gravar, toca de novo para enviar. Até 60 s, comprimido no celular.
const MAX_SEG = 60;
function tipoAudio(): string {
  const tipos = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
  return tipos.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(t)) ?? '';
}
export const podeGravarAudio = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export default function GravarAudio({ onEnviar }: { onEnviar: (dataUrl: string) => Promise<void> }) {
  const [seg, setSeg] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const rec = useRef<MediaRecorder | null>(null);
  const partes = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);
  if (!podeGravarAudio()) return null;

  const parar = () => { if (rec.current && rec.current.state !== 'inactive') rec.current.stop(); };
  const comecar = async () => {
    setErro('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipo = tipoAudio();
      const r = new MediaRecorder(stream, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: 24000 });
      partes.current = [];
      r.ondataavailable = (e) => { if (e.data.size) partes.current.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timer.current) clearInterval(timer.current);
        setSeg(null);
        const blob = new Blob(partes.current, { type: (r.mimeType || 'audio/webm').split(';')[0] });
        if (blob.size < 800) return; // toque sem querer
        const leitor = new FileReader();
        leitor.onload = () => { void onEnviar(String(leitor.result)).catch((e) => setErro((e as Error).message)); };
        leitor.readAsDataURL(blob);
      };
      rec.current = r;
      r.start();
      setSeg(0);
      timer.current = window.setInterval(() => setSeg((s) => { const n = (s ?? 0) + 1; if (n >= MAX_SEG) parar(); return n; }), 1000);
    } catch { setErro('Sem acesso ao microfone.'); }
  };
  const gravando = seg !== null;
  return (
    <>
      <button type="button" onClick={() => (gravando ? parar() : void comecar())} aria-label={gravando ? 'Parar e enviar o áudio' : 'Gravar recado em áudio'} data-testid="gravar-audio"
        className={`flex h-10 shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 ${gravando ? 'animate-pulse border-red-400 bg-red-500 text-white' : 'border-background-200 text-foreground-600'}`}>
        <i className={gravando ? 'ri-send-plane-fill' : 'ri-mic-line'}></i>{gravando && <span className="text-xs font-semibold">0:{String(seg).padStart(2, '0')}</span>}
      </button>
      {erro && <span className="sr-only" role="alert">{erro}</span>}
    </>
  );
}

// Bolha de áudio: busca o áudio só quando a pessoa toca (economiza o banco grátis).
export function BolhaAudio({ id, buscar }: { id: string; buscar: (id: string) => Promise<string> }) {
  const [src, setSrc] = useState('');
  const [erro, setErro] = useState('');
  if (src) return <audio src={src} controls autoPlay className="mb-1 w-56" aria-label="Áudio recebido" />;
  return (
    <button type="button" onClick={() => void buscar(id).then(setSrc).catch((e) => setErro((e as Error).message))} className="mb-1 flex items-center gap-1 rounded-lg bg-black/20 px-3 py-2 text-xs font-semibold" data-testid="bolha-audio">
      <i className="ri-volume-up-line text-base"></i>{erro || 'Ouvir áudio'}
    </button>
  );
}
