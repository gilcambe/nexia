import { useRef, useState } from 'react';
import { perguntar } from '@/lib/coachAI';
import { ouvirUmaFrase, temMicrofone } from '@/lib/ouvir';
import { ehVideo, fichaDoJson } from '@/lib/coach/importarFicha';
import type { FichaCoach } from '@/lib/coach/fichaCoach';
import { comIds, fichaDosTextos, MAX_ARQUIVOS, temTexto, textosDe } from '@/lib/migrar/lerFicha';

// Sobe a ficha feita fora do app (PDF, foto ou texto): lê o arquivo, a IA monta a ficha e ela abre no editor.
// Nada é salvo aqui: quem usa o componente mostra a ficha para conferir antes de salvar.
export default function ImportarFicha({ onFicha }: { onFicha: (f: FichaCoach) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [passo, setPasso] = useState('');
  const [erro, setErro] = useState('');

  // Falar o treino (24/12/2026): cada toque no microfone soma uma parte; dá para corrigir o texto antes de montar.
  const [fala, setFala] = useState<string | null>(null);
  const [ouvindo, setOuvindo] = useState(false);
  const falar = async () => { setOuvindo(true); const t = await ouvirUmaFrase(30000).promessa; setOuvindo(false); setFala((f) => [f, t].filter(Boolean).join('\n')); if (!t) setErro('Não ouvi nada. Fale perto do celular e tente de novo.'); else setErro(''); };
  const montarDaFala = async () => {
    setErro(''); setPasso('Montando a ficha…');
    try { const f = fichaDoJson(await perguntar('personal', (fala ?? '').slice(0, 12000), {}, undefined, undefined, 'ficha')); if (f) { onFicha(f); setFala(null); } else setErro('Não encontrei exercícios no que você falou.'); } catch (e) { setErro((e as Error).message); } finally { setPasso(''); }
  };
  // Vários prints da mesma ficha (outro app) viram uma ficha só (24/12/2026).
  const ler = async (arquivos: File[]) => {
    setErro('');
    // Vídeo não é ficha: o coach queria colocar o vídeo num exercício. Explica onde, em vez de "não encontrei exercícios".
    if (arquivos.some(ehVideo)) {
      setErro('Isso é um vídeo. Para colocar vídeo num exercício, toque no exercício da ficha e depois em "Vídeo do exercício" (grave, envie da galeria ou cole um link do YouTube).');
      if (entrada.current) entrada.current.value = '';
      return;
    }
    try {
      const textos = await textosDe(arquivos.slice(0, MAX_ARQUIVOS), setPasso);
      if (!textos.some(temTexto)) { setErro('Não consegui ler esse arquivo. Tente uma foto mais nítida ou o PDF original.'); return; }
      const ficha = await fichaDosTextos(textos.filter(temTexto), setPasso);
      if (!ficha) { setErro('Não encontrei exercícios nesse arquivo.'); return; }
      onFicha(comIds(ficha));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui ler esse arquivo agora. Tente de novo.');
    } finally {
      setPasso('');
      if (entrada.current) entrada.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {/* Sem filtro "accept": Android/iPhone escondem arquivos quando há filtro. */}
      <input ref={entrada} type="file" multiple className="hidden" data-testid="ficha-arquivos" onChange={(e) => { const f = Array.from(e.target.files ?? []); if (f.length) void ler(f); }} />
      <button type="button" disabled={!!passo} onClick={() => entrada.current?.click()} className="w-full rounded-xl border border-dashed border-primary-300 px-4 py-3 text-sm font-semibold text-primary-600 disabled:opacity-60">
        <i className={passo ? 'ri-loader-4-line mr-1 animate-spin' : 'ri-file-upload-line mr-1'}></i>{passo || 'Importar ficha (PDF, prints ou texto)'}
      </button>
      {fala === null ? <button type="button" disabled={!!passo} onClick={() => setFala('')} className="w-full rounded-xl border border-dashed border-primary-300 px-4 py-3 text-sm font-semibold text-primary-600"><i className="ri-mic-line mr-1"></i>Falar ou escrever o treino</button> : (
        <div className="space-y-2 rounded-xl border border-background-200 p-3" data-testid="falar-ficha">
          <textarea value={fala} onChange={(e) => setFala(e.target.value)} rows={4} maxLength={12000} aria-label="Treino falado" placeholder="Ex.: treino A, supino reto 4 de 10, crucifixo 3 de 12..." className="w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2 text-sm font-semibold">{temMicrofone() && <button type="button" disabled={ouvindo} onClick={() => void falar()} className="rounded-lg border border-primary-300 py-2.5 text-primary-700">{ouvindo ? 'Ouvindo...' : 'Falar'}</button>}<button type="button" disabled={!!passo || ouvindo || fala.trim().length < 10} onClick={() => void montarDaFala()} className="rounded-lg bg-primary-500 py-2.5 text-white disabled:opacity-50">Montar ficha</button></div>
        </div>)}
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
    </div>
  );
}
