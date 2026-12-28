import { useEffect, useRef, useState } from 'react';
import { AUDIOS, CATEGORIAS_AUDIO, duracaoAudio, type AudioGuiado } from '@/lib/ferramentas/audiosGuiados';
import { ESTILOS_VOZ, definirEstiloVoz, estiloVoz, falar, vozDisponivel, type EstiloVoz } from '@/lib/ferramentas/vozCoach';
import { useWakeLock } from '@/lib/useWakeLock';

// Fala e espera o fim da fala (com limite, caso o celular não avise o fim).
function falarEEsperar(texto: string): Promise<void> {
  return new Promise((ok) => {
    if (!vozDisponivel()) { ok(); return; }
    const limite = setTimeout(ok, Math.max(2500, texto.length * 90));
    falar(texto, true);
    const checar = setInterval(() => { if (!window.speechSynthesis.speaking) { clearInterval(checar); clearTimeout(limite); ok(); } }, 300);
  });
}

function Tocador({ a, onSair }: { a: AudioGuiado; onSair: () => void }) {
  const [i, setI] = useState(0);
  const [resta, setResta] = useState(0);
  const [tocando, setTocando] = useState(true);
  const vivo = useRef(true);
  useWakeLock(tocando);
  useEffect(() => () => { vivo.current = false; window.speechSynthesis?.cancel(); }, []);
  useEffect(() => {
    if (!tocando || i >= a.passos.length) return;
    let cancelado = false;
    void (async () => {
      await falarEEsperar(a.passos[i].fala);
      for (let s = a.passos[i].seg; s > 0; s--) {
        if (cancelado || !vivo.current) return;
        setResta(s);
        await new Promise((r) => setTimeout(r, 1000));
      }
      if (!cancelado && vivo.current) { setResta(0); setI((n) => n + 1); }
    })();
    return () => { cancelado = true; };
  }, [i, tocando, a]);
  const fim = i >= a.passos.length;
  return (
    <div className="space-y-3 rounded-2xl border border-primary-200 bg-primary-50 p-4 text-center" data-testid="audio-tocador">
      <p className="text-xs font-semibold uppercase text-primary-700">{a.categoria}</p>
      <h3 className="font-heading text-lg font-bold text-foreground-950">{a.nome}</h3>
      <p className="min-h-[3rem] text-base text-foreground-800" data-testid="audio-fala">{fim ? 'Concluído ✓' : a.passos[i].fala}</p>
      {resta > 0 && <p className="font-heading text-4xl font-bold text-primary-600">{resta}</p>}
      <div className="h-1.5 overflow-hidden rounded-full bg-background-200"><div className="h-full bg-primary-500 transition-all" style={{ width: `${(Math.min(i, a.passos.length) / a.passos.length) * 100}%` }}></div></div>
      <div className="flex gap-2">
        {!fim && <button type="button" onClick={() => { window.speechSynthesis?.cancel(); setTocando((t) => !t); }} className="flex-1 rounded-xl bg-primary-500 py-2.5 text-sm font-semibold text-white">{tocando ? 'Pausar' : 'Continuar'}</button>}
        <button type="button" onClick={onSair} className="flex-1 rounded-xl border border-background-200 py-2.5 text-sm font-semibold text-foreground-700">{fim ? 'Voltar' : 'Parar'}</button>
      </div>
    </div>
  );
}

// Lista de áudios guiados + estilo da voz do coach (usado também no treino).
export default function AudiosGuiados() {
  const [cat, setCat] = useState<string>('Todos');
  const [tocando, setTocando] = useState<AudioGuiado | null>(null);
  const [estilo, setEstilo] = useState<EstiloVoz>(estiloVoz());
  if (tocando) return <Tocador a={tocando} onSair={() => setTocando(null)} />;
  const lista = AUDIOS.filter((x) => cat === 'Todos' || x.categoria === cat);
  return (
    <div className="space-y-3" data-testid="audios-guiados">
      {!vozDisponivel() && <p className="rounded-xl bg-secondary-50 p-3 text-xs text-secondary-900">Este navegador não tem voz. Abra no Chrome do celular.</p>}
      <div>
        <p className="text-xs font-semibold text-foreground-600">Voz do coach (também no treino)</p>
        <div className="mt-1 grid grid-cols-3 gap-1.5">
          {ESTILOS_VOZ.map((e) => (
            <button key={e.id} type="button" data-testid="estilo-voz" aria-pressed={estilo === e.id}
              onClick={() => { definirEstiloVoz(e.id); setEstilo(e.id); falar(e.exemplo, true); }}
              className={`rounded-xl border px-2 py-2 text-xs font-semibold ${estilo === e.id ? 'border-primary-500 bg-primary-500 text-white' : 'border-background-200 text-foreground-700'}`}>
              {e.nome}<span className="block text-[11px] font-normal opacity-80">{e.desc}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {['Todos', ...CATEGORIAS_AUDIO].map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${cat === c ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-700'}`}>{c}</button>
        ))}
      </div>
      <ul className="space-y-1.5">
        {lista.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => setTocando(a)} data-testid="audio-item" className="flex w-full items-center gap-3 rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-left">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-lg text-primary-700"><i className={a.icone}></i></span>
              <span className="min-w-0 flex-1"><b className="block text-sm text-foreground-950">{a.nome}</b><span className="text-xs text-foreground-500">{a.categoria} · ~{duracaoAudio(a)} min</span></span>
              <i className="ri-play-circle-fill text-2xl text-primary-500"></i>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
