import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { chatApi } from '@/lib/chat';
import { papelEContatos, papelSalvo } from '@/lib/papelCoach';
import { buscaNaWeb, demosCoach, ehLinkYoutube } from '@/lib/demosCoach';
import DemoExecucao from './DemoExecucao';
import GravadorVideo from './GravadorVideo';
import BaixarVideo from './BaixarVideo';
import { videoLivre, CREDITO_VIDEOS_LIVRES } from '@/lib/videosLivres';
import { ehFoto, fotoReduzida, listarMeus } from '@/lib/meusExercicios';

type Padrao = { video: string; titulo?: string; canal?: string } | null;
type Sugestao = { id: string; titulo: string; canal: string; video: string; thumb: string };
// Vídeo padrão que o robô achou no YouTube (vale para todos os coaches), guardado durante a sessão.
const padroes = new Map<string, Padrao>();

// Demonstração padrão: 1) vídeo livre (domínio público); 2) vídeo que o robô achou no YouTube; 3) fotos.
function DemoPadrao({ id, nome, className, yt }: { id: string; nome: string; className: string; yt: Padrao }) {
  const livre = videoLivre(id);
  if (livre) {
    return (
      <div className={`relative overflow-hidden bg-black ${className}`}>
        <video src={livre} autoPlay muted loop playsInline className="h-full w-full object-contain" aria-label={`Demonstração: ${nome}`} data-testid="demo-livre" />
        <span className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-white/70">{CREDITO_VIDEOS_LIVRES}</span>
      </div>
    );
  }
  if (yt && ehLinkYoutube(yt.video)) {
    return (
      <div className={`relative overflow-hidden bg-black ${className}`}>
        <iframe src={`${yt.video}?rel=0&modestbranding=1&playsinline=1`} title={`Vídeo: ${nome}`} allow="encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" data-testid="demo-padrao-youtube" />
      </div>
    );
  }
  return (<>
    <DemoExecucao id={id} nome={nome} className={className} />
    <a href={buscaNaWeb(nome)} target="_blank" rel="noopener noreferrer" className="mt-1.5 flex items-center justify-center gap-1 rounded-lg border border-primary-300 px-3 py-2 text-xs font-semibold text-primary-700" data-testid="demo-ver-youtube"><i className="ri-youtube-line"></i>Ver vídeo da execução no YouTube</a>
  </>);
}

// Demonstração do exercício. Se o coach do aluno gravou a própria execução, ela vira a demonstração
// principal (vídeo em loop); a demonstração padrão fica a um toque. O coach grava/troca a dele aqui mesmo.
const cache = demosCoach;

