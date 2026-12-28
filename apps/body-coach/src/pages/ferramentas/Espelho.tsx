import { useEffect, useRef, useState } from 'react';
import AvatarAnimado from '@/components/feature/AvatarAnimado';
import { perguntar } from '@/lib/coachAI';
import { ouvirUmaFrase, temMicrofone } from '@/lib/ouvir';
import { useWakeLock } from '@/lib/useWakeLock';
import { EXERCICIOS_CAMERA, anguloDoExercicio, estadoInicial, passo, type P } from '@/lib/ferramentas/contadorReps';
import { Falador, checarForma, FALHAS, notaDaRep } from '@/lib/ferramentas/formaExercicio';
import { detectorVideo } from '@/lib/ferramentas/poseVideo';
import { falar } from '@/lib/ferramentas/vozCoach';
import type { Movimento } from '@/lib/avatar/movimentos';

const MOV: Record<string, Movimento> = { agachamento: 'agachamento', rosca: 'rosca', desenvolvimento: 'desenvolvimento', afundo: 'afundo', flexao: 'flexao' };
const LIG: [number, number][] = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
// Espelho inteligente (25/12/2026): você e o avatar lado a lado, correção na hora e um treinador que responde em voz alta
// olhando a sua postura. A imagem fica no aparelho; para a pergunta vai só o texto (exercício, repetições e falhas).
export default function Espelho() {
  const [ex, setEx] = useState(EXERCICIOS_CAMERA[0]); const [fase, setFase] = useState<'parado' | 'abrindo' | 'vendo'>('parado'); const [reps, setReps] = useState(0); const [nota, setNota] = useState<number | null>(null); const [dica, setDica] = useState(''); const [fala, setFala] = useState<{ p: string; r: string } | null>(null); const [ouvindo, setOuvindo] = useState(false); const [erro, setErro] = useState('');
  const v = useRef<HTMLVideoElement>(null); const k = useRef<HTMLCanvasElement>(null); const palco = useRef<HTMLDivElement>(null); const s = useRef<MediaStream | null>(null); const id = useRef(0); const mem = useRef({ falhas: new Map<string, number>(), ang: null as number | null, visivel: false, reps: 0, parciais: 0 });
  useWakeLock(fase === 'vendo'); const parar = () => { cancelAnimationFrame(id.current); s.current?.getTracks().forEach((t) => t.stop()); s.current = null; if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); setFase('parado'); }; useEffect(() => () => { cancelAnimationFrame(id.current); s.current?.getTracks().forEach((t) => t.stop()); }, []);
  const comecar = async () => {
    setErro(''); setFala(null); setReps(0); setNota(null); setFase('abrindo');
    try {
      const [st, det] = await Promise.all([navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 } }, audio: false }), detectorVideo()]); s.current = st; const vd = v.current!; vd.srcObject = st; await vd.play(); setFase('vendo'); void palco.current?.requestFullscreen?.().catch(() => undefined);
      let e = estadoInicial(); const falador = new Falador(); let rep = new Set<string>(); mem.current = { falhas: new Map(), ang: null, visivel: false, reps: 0, parciais: 0 }; falar(`${ex.nome}. Faça junto com o avatar.`, true); let ult = -1;
      const laco = () => {
        if (!s.current) return; const t = performance.now();
        if (vd.readyState >= 2 && vd.currentTime !== ult) { ult = vd.currentTime; const pts = det.detectForVideo(vd, t).landmarks?.[0] as P[] | undefined; const c = k.current; const x = c?.getContext('2d'); let ruins = false;
          if (pts) { const a = anguloDoExercicio(ex, pts); mem.current.ang = a; mem.current.visivel = a != null; if (a != null) { const n = passo(e, a, ex); const f = e.fase === 'cima' ? [] : checarForma(ex.id, pts, n.fase === 'baixo' || a < (ex.parcial + ex.flexionado) / 2); ruins = f.length > 0; const d = falador.quadro(f, t); for (const i of falador.confirmadas()) rep.add(i); const fechou = n.reps !== e.reps || n.parciais !== e.parciais; if (fechou) { if (n.parciais !== e.parciais) rep.add('curta'); const no = notaDaRep(rep); setNota(no); rep.forEach((i) => mem.current.falhas.set(i, (mem.current.falhas.get(i) ?? 0) + 1)); rep = new Set(); falar(n.reps !== e.reps ? String(n.reps) : 'Desça mais', true); setReps(n.reps); mem.current.reps = n.reps; mem.current.parciais = n.parciais; } else if (d) { falar(d.frase, true); setDica(d.frase); setTimeout(() => setDica(''), 2500); } e = n; } } else mem.current.visivel = false;
          if (c && x) { c.width = vd.videoWidth; c.height = vd.videoHeight; if (pts) { x.lineWidth = Math.max(5, c.width / 90); x.lineCap = 'round'; x.strokeStyle = ruins ? '#ef4444' : '#22c55e'; x.shadowColor = x.strokeStyle; x.shadowBlur = 14; for (const [a, b] of LIG) if ((pts[a].visibility ?? 1) > 0.4 && (pts[b].visibility ?? 1) > 0.4) { x.beginPath(); x.moveTo(pts[a].x * c.width, pts[a].y * c.height); x.lineTo(pts[b].x * c.width, pts[b].y * c.height); x.stroke(); } } } }
        id.current = requestAnimationFrame(laco);
      }; laco();
    } catch (er) { parar(); setErro((er as Error).name === 'NotAllowedError' ? 'Permita a câmera para usar o espelho.' : 'Não consegui abrir a câmera ou o detector. Confira a internet na primeira vez.'); }
  };
  const conversar = async () => {
    if (ouvindo) return; setOuvindo(true); speechSynthesis?.cancel(); const p = await ouvirUmaFrase(7000).promessa.catch(() => ''); setOuvindo(false); if (!p) { setFala({ p: '', r: 'Não ouvi. Toque e pergunte de novo.' }); return; } setFala({ p, r: 'Pensando…' });
    const m = mem.current; const fs = [...m.falhas].sort((a, b) => b[1] - a[1]).map(([i, n]) => `${FALHAS[i]?.frase ?? 'movimento curto'} (${n}x)`).join('; ');
    try { const r = await perguntar('personal', `Estou fazendo ${ex.nome} na frente da câmera e te pergunto em voz alta: "${p}". O que a câmera mediu: ${m.visivel ? 'corpo visível' : 'corpo fora da tela'}, ${m.reps} repetições completas, ${m.parciais} curtas, falhas: ${fs || 'nenhuma'}. Responda em no máximo 2 frases curtas, em português simples, para ser falado. Use só o que foi medido; se não der para saber, diga.`, {}); const t = r.replace(/[*_#]/g, '').slice(0, 320); setFala({ p, r: t }); falar(t, true); } catch (e) { setFala({ p, r: (e as Error).message }); }
  };
  return <div className="space-y-3" data-testid="espelho">{erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
    {fase === 'parado' && <div className="flex gap-1.5 overflow-x-auto pb-1">{EXERCICIOS_CAMERA.filter((e) => MOV[e.id]).map((e) => <button key={e.id} type="button" aria-pressed={ex.id === e.id} onClick={() => setEx(e)} className={`shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${ex.id === e.id ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-800'}`}>{e.nome}</button>)}</div>}
    <div ref={palco} className="relative overflow-hidden rounded-2xl bg-black" style={{ height: fase === 'vendo' ? 'min(76vh, 680px)' : 'min(54vh, 520px)' }}><video ref={v} playsInline muted className="absolute inset-0 h-full w-full -scale-x-100 object-cover" /><canvas ref={k} className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
      <div className={fase === 'vendo' ? 'absolute bottom-3 right-3 w-[36%] max-w-[260px]' : 'absolute inset-0'}><AvatarAnimado movimento={MOV[ex.id]} velocidade={0.9} className={fase === 'vendo' ? 'aspect-[3/4] border-2 border-white/30' : 'h-full'} /></div>
      {fase === 'vendo' && <><div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-4 text-white [text-shadow:0_2px_8px_#000]"><b className="font-heading text-7xl leading-none">{reps}</b>{nota != null && <span className="text-right text-sm">última<b className="block font-heading text-4xl">{nota}</b></span>}</div>{dica && <p className="absolute inset-x-4 top-28 rounded-2xl bg-red-600 px-4 py-3 text-center text-xl font-extrabold text-white">{dica}</p>}{fala && <p className="absolute bottom-20 left-3 w-[54%] rounded-2xl bg-black/75 px-3 py-2 text-sm text-white" aria-live="polite">{fala.p && <span className="block text-white/60">“{fala.p}”</span>}{fala.r}</p>}<div className="absolute bottom-3 left-3 flex gap-2">{temMicrofone() && <button type="button" onClick={() => void conversar()} className={`rounded-full px-4 py-3 text-sm font-bold text-white ${ouvindo ? 'animate-pulse bg-red-600' : 'bg-primary-500'}`}><i className="ri-mic-line mr-1"></i>{ouvindo ? 'Ouvindo…' : 'Perguntar'}</button>}<button type="button" onClick={parar} aria-label="Fechar o espelho" className="rounded-full bg-white/20 px-4 py-3 text-sm font-bold text-white"><i className="ri-close-line"></i></button></div></>}
      {fase !== 'vendo' && <button type="button" disabled={fase === 'abrindo'} onClick={() => void comecar()} className="absolute inset-x-4 bottom-4 rounded-xl bg-primary-500 py-3.5 text-base font-bold text-white disabled:opacity-70">{fase === 'abrindo' ? 'Abrindo a câmera…' : 'Abrir o espelho'}</button>}</div>
    <p className="px-1 text-sm text-foreground-700">Para ver na TV, use “Transmitir” ou “Espelhar tela” do celular. Verde é postura boa, vermelho é para corrigir. Toque em Perguntar e fale, por exemplo: “tá certo assim?”.</p></div>;
}
