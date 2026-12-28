import { useEffect, useRef, useState } from 'react';
import { compressImageToDataUrl } from '@/lib/userData';
import { MAX_FOTO_BYTES, POSES, salvarAvaliacao, tirarFoto, type Fotos, type Pose } from '@/lib/avaliacao/dados';
import { anguloDe } from '@/lib/anguloFoto';
import { dividir, type Caixa } from '@/lib/separarFotos';
import { fotosDaImagem } from '@/lib/avaliacao/separarMontagem';
import type { ProgressEntry } from '@/hooks/useProgressData';

interface Parte { id: number; img: HTMLImageElement; caixa: Caixa; url: string; pose: Pose; data: string }
const campo = 'w-full rounded-lg border border-background-200 bg-background-50 px-2 py-2 text-xs text-foreground-900';

const recorte = (img: HTMLImageElement, c: Caixa, maxLado = Infinity) => {
  const e = Math.min(1, maxLado / Math.max(c.w, c.h)); const k = document.createElement('canvas');
  k.width = Math.max(1, Math.round(c.w * e)); k.height = Math.max(1, Math.round(c.h * e));
  k.getContext('2d', { willReadFrequently: true })!.drawImage(img, c.x, c.y, c.w, c.h, 0, 0, k.width, k.height);
  return k;
};
async function abrirImagem(f: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(f);
  try { const i = new Image(); i.src = url; await i.decode(); return i; } finally { URL.revokeObjectURL(url); }
}
// A mesma imagem não é analisada duas vezes (ao escolher e ao abrir).
const analisadas = new WeakMap<Blob, Promise<{ img: HTMLImageElement; caixas: Caixa[]; conferido: boolean }>>();
const analisar = (f: Blob) => { let r = analisadas.get(f); if (!r) { r = abrirImagem(f).then(async (img) => { const l = await fotosDaImagem(img); if (!l.conferido) analisadas.delete(f); return { img, ...l }; }); analisadas.set(f, r); } return r; };
/** null = não deu para conferir agora (detector sem internet): quem chama não pode dar a foto como boa. */
export const temVariasFotos = async (f: Blob): Promise<boolean | null> => { try { const r = await analisar(f); return r.caixas.length > 1 || (r.conferido ? false : null); } catch { return null; } };