export default function VideoDoCoach({ id, nome, className = '', gravar = true }: { id: string; nome: string; className?: string; gravar?: boolean }) {
  const [papel, setPapel] = useState(papelSalvo());
  const [video, setVideo] = useState<string | null>(cache.get(id) ?? null);
  const [gravando, setGravando] = useState(false);
  const [arquivo, setArquivo] = useState<File | undefined>();
  const [padrao, setPadrao] = useState(false);
  const [colando, setColando] = useState(false);
  const [link, setLink] = useState('');
  const [erroLink, setErroLink] = useState('');
  const [yt, setYt] = useState<Padrao>(padroes.get(id) ?? null);
  const [sugestoes, setSugestoes] = useState<Sugestao[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [erroRobo, setErroRobo] = useState('');
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  // Exercício criado pelo coach: a dica de execução dele aparece para o aluno junto do vídeo/foto.
  const [dica, setDica] = useState('');
  useEffect(() => {
    let vivo = true;
    setDica('');
    if (id.startsWith('livre-')) void listarMeus().then((l) => { if (vivo) setDica(l.find((e) => e.id === id)?.dica ?? ''); });
    return () => { vivo = false; };
  }, [id]);
  // Foto em vez de vídeo: reduz no aparelho e já vira a demonstração do exercício para os alunos.
  const mandarFoto = async (f: File) => {
    setEnviandoFoto(true); setErroLink('');
    try {
      const foto = await fotoReduzida(f);
      await chatApi({ acao: 'demo_salvar', exercicio: id, video: foto });
      cache.set(id, foto); setVideo(foto); setPadrao(false);
    } catch (e) { setErroLink(e instanceof Error ? e.message : 'Não consegui enviar a foto.'); }
    finally { setEnviandoFoto(false); }
  };
  const apagarMeu = async () => {
    if (!window.confirm(`Apagar o seu vídeo de "${nome}"? Seus alunos voltam a ver a demonstração padrão.`)) return;
    try { await chatApi({ acao: 'demo_apagar', exercicio: id }); cache.set(id, null); setVideo(null); setPadrao(false); }
    catch (e) { setErroLink(e instanceof Error ? e.message : 'Não consegui apagar agora.'); }
  };
  const acharSozinho = async () => {
    setBuscando(true); setErroRobo(''); setSugestoes(null);
    try {
      const r = await chatApi<{ itens: Sugestao[]; erro?: string }>({ acao: 'video_sugerir', exercicio: id, nome });
      setSugestoes(r.itens);
      if (!r.itens.length) setErroRobo(r.erro || 'Não achei vídeo para este exercício. Tente "Buscar vídeo na internet".');
    } catch (e) { setErroRobo(e instanceof Error ? e.message : 'O robô não conseguiu buscar agora.'); }
    finally { setBuscando(false); }
  };
  const usarSugestao = async (s: Sugestao) => {
    setErroRobo('');
    try {
      await chatApi({ acao: 'demo_salvar', exercicio: id, video: `https://youtu.be/${s.id}` });
      cache.set(id, s.video); setVideo(s.video); setPadrao(false); setSugestoes(null);
    } catch (e) { setErroRobo(e instanceof Error ? e.message : 'Não consegui salvar esse vídeo.'); }
  };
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
    setYt(padroes.get(id) ?? null);
    setSugestoes(null);
    void papelEContatos().then(async ({ papel: p }) => {
      if (!vivo) return;
      setPapel(p);
      if ((cache.has(id) && (cache.get(id) || padroes.has(id) || videoLivre(id)))) return;
      try {
        // Sem vídeo livre, o servidor já pede ao robô o vídeo padrão do YouTube (pelo nome do exercício).
        const r = await chatApi<{ video: string | null; padrao?: Padrao }>({ acao: 'demo_ver', exercicio: id, nome: videoLivre(id) ? '' : nome });
        cache.set(id, r.video); padroes.set(id, r.padrao ?? null);
        if (vivo) { setVideo(r.video); setYt(r.padrao ?? null); }
      } catch { /* sem vídeo */ }
    });
    return () => { vivo = false; };
  }, [id, nome]);

  const doCoach = !!video && !padrao;
  return (
    <div className="mt-4">
      {doCoach ? (
        <div className={`relative overflow-hidden bg-black ${className}`}>
          {ehFoto(video)
            ? <img src={video} alt={`Execução: ${nome}`} className="h-full w-full object-contain" data-testid="demo-coach-foto" />
            : ehLinkYoutube(video)
            ? <iframe src={`${video}?rel=0&modestbranding=1&playsinline=1`} title={`Vídeo: ${nome}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" data-testid="demo-coach-youtube" />
            : <video src={video as string} autoPlay muted loop playsInline controls controlsList="nodownload" className="h-full w-full object-contain" aria-label={`Execução do coach: ${nome}`} data-testid="demo-coach-video" />}
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-primary-500 px-2 py-1 text-xs font-semibold text-white">
            <i className="ri-user-star-fill mr-1"></i>{papel === 'coach' ? 'Sua execução (seus alunos veem)' : 'Execução do seu coach'}
          </span>
        </div>
      ) : (
        <DemoPadrao id={id} nome={nome} className={className} yt={yt} />
      )}
      {dica && <p className="mt-1.5 rounded-lg bg-background-100 px-3 py-2 text-xs text-foreground-700" data-testid="demo-dica"><i className="ri-lightbulb-line mr-1 text-primary-500"></i>{dica}</p>}
      {video && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => setPadrao((v) => !v)} className="text-xs font-medium text-foreground-500 underline">
          {padrao ? (papel === 'coach' ? 'Ver a minha execução' : 'Ver a execução do meu coach') : 'Ver demonstração padrão'}
        </button>
        {!ehLinkYoutube(video) && !ehFoto(video) && <BaixarVideo video={video} nome={nome} />}
        {papel === 'coach' && gravar && (
          <button type="button" onClick={() => void apagarMeu()} className="text-xs font-semibold text-red-600" data-testid="demo-coach-apagar"><i className="ri-delete-bin-line mr-1"></i>{ehFoto(video) ? 'Apagar minha foto' : 'Apagar meu vídeo'}</button>
        )}
        </div>
      )}
      {papel === 'coach' && gravar && (
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-primary-200 bg-primary-50 p-3">
          <i className="ri-video-add-line text-2xl text-primary-600"></i>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground-900">{video ? 'Seus alunos veem a sua execução' : 'Mostre aos alunos como você faz'}</p>
            <p className="text-xs text-foreground-500">Grave agora ou escolha um vídeo (usamos até 10 s) ou uma foto do celular/PC. Vira a demonstração deste exercício para todos os seus alunos. <Link to="/coach/demonstracoes" className="font-semibold text-primary-600 underline">Todas</Link></p>
          </div>
        </div>
      )}
      {papel === 'coach' && gravar && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { setArquivo(undefined); setGravando(true); }} className="rounded-lg bg-primary-500 px-3 py-2.5 text-xs font-semibold text-white" data-testid="demo-coach-gravar"><i className="ri-camera-line mr-1"></i>{video ? 'Gravar de novo' : 'Gravar agora'}</button>
          <label className="cursor-pointer rounded-lg border border-primary-300 px-3 py-2.5 text-center text-xs font-semibold text-primary-700" data-testid="demo-coach-arquivo">
            <i className="ri-folder-video-line mr-1"></i>{enviandoFoto ? 'Enviando foto…' : 'Vídeo ou foto do celular / PC'}
            <input type="file" accept="video/*,image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (/^image\//.test(f.type)) void mandarFoto(f); else { setArquivo(f); setGravando(true); } }} data-testid="demo-coach-arquivo-entrada" />
          </label>
        </div>
      )}
      {papel === 'coach' && gravar && (
        <div className="mt-2 rounded-xl border border-background-200 p-3" data-testid="demo-coach-web">
          <button type="button" disabled={buscando} onClick={() => void acharSozinho()} className="w-full rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60" data-testid="demo-robo">
            <i className="ri-robot-2-line mr-1"></i>{buscando ? 'Procurando vídeos…' : 'Robô: achar vídeo sozinho'}
          </button>
          {erroRobo && <p role="alert" className="mt-1 text-xs text-red-600" data-testid="demo-robo-erro">{erroRobo}</p>}
          {sugestoes && sugestoes.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-2" data-testid="demo-robo-opcoes">
              {sugestoes.map((s) => (
                <button key={s.id} type="button" onClick={() => void usarSugestao(s)} className="overflow-hidden rounded-lg border border-background-200 text-left" data-testid="demo-robo-opcao">
                  <img src={s.thumb} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  <span className="line-clamp-2 px-1.5 pt-1 text-[11px] text-foreground-800">{s.titulo}</span>
                  <span className="block px-1.5 pb-1 text-[10px] font-semibold text-primary-600">Usar este</span>
                </button>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-foreground-600">Ou escolha você mesmo um vídeo do YouTube.</p>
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
          arquivoInicial={arquivo}
          onFechar={() => { setGravando(false); setArquivo(undefined); }}
          onEnviar={async (v) => { await chatApi({ acao: 'demo_salvar', exercicio: id, video: v }); cache.set(id, v); setVideo(v); setPadrao(false); }}
        />
      )}
    </div>
  );
}
