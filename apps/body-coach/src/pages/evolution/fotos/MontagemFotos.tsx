import { useRef, useState } from 'react';
import { compressImageToDataUrl } from '@/lib/userData';
import { MAX_FOTO_BYTES, POSES, salvarAvaliacao, type Fotos, type Pose } from '@/lib/avaliacao/dados';
import { dividir, separarFotos, type Caixa } from '@/lib/separarFotos';
import type { ProgressEntry } from '@/hooks/useProgressData';

interface Parte { id: number; caixa: Caixa; url: string; pose: Pose; data: string }
const campo = 'w-full rounded-lg border border-background-200 bg-background-50 px-2 py-2 text-xs text-foreground-900';

// Montagem pronta (antes e depois, várias poses): o app separa, a pessoa diz o ângulo e o dia de cada foto.
export default function MontagemFotos({ uid, entries, onSalvo }: { uid: string | undefined; entries: ProgressEntry[]; onSalvo: (msg: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const img = useRef<HTMLImageElement | null>(null);
  const [partes, setPartes] = useState<Parte[]>([]);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const recorte = (c: Caixa) => { const k = document.createElement('canvas'); k.width = c.w; k.height = c.h; k.getContext('2d')!.drawImage(img.current!, c.x, c.y, c.w, c.h, 0, 0, c.w, c.h); return k; };
  const parte = (caixa: Caixa, id: number, base?: Parte): Parte => ({ id, caixa, url: recorte(caixa).toDataURL('image/jpeg', 0.6), pose: base?.pose ?? 'frente', data: base?.data ?? '' });
  const abrir = async (f?: File) => {
    if (!f) return;
    setErro(''); setOcupado(true);
    const url = URL.createObjectURL(f);
    try {
      const i = new Image(); i.src = url; await i.decode(); img.current = i;
      // Procura os cortes numa cópia pequena e depois recorta na imagem original.
      const esc = Math.min(1, 640 / i.naturalWidth); const k = document.createElement('canvas');
      k.width = Math.round(i.naturalWidth * esc); k.height = Math.round(i.naturalHeight * esc);
      const g = k.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0, k.width, k.height);
      const caixas = separarFotos(g.getImageData(0, 0, k.width, k.height)).slice(0, 24);
      const k4 = caixas.length % 4 === 0 ? caixas.length / 4 : 0;
      setPartes(caixas.map((c, n) => ({ ...parte({ x: Math.round(c.x / esc), y: Math.round(c.y / esc), w: Math.round(c.w / esc), h: Math.round(c.h / esc) }, n), pose: k4 ? POSES[Math.floor(n / k4)].id : 'frente' })));
    } catch { setErro('Não consegui abrir essa imagem.'); } finally { URL.revokeObjectURL(url); setOcupado(false); if (ref.current) ref.current.value = ''; }
  };
  // Montagem comum: 4 ângulos com as mesmas datas em cada um. Já sugere o ângulo, e um dia preenchido vale para os outros ângulos.
  const porAngulo = partes.length > 4 && partes.length % 4 === 0 ? partes.length / 4 : 0;
  const mudarDia = (n: number, data: string) => setPartes((l) => l.map((p, i) => (i === n || (porAngulo > 0 && !p.data && i % porAngulo === n % porAngulo) ? { ...p, data } : p)));
  const mudar = (id: number, d: Partial<Parte>) => setPartes((l) => l.map((p) => (p.id === id ? { ...p, ...d } : p)));
  const salvar = async () => {
    if (!uid) return;
    setErro('');
    if (partes.some((p) => !p.data)) { setErro('Coloque o dia de cada foto, ou tire as que não quer guardar.'); return; }
    if (new Set(partes.map((p) => p.data + p.pose)).size < partes.length) { setErro('Há duas fotos do mesmo ângulo no mesmo dia. Mude o dia ou o ângulo de uma delas.'); return; }
    setOcupado(true);
    try {
      const dias = [...new Set(partes.map((p) => p.data))];
      for (const [n, data] of dias.entries()) {
        const fotos: Fotos = {};
        for (const p of partes.filter((x) => x.data === data)) {
          const blob = await new Promise<Blob>((ok, no) => recorte(p.caixa).toBlob((b) => (b ? ok(b) : no(new Error('foto'))), 'image/jpeg', 0.92));
          fotos[p.pose] = await compressImageToDataUrl(blob, 900, MAX_FOTO_BYTES);
        }
        const existe = entries.some((e) => e.taken_at.slice(0, 10) === data);
        await salvarAvaliacao(uid, { data, valores: {}, fonte: 'Fotos' }, { fotos, existentes: entries, ...(existe ? {} : { id: Date.now() + n }) });
      }
      onSalvo(`${partes.length} fotos salvas em ${dias.length} data${dias.length > 1 ? 's' : ''}.`); setPartes([]);
    } catch { setErro('Não consegui salvar as fotos agora. Tente de novo.'); } finally { setOcupado(false); }
  };
  return (
    <div data-testid="montagem-fotos">
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => void abrir(e.target.files?.[0])} data-testid="montagem-arquivo" />
      <button type="button" disabled={ocupado} onClick={() => ref.current?.click()} className="mt-2 w-full rounded-xl border border-dashed border-primary-300 px-3 py-2.5 text-sm font-semibold text-primary-700"><i className="ri-layout-masonry-line mr-1"></i>{ocupado ? 'Aguarde...' : 'Tenho uma montagem pronta: separar as fotos'}</button>
      {erro && <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      {partes.length > 0 && <>
        <p className="mt-2 text-sm text-foreground-700">Achei {partes.length} foto{partes.length > 1 ? 's' : ''}. Diga o ângulo e o dia de cada uma.</p>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {partes.map((p, n) => (
            <li key={p.id} className="space-y-1 rounded-xl border border-background-200 p-2" data-testid="parte">
              <img src={p.url} alt="Foto separada da montagem" className="h-40 w-full rounded-lg bg-background-100 object-contain" />
              <select value={p.pose} onChange={(e) => mudar(p.id, { pose: e.target.value as Pose })} aria-label="Ângulo" className={campo}>{POSES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
              <input type="date" value={p.data} onChange={(e) => mudarDia(n, e.target.value)} aria-label="Dia da foto" className={campo} />
              <div className="flex justify-between text-xs font-semibold"><button type="button" onClick={() => setPartes((l) => l.flatMap((x) => (x.id === p.id ? dividir(p.caixa).map((c, k) => parte(c, Date.now() + k, p)) : [x])))} className="py-1 text-primary-700">Cortar ao meio</button><button type="button" onClick={() => setPartes((l) => l.filter((x) => x.id !== p.id))} className="py-1 text-rose-600">Tirar</button></div>
            </li>
          ))}
        </ul>
        <button type="button" disabled={ocupado} onClick={() => void salvar()} className="mt-2 w-full rounded-xl bg-primary-500 py-3 text-sm font-semibold text-background-50 disabled:opacity-50">Salvar {partes.length} fotos</button>
      </>}
    </div>
  );
}