// Várias fotos de uma vez, soltas ou em montagem: o app separa, descobre o ângulo e a pessoa só confere o dia.
export default function MontagemFotos({ uid, entries, data, arquivos, tirar = null, onSalvo }: { uid: string | undefined; entries: ProgressEntry[]; data: string; arquivos: Blob[] | null; tirar?: { id: number; pose: Pose } | null; onSalvo: (msg: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [partes, setPartes] = useState<Parte[]>([]);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState('');

  const abrir = async (lista: Blob[]) => {
    if (!lista.length) return;
    setErro(''); setOcupado('Abrindo as fotos...');
    const novas: Parte[] = []; let falhas = 0; let detector: typeof import('@/lib/avaliacao/posturaDetector') | null = null;
    try { detector = await import('@/lib/avaliacao/posturaDetector'); } catch { /* sem internet: segue sem descobrir o ângulo */ }
    for (const [n, f] of lista.slice(0, 24).entries()) {
      setOcupado(lista.length > 1 ? `Separando as fotos (${n + 1} de ${lista.length})...` : 'Separando as fotos...');
      try {
        const { img, caixas } = await analisar(f);
        const pessoas = async (c: Caixa) => { if (!detector) return []; try { return await detector.pessoasDaImagem(recorte(img, c, 900)); } catch { detector = null; return []; } };
        const k4 = caixas.length > 1 && caixas.length % 4 === 0 ? caixas.length / 4 : 0;
        for (const [i, caixa] of caixas.entries()) {
          const pose = anguloDe((await pessoas(caixa))[0], caixa.w, caixa.h) ?? (k4 ? POSES[Math.floor(i / k4)].id : 'frente');
          novas.push({ id: Date.now() + novas.length, img, caixa, url: recorte(img, caixa, 480).toDataURL('image/jpeg', 0.7), pose, data: '' });
        }
      } catch { falhas += 1; }
    }
    if (falhas) setErro(`${falhas === 1 ? 'Uma imagem não abriu' : `${falhas} imagens não abriram`}. Tente um print dela.`);
    setPartes((antes) => {
      const l = [...antes, ...novas];
      const umDia = new Set(l.map((p) => p.pose)).size === l.length; // cada ângulo uma vez: são do mesmo dia
      return umDia ? l.map((p) => ({ ...p, data: p.data || data })) : l;
    });
    setOcupado(''); if (ref.current) ref.current.value = '';
  };
  useEffect(() => { if (arquivos?.length) void abrir(arquivos); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [arquivos]);

  const mudar = (id: number, d: Partial<Parte>) => setPartes((l) => l.map((p) => (p.id === id ? { ...p, ...d } : p)));
  // O dia da 1ª foto de frente vale para a 1ª de costas e de cada lado, e assim por diante.
  const mudarDia = (id: number, dia: string) => setPartes((l) => {
    const vez = (p: Parte) => l.filter((x) => x.pose === p.pose).indexOf(p);
    const alvo = vez(l.find((p) => p.id === id)!);
    return l.map((p) => (p.id === id || (!p.data && vez(p) === alvo) ? { ...p, data: dia } : p));
  });
  const salvar = async () => {
    if (!uid) return;
    setErro('');
    if (partes.some((p) => !p.data)) { setErro('Coloque o dia de cada foto, ou tire as que não quer guardar.'); return; }
    if (new Set(partes.map((p) => p.data + p.pose)).size < partes.length) { setErro('Há duas fotos do mesmo ângulo no mesmo dia. Mude o dia ou o ângulo de uma delas.'); return; }
    setOcupado('Salvando...');
    try {
      const dias = [...new Set(partes.map((p) => p.data))];
      // Veio de uma montagem já salva: a foto junta sai do lugar dela (as outras fotos e medidas do dia ficam).
      const velha = tirar ? entries.find((e) => e.id === tirar.id) : undefined;
      const diaVelho = velha?.taken_at.slice(0, 10);
      for (const [n, dia] of dias.entries()) {
        const fotos: Fotos = tirar && dia === diaVelho ? { [tirar.pose]: null } : {};
        for (const p of partes.filter((x) => x.data === dia)) {
          const blob = await new Promise<Blob>((ok, no) => recorte(p.img, p.caixa, 2000).toBlob((b) => (b ? ok(b) : no(new Error('foto'))), 'image/jpeg', 0.92));
          fotos[p.pose] = await compressImageToDataUrl(blob, 900, MAX_FOTO_BYTES);
        }
        const existe = entries.some((e) => e.taken_at.slice(0, 10) === dia);
        await salvarAvaliacao(uid, { data: dia, valores: {}, fonte: 'Fotos' }, { fotos, existentes: entries, ...(existe ? {} : { id: Date.now() + n }) });
      }
      if (tirar && velha && diaVelho && !dias.includes(diaVelho)) await tirarFoto(uid, velha, tirar.pose, entries);
      onSalvo(partes.length === 1 ? 'Foto salva.' : `${partes.length} fotos salvas em ${dias.length} data${dias.length > 1 ? 's' : ''}.`); setPartes([]);
    } catch { setErro('Não consegui salvar as fotos agora. Tente de novo.'); } finally { setOcupado(''); }
  };
  return (
    <div data-testid="montagem-fotos">
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void abrir(Array.from(e.target.files ?? []))} data-testid="montagem-arquivo" />
      <button type="button" disabled={!!ocupado} onClick={() => ref.current?.click()} className="mt-2 w-full rounded-xl border border-dashed border-primary-300 px-3 py-2.5 text-sm font-semibold text-primary-700"><i className={`${ocupado ? 'ri-loader-4-line animate-spin' : 'ri-gallery-upload-line'} mr-1`}></i>{ocupado || 'Enviar várias fotos ou uma montagem'}</button>
      {erro && <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      {partes.length > 0 && <>
        <p className="mt-2 text-sm text-foreground-700">{partes.length === 1 ? 'Achei 1 foto. Confira o ângulo e o dia.' : `Achei ${partes.length} fotos. Confira o ângulo e o dia de cada uma.`}</p>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {partes.map((p) => (
            <li key={p.id} className="space-y-1 rounded-xl border border-background-200 p-2" data-testid="parte">
              <img src={p.url} alt="Foto enviada" className="h-40 w-full rounded-lg bg-background-100 object-contain" />
              <select value={p.pose} onChange={(e) => mudar(p.id, { pose: e.target.value as Pose })} aria-label="Ângulo" className={campo}>{POSES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
              <input type="date" value={p.data} onChange={(e) => mudarDia(p.id, e.target.value)} aria-label="Dia da foto" className={campo} />
              <div className="flex justify-between text-xs font-semibold"><button type="button" onClick={() => setPartes((l) => l.flatMap((x) => (x.id === p.id ? dividir(p.caixa).map((c, k) => ({ ...p, id: Date.now() + k, caixa: c, url: recorte(p.img, c, 480).toDataURL('image/jpeg', 0.7) })) : [x])))} className="py-1 text-primary-700">Cortar ao meio</button><button type="button" onClick={() => setPartes((l) => l.filter((x) => x.id !== p.id))} className="py-1 text-rose-600">Tirar</button></div>
            </li>
          ))}
        </ul>
        <button type="button" disabled={!!ocupado} onClick={() => void salvar()} className="mt-2 w-full rounded-xl bg-primary-500 py-3 text-sm font-semibold text-background-50 disabled:opacity-50">{partes.length === 1 ? 'Salvar foto' : `Salvar ${partes.length} fotos`}</button>
      </>}
    </div>
  );
}
