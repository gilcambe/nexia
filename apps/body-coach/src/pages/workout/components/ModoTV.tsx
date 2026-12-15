import { useEffect, useState } from 'react';

// Modo TV (15/12/2026): tela grande só com o essencial (exercício, série, carga e o descanso em
// número gigante), para espelhar o celular na TV ou ver de longe apoiado no chão. Usa a tela cheia
// e deita a tela quando o celular deixa. O celular continua controlando o treino: tocar em
// "Sair da TV" volta para a tela normal.
export interface ModoTVProps {
  exercicio: string;
  serie: number;
  totalSeries: number;
  alvo: string; // ex.: "8-12 reps · 40 kg"
  descansoAte: number | null; // hora (ms) em que o descanso acaba
  proximo?: string;
  onSair: () => void;
}

export default function ModoTV({ exercicio, serie, totalSeries, alvo, descansoAte, proximo, onSair }: ModoTVProps) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const el = document.documentElement;
    void el.requestFullscreen?.().then(() => {
      const o = (screen as unknown as { orientation?: { lock?: (x: string) => Promise<void> } }).orientation;
      return o?.lock?.('landscape');
    }).catch(() => { /* sem tela cheia: segue na tela normal */ });
    return () => {
      try { (screen as unknown as { orientation?: { unlock?: () => void } }).orientation?.unlock?.(); } catch { /* ok */ }
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);
  const resta = descansoAte ? Math.max(0, Math.ceil((descansoAte - agora) / 1000)) : 0;
  const descansando = resta > 0;
  const mmss = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`;
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-[3vh] p-[4vw] text-center" style={{ background: "#000", color: "#fff" }} role="dialog" aria-label="Modo TV" data-testid="modo-tv">
      {descansando ? (
        <>
          <p className="text-[4vh] font-semibold uppercase tracking-widest text-primary-400">Descanso</p>
          <p className="font-heading text-[28vh] font-bold leading-none tabular-nums" data-testid="tv-descanso">{mmss}</p>
          {proximo && <p className="text-[5vh] opacity-80">Depois: {proximo}</p>}
        </>
      ) : (
        <>
          <p className="text-[4vh] font-semibold uppercase tracking-widest text-primary-400">Série {serie} de {totalSeries}</p>
          <p className="font-heading text-[11vh] font-bold leading-tight" data-testid="tv-exercicio">{exercicio}</p>
          <p className="text-[7vh] font-semibold opacity-90">{alvo}</p>
        </>
      )}
      <button type="button" onClick={onSair} className="absolute bottom-[3vh] right-[3vw] rounded-full border border-white/40 px-5 py-2 text-base font-semibold opacity-80" data-testid="sair-tv">
        <i className="ri-tv-2-line mr-1"></i>Sair da TV
      </button>
    </div>
  );
}
