import { useEffect, useRef, useState } from 'react';
import { desenharDivulgar, itemDoDia, textoDoPost, type ItemDivulgar } from '@/lib/coach/divulgar';
import { compartilharArquivo, type Formato } from '@/lib/postInstagram';

// Divulgar hoje: arte e texto prontos, um programa por dia. Para o coach, os dele; para o dono, os de todos.
export default function Divulgar({ itens }: { itens: ItemDivulgar[] }) {
  const [pulo, setPulo] = useState(0);
  const [formato, setFormato] = useState<Formato>('story');
  const [msg, setMsg] = useState('');
  const [pronta, setPronta] = useState(false);
  const [hoje] = useState(() => new Date());
  const tela = useRef<HTMLCanvasElement>(null);
  const item = itemDoDia(itens, hoje, pulo);
  useEffect(() => {
    if (!item || !tela.current) return;
    let vivo = true;
    setPronta(false);
    // Desenha fora da tela e só então copia: trocar rápido de arte não mistura duas.
    const c = document.createElement('canvas');
    desenharDivulgar(c, item, formato, hoje, pulo).then(() => {
      if (!vivo || !tela.current) return;
      tela.current.width = c.width; tela.current.height = c.height;
      tela.current.getContext('2d')?.drawImage(c, 0, 0);
      setPronta(true);
    }).catch((e: Error) => { if (vivo) setMsg(e.message); });
    return () => { vivo = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, item?.preco, item?.titulo, item?.link, formato, pulo, hoje]);
  if (!item) return null;
  const texto = textoDoPost(item, hoje, pulo);
  const copiar = () => navigator.clipboard?.writeText(texto).then(() => true, () => false) ?? Promise.resolve(false);
  const postar = async () => {
    const copiou = copiar();
    const blob = await new Promise<Blob | null>((ok) => { if (tela.current) tela.current.toBlob(ok, 'image/jpeg', 0.92); else ok(null); });
    if (!blob) { setMsg('Não consegui gerar a imagem.'); return; }
    const r = await compartilharArquivo(blob, 'divulgar-body-coach.jpg', texto);
    setMsg(`${r === 'baixado' ? 'Imagem salva no aparelho. ' : ''}${await copiou ? 'Texto copiado: cole na legenda.' : ''}` || 'Pronto.');
  };
  const botao = 'rounded-lg border border-background-200 bg-background-50 px-2 py-2.5 text-center text-foreground-700';
  return (
    <section className="rounded-2xl border border-background-200 bg-background-50 p-4" data-testid="divulgar-hoje">
      <h2 className="font-heading text-base font-bold text-foreground-950">📣 Divulgar hoje</h2>
      <p className="text-xs text-foreground-500">Arte e texto prontos. Todo dia muda sozinho.</p>
      <div className="mt-3 flex gap-3">
        <canvas ref={tela} className={`w-32 shrink-0 self-start rounded-xl bg-background-200 ${formato === 'story' ? 'aspect-[9/16]' : 'aspect-[4/5]'}`} role="img" aria-label={`Arte de divulgação: ${item.titulo}`} data-pronta={pronta} />
        <div className="flex min-w-0 flex-1 flex-col gap-2 text-xs font-semibold">
          <p className="text-sm text-foreground-950">{item.titulo}</p>
          <p className="font-normal text-foreground-600">{item.coach}</p>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-background-100 p-1" role="group" aria-label="Formato">
            {(['story', 'feed'] as const).map((f) => <button key={f} type="button" aria-pressed={formato === f} onClick={() => setFormato(f)} className={`rounded-md py-1.5 ${formato === f ? 'bg-primary-500 text-white' : 'text-foreground-600'}`}>{f === 'story' ? 'Story' : 'Feed'}</button>)}
          </div>
          <button type="button" disabled={!pronta} onClick={() => void postar()} className="rounded-lg bg-primary-500 px-2 py-3 text-sm text-white disabled:opacity-50">Postar</button>
          <button type="button" onClick={() => void copiar().then((ok) => setMsg(ok ? 'Texto copiado.' : 'Não consegui copiar.'))} className={botao}>Copiar texto</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className={botao}>WhatsApp</a>
          <button type="button" onClick={() => { setPulo(pulo + 1); setMsg(''); }} className="py-1 text-primary-700">Outra arte</button>
        </div>
      </div>
      {msg && <p role="status" className="mt-2 rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
    </section>
  );
}
