// TV no cardio (21/12/2026): assistir TV grátis e legal enquanto faz esteira, bike ou elíptico.
// Ao vivo (emissoras públicas), TV Senado no YouTube, filmes em domínio público e atalhos para Pluto TV etc.
// Mandar para a TV: botão de transmitir do próprio vídeo (Chromecast / AirPlay). Bluetooth não leva vídeo.
// Janela flutuante (picture-in-picture): o vídeo fica por cima enquanto a pessoa usa o cronômetro do treino.
import { useEffect, useRef, useState } from 'react';
import { AO_VIVO, FILMES, SERVICOS, YOUTUBE, type CanalAoVivo } from '@/lib/tvGratis';

type Tocando = { tipo: 'hls'; canal: CanalAoVivo } | { tipo: 'iframe'; nome: string; src: string } | null;

function PlayerHls({ canal, onErro }: { canal: CanalAoVivo; onErro: (m: string) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    let destruir: (() => void) | undefined;
    let vivo = true;
    // iPhone e alguns Android tocam HLS sozinhos; nos outros, usa o hls.js (Apache-2.0), carregado só aqui.
    if (v.canPlayType('application/vnd.apple.mpegurl')) {
      v.src = canal.hls;
      void v.play().catch(() => undefined);
    } else {
      void import('hls.js').then(({ default: Hls }) => {
        if (!vivo) return;
        if (!Hls.isSupported()) { onErro('Este aparelho não toca TV ao vivo aqui. Use o site oficial.'); return; }
        const hls = new Hls({ lowLatencyMode: false });
        hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) onErro(`${canal.nome} está fora do ar agora. Tente outro canal.`); });
        hls.loadSource(canal.hls);
        hls.attachMedia(v);
        void v.play().catch(() => undefined);
        destruir = () => hls.destroy();
      }).catch(() => onErro('Não deu para abrir o player. Confira a internet.'));
    }
    return () => { vivo = false; destruir?.(); v.removeAttribute('src'); v.load(); };
  }, [canal, onErro]);

  const flutuar = async () => {
    const v = ref.current;
    try { if (v && document.pictureInPictureEnabled) await v.requestPictureInPicture(); else onErro('Este aparelho não tem janela flutuante.'); }
    catch { onErro('Toque no play antes de abrir a janela flutuante.'); }
  };
  return (
    <div>
      <video ref={ref} controls playsInline autoPlay className="aspect-video w-full rounded-xl bg-black" data-testid="tv-video" />
      <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
        <button type="button" onClick={() => void flutuar()} className="rounded-lg bg-primary-500 px-3 py-2 text-white"><i className="ri-picture-in-picture-2-line mr-1"></i>Janela flutuante</button>
        <a href={canal.site} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-background-200 px-3 py-2 text-foreground-700">Site oficial</a>
      </div>
    </div>
  );
}

export default function TvCardio() {
  const [tocando, setTocando] = useState<Tocando>(null);
  const [erro, setErro] = useState('');
  const abrir = (t: Tocando) => { setErro(''); setTocando(t); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const item = 'flex w-full items-center gap-3 rounded-xl border border-background-200 bg-background-50 p-3 text-left';

  return (
    <div className="space-y-4" data-testid="tv-cardio">
      <div>
        <h2 className="font-heading text-lg font-bold text-foreground-950">TV no cardio</h2>
        <p className="text-sm text-foreground-600">Assista enquanto faz esteira, bike ou elíptico. Tudo grátis e liberado pelas emissoras.</p>
      </div>

      {tocando && (
        <div className="rounded-2xl border border-primary-200 bg-primary-50 p-3" data-testid="tv-tocando">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground-950">{tocando.tipo === 'hls' ? tocando.canal.nome : tocando.nome}</p>
            <button type="button" onClick={() => setTocando(null)} className="text-xs font-semibold text-foreground-600"><i className="ri-close-line mr-0.5"></i>Fechar</button>
          </div>
          {tocando.tipo === 'hls'
            ? <PlayerHls canal={tocando.canal} onErro={setErro} />
            : <iframe title={tocando.nome} src={tocando.src} className="aspect-video w-full rounded-xl bg-black" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />}
          {erro && <p role="alert" className="mt-2 text-xs text-red-600">{erro}</p>}
          <p className="mt-2 text-xs text-foreground-500"><i className="ri-cast-line mr-1"></i>Para ver na TV ou na tela da esteira: toque no botão de transmitir do vídeo (Chromecast, Google TV ou AirPlay). Bluetooth não leva imagem.</p>
        </div>
      )}

      <section>
        <h3 className="mb-2 text-sm font-bold text-foreground-800"><i className="ri-broadcast-line mr-1 text-red-500"></i>Ao vivo</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {AO_VIVO.map((c) => (
            <button key={c.id} type="button" data-testid={`canal-${c.id}`} onClick={() => abrir({ tipo: 'hls', canal: c })} className={item}>
              <i className="ri-live-line text-xl text-red-500"></i>
              <span><span className="block text-sm font-semibold text-foreground-950">{c.nome}</span><span className="block text-xs text-foreground-500">{c.desc}</span></span>
            </button>
          ))}
          {YOUTUBE.map((c) => (
            <button key={c.id} type="button" data-testid={`canal-${c.id}`} onClick={() => abrir({ tipo: 'iframe', nome: c.nome, src: `https://www.youtube.com/embed/live_stream?channel=${c.canal}&autoplay=1&playsinline=1` })} className={item}>
              <i className="ri-youtube-line text-xl text-red-500"></i>
              <span><span className="block text-sm font-semibold text-foreground-950">{c.nome}</span><span className="block text-xs text-foreground-500">{c.desc}</span></span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-foreground-800"><i className="ri-film-line mr-1 text-primary-600"></i>Filmes clássicos grátis</h3>
        <p className="mb-2 text-xs text-foreground-500">Filmes antigos em domínio público. Os mudos são ótimos para a esteira: não precisa de som.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {FILMES.map((f) => (
            <button key={f.id} type="button" data-testid={`filme-${f.id}`} onClick={() => abrir({ tipo: 'iframe', nome: f.nome, src: `https://archive.org/embed/${f.arquivo}` })} className={item}>
              <i className="ri-movie-line text-xl text-primary-600"></i>
              <span><span className="block text-sm font-semibold text-foreground-950">{f.nome} <span className="font-normal text-foreground-500">({f.ano})</span></span><span className="block text-xs text-foreground-500">{f.desc}</span></span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-foreground-800"><i className="ri-external-link-line mr-1"></i>Mais TV e filmes grátis</h3>
        <p className="mb-2 text-xs text-foreground-500">Abrem no site ou app de cada serviço (são grátis, com anúncios).</p>
        <div className="grid grid-cols-2 gap-2">
          {SERVICOS.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-background-200 bg-background-50 p-3">
              <i className={`${s.icone} text-lg text-primary-600`}></i>
              <span className="mt-1 block text-sm font-semibold text-foreground-950">{s.nome}</span>
              <span className="block text-xs text-foreground-500">{s.desc}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
