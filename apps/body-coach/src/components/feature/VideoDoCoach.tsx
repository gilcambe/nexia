import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { chatApi } from '@/lib/chat';
import { papelEContatos, papelSalvo } from '@/lib/papelCoach';
import { buscaNaWeb, demosCoach, ehLinkYoutube } from '@/lib/demosCoach';
import DemoExecucao from './DemoExecucao';
import GravadorVideo from './GravadorVideo';
import BaixarVideo from './BaixarVideo';

// Demonstração do exercício. Se o coach do aluno gravou a própria execução, ela vira a demonstração
// principal (vídeo em loop); a demonstração padrão fica a um toque. O coach grava/troca a dele aqui mesmo.
const cache = demosCoach;

export default function VideoDoCoach({ id, nome, className = '', gravar = true }: { id: string; nome: string; className?: string; gravar?: boolean }) {
  const [papel, setPapel] = useState(papelSalvo());
  const [video, setVideo] = useState<string | null>(cache.get(id) ?? null);
  const [gravando, setGravando] = useState(false);
  const [padrao, setPadrao] = useState(false);
  const [colando, setColando] = useState(false);
  const [link, setLink] = useState('');
  const [erroLink, setErroLink] = useState('');
  const salvarLink = async () => {
    setErroLink('');
    try {
      await chatApi({ acao: 'demo_salvar', exercicio: id, video: link.trim() });
      const r = await chatApi<{ video: string | null }>({ acao: 'demo_ver', exercicio: id });
      cache.set(id, r.video); setVideo(r.video); setPadrao(false); setColando(false); setLink('');
    } catch (e) { setErroLink(e instanceof Error ? e.message : 'Não consegui salvar esse link.'); }
  };

  useEffect(() => {
    let vivo = true;
    setVideo(cache.get(id) ?? null);
    setPadrao(false);
    void papelEContatos().then(async ({ papel: p }) => {
      if (!vivo) return;
      setPapel(p);
      if (p === 'nenhum' || cache.has(id)) return;
      try { const r = await chatApi<{ video: string | null }>({ acao: 'demo_ver', exercicio: id }); cache.set(id, r.video); if (vivo) setVideo(r.video); } catch { /* sem vídeo */ }
    });
    return () => { vivo = false; };
  }, [id]);

  const doCoach = !!video && !padrao;
  return (
    <div className="mt-4">
      {doCoach ? (
        <div className={`relative overflow-hidden bg-black ${className}`}>
          {ehLinkYoutube(video)
            ? <iframe src={`${video}?rel=0&modestbranding=1&playsinline=1`} title={`Vídeo: ${nome}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" data-testid="demo-coach-youtube" />
            : <video src={video as string} autoPlay muted loop playsInline controls controlsList="nodownload" className="h-full w-full object-contain" aria-label={`Execução do coach: ${nome}`} data-testid="demo-coach-video" />}
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-primary-500 px-2 py-1 text-xs font-semibold text-white">
            <i className="ri-user-star-fill mr-1"></i>{papel === 'coach' ? 'Sua execução (seus alunos veem)' : 'Execução do seu coach'}
          </span>
        </div>
      ) : (
        <DemoExecucao id={id} nome={nome} className={className} />
      )}
      {video && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => setPadrao((v) => !v)} className="text-xs font-medium text-foreground-500 underline">
          {padrao ? (papel === 'coach' ? 'Ver a minha execução' : 'Ver a execução do meu coach') : 'Ver demonstração padrão'}
        </button>
        {!ehLinkYoutube(video) && <BaixarVideo video={video} nome={nome} />}
        </div>
      )}
      {papel === 'coach' && gravar && (
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-primary-200 bg-primary-50 p-3">
          <i className="ri-video-add-line text-2xl text-primary-600"></i>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground-900">{video ? 'Seus alunos veem a sua execução' : 'Mostre aos alunos como você faz'}</p>
            <p className="text-xs text-foreground-500">Grave até 10 s. Vira a demonstração deste exercício para todos os seus alunos. <Link to="/coach/demonstracoes" className="font-semibold text-primary-600 underline">Todas</Link></p>
          </div>
          <button type="button" onClick={() => setGravando(true)} className="shrink-0 rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white" data-testid="demo-coach-gravar">{video ? 'Regravar' : 'Gravar'}</button>
        </div>
      )}
      {papel === 'coach' && gravar && (
        <div className="mt-2 rounded-xl border border-background-200 p-3" data-testid="demo-coach-web">
          <p className="text-xs text-foreground-600">Achou um bom vídeo na internet? Use o do YouTube.</p>
          <div className="mt-2 flex gap-2">
            <a href={buscaNaWeb(nome)} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-lg border border-primary-300 px-3 py-2 text-center text-xs font-semibold text-primary-700" data-testid="demo-buscar-web"><i className="ri-youtube-line mr-1"></i>Buscar vídeo na internet</a>
            <button type="button" onClick={() => setColando((v) => !v)} className="flex-1 rounded-lg border border-primary-300 px-3 py-2 text-xs font-semibold text-primary-700" data-testid="demo-colar-link"><i className="ri-link mr-1"></i>Colar link</button>
          </div>
          {colando && (
            <div className="mt-2 flex gap-2">
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/..." inputMode="url" aria-label="Link do vídeo do YouTube" className="min-w-0 flex-1 rounded-lg border border-background-200 bg-background-50 px-2.5 py-2 text-sm" data-testid="demo-link" />
              <button type="button" disabled={!link.trim()} onClick={() => void salvarLink()} className="rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50" data-testid="demo-link-salvar">Salvar</button>
            </div>
          )}
          {erroLink && <p role="alert" className="mt-1 text-xs text-red-600">{erroLink}</p>}
        </div>
      )}
      {gravando && (
        <GravadorVideo
          titulo={`Sua execução: ${nome}`}
          onFechar={() => setGravando(false)}
          onEnviar={async (v) => { await chatApi({ acao: 'demo_salvar', exercicio: id, video: v }); cache.set(id, v); setVideo(v); setPadrao(false); }}
        />
      )}
    </div>
  );
}
