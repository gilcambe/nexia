// Player da TV no cardio, fixo no AppShell: continua tocando enquanto o aluno navega pelo app.
// Dois jeitos (o aluno escolhe): "Dividir tela" (vídeo no topo, o app embaixo) e "Mini janela"
// (canto da tela, por cima do app). Trocar de jeito não reinicia o vídeo: é o mesmo elemento.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { fecharTv, modoTv, useTv, videoAoVivo } from '@/lib/tvPlayer';
import type { CanalAoVivo } from '@/lib/tvGratis';

function VideoHls({ canal, onErro, videoRef }: { canal: CanalAoVivo; onErro: (m: string) => void; videoRef: RefObject<HTMLVideoElement | null> }) {
  useEffect(() => {
    const v = videoRef.current;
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
  }, [canal, onErro, videoRef]);
  return <video ref={videoRef} controls playsInline autoPlay className="aspect-video h-full w-full bg-black" data-testid="tv-video" />;
}

// Canal oficial do YouTube: pede ao servidor o vídeo da transmissão de agora e toca ele.
function VideoYoutube({ canal, nome, site }: { canal: string; nome: string; site?: string }) {
  const [estado, setEstado] = useState<{ id: string; aoVivo: boolean } | 'carregando' | 'erro'>('carregando');
  useEffect(() => {
    let vivo = true;
    setEstado('carregando');
    videoAoVivo(canal).then((r) => { if (vivo) setEstado({ id: r.videoId, aoVivo: r.aoVivo }); }).catch(() => { if (vivo) setEstado('erro'); });
    return () => { vivo = false; };
  }, [canal]);
  const aviso = (t: string) => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black p-3 text-center text-xs text-white/80" data-testid="tv-aviso">
      <span>{t}</span>
      {site && <a href={site} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-white/15 px-3 py-1.5 font-semibold text-white">Abrir no canal</a>}
    </div>
  );
  if (estado === 'carregando') return aviso('Procurando a transmissão…');
  if (estado === 'erro') return aviso('Não deu para abrir agora. Confira a internet.');
  if (!estado.id || !estado.aoVivo) return aviso(`${nome} não está ao vivo agora. Tente outro canal.`);
  return <iframe title={nome} src={`https://www.youtube.com/embed/${estado.id}?autoplay=1&playsinline=1`} referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full bg-black" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen data-testid="tv-iframe" />;
}

export default function MiniTv() {
  const { tocando, modo } = useTv();
  const [erro, setErro] = useState('');
  const caixa = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const topo = modo === 'topo';
  const chave = tocando ? (tocando.tipo === 'hls' ? tocando.canal.id : tocando.id) : '';

  useEffect(() => { setErro(''); }, [chave]);

  // Dividir tela: o app desce a altura do vídeo (cabeçalho e conteúdo ficam embaixo dele).
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    const el = caixa.current;
    if (!tocando || !topo || !el) { raiz.style.removeProperty('--tv-h'); document.body.style.paddingTop = ''; return; }
    const medir = () => { const h = `${el.offsetHeight}px`; raiz.style.setProperty('--tv-h', h); document.body.style.paddingTop = h; };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => { ro.disconnect(); raiz.style.removeProperty('--tv-h'); document.body.style.paddingTop = ''; };
  }, [tocando, topo]);

  if (!tocando) return null;
  const nome = tocando.tipo === 'hls' ? tocando.canal.nome : tocando.nome;
  const site = tocando.tipo === 'hls' ? tocando.canal.site : tocando.site;

  const flutuar = async () => {
    const v = video.current;
    try { if (v && document.pictureInPictureEnabled) await v.requestPictureInPicture(); else setErro('Este aparelho não tem janela flutuante.'); }
    catch { setErro('Toque no play antes de abrir a janela flutuante.'); }
  };
  const botao = 'flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-white/90 hover:bg-white/10';

  return (
    <div ref={caixa} data-testid="mini-tv" data-modo={modo}
      className={topo
        ? 'fixed inset-x-0 top-0 z-[45] bg-black pt-[env(safe-area-inset-top)] shadow-lg lg:left-60'
        : 'fixed bottom-[calc(92px+env(safe-area-inset-bottom))] right-3 z-[45] w-[56vw] max-w-[340px] overflow-hidden rounded-2xl bg-black shadow-2xl shadow-black/60 ring-1 ring-white/15 lg:bottom-24 lg:right-6'}>
      <div className={topo ? 'mx-auto max-w-3xl' : ''}>
        <div className={topo ? 'mx-auto aspect-video max-h-[42vh] w-full' : 'aspect-video w-full'}>
          {tocando.tipo === 'hls'
            ? <VideoHls canal={tocando.canal} onErro={setErro} videoRef={video} />
            : tocando.tipo === 'youtube'
            ? <VideoYoutube key={tocando.id} canal={tocando.canal} nome={tocando.nome} site={tocando.site} />
            : <iframe key={tocando.id} title={nome} src={tocando.src} className="h-full w-full bg-black" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen data-testid="tv-iframe" />}
        </div>
        <div className="flex items-center gap-0.5 bg-black/90 px-1.5 py-1">
          <span className="min-w-0 flex-1 truncate px-1 text-[11px] font-semibold text-white" data-testid="tv-nome"><i className="ri-tv-2-line mr-1 text-primary-400"></i>{nome}</span>
          {topo
            ? <button type="button" onClick={() => modoTv('mini')} className={botao} data-testid="tv-mini" aria-label="Diminuir para mini janela"><i className="ri-picture-in-picture-exit-line text-sm"></i>{'Mini'}</button>
            : <button type="button" onClick={() => modoTv('topo')} className={botao} data-testid="tv-topo" aria-label="Dividir a tela com a TV no topo"><i className="ri-layout-top-2-line text-sm"></i>{'Dividir'}</button>}
          {tocando.tipo === 'hls' && <button type="button" onClick={() => void flutuar()} className={botao} aria-label="Janela flutuante fora do app" data-testid="tv-pip"><i className="ri-picture-in-picture-2-line text-sm"></i></button>}
          {site && <a href={site} target="_blank" rel="noopener noreferrer" className={botao} aria-label="Site oficial"><i className="ri-external-link-line text-sm"></i></a>}
          <button type="button" onClick={fecharTv} className={botao} data-testid="tv-fechar" aria-label="Fechar a TV"><i className="ri-close-line text-base"></i></button>
        </div>
        {erro && <p role="alert" className="bg-black px-2 pb-1.5 text-[11px] text-red-300">{erro}</p>}
      </div>
    </div>
  );
}
