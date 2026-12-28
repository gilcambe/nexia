import { useState } from 'react';
import { baixarVideo } from '@/lib/baixarVideo';

// Botão "Baixar vídeo" que funciona no celular (o do player não funciona com vídeo guardado no app).
export default function BaixarVideo({ video, nome, className = '' }: { video: string; nome: string; className?: string }) {
  const [estado, setEstado] = useState<'' | 'ok' | 'erro'>('');
  const baixar = async () => {
    try { const r = await baixarVideo(video, nome); setEstado(r === 'cancelado' ? '' : 'ok'); }
    catch { setEstado('erro'); }
  };
  return (
    <button type="button" onClick={() => void baixar()} data-testid="baixar-video"
      className={`inline-flex items-center gap-1 text-xs font-semibold text-primary-600 underline ${className}`}>
      <i className="ri-download-2-line"></i>
      {estado === 'ok' ? 'Vídeo salvo' : estado === 'erro' ? 'Não deu: tente de novo' : 'Baixar vídeo'}
    </button>
  );
}
