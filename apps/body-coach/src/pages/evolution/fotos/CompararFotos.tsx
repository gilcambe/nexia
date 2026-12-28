import { useEffect, useState } from 'react';
import { confirmar } from '@/lib/dialogo';
import { dataBr } from '@/lib/avaliacao/calculos';
import { alinharFotos } from '@/lib/avaliacao/alinharFotos';
import type { Pose } from '@/lib/avaliacao/dados';
import type { ItemSerie } from '@/lib/avaliacao/serie';
import { temVariasFotos } from './MontagemFotos';

const blobDe = async (src: string) => (await fetch(src)).blob();

// Antes e depois (25/12/2026): as duas fotos no mesmo tamanho e enquadramento, pelos ombros e quadril.
// Foto salva com várias dentro (montagem) é avisada e separada aqui mesmo; toda foto pode ser apagada.
export default function CompararFotos({ antes, depois, pose, legenda, modo, corte, setCorte, soVer, onAlinhadas, onSeparar, onApagar }: {
  antes: ItemSerie; depois: ItemSerie; pose: Pose; legenda: (s: ItemSerie) => string; modo: 'lado' | 'deslizar'; corte: number; setCorte: (n: number) => void; soVer: boolean;
  onAlinhadas: (l: [string, string] | null) => void; onSeparar: (s: ItemSerie, arquivo: Blob) => void; onApagar: (s: ItemSerie) => Promise<void>;
}) {
  const a = antes.fotos[pose]!; const d = depois.fotos[pose]!;
  const [iguais, setIguais] = useState<[string, string] | null>(null);
  const [montagem, setMontagem] = useState<ItemSerie | null>(null);
  const [vendo, setVendo] = useState(true);
  const [vez, setVez] = useState(0);
  const chaveOk = (s: ItemSerie) => `bc_foto_ok_${s.id}_${pose}_${s.fotos[pose]!.length}`;
  const umaSo = (s: ItemSerie) => { try { localStorage.setItem(chaveOk(s), '1'); } catch { /* cheio */ } setVez((v) => v + 1); };
  useEffect(() => {
    let vivo = true;
    setIguais(null); setMontagem(null); onAlinhadas(null); setVendo(true);
    void (async () => {
      // Só a foto que ainda não foi conferida neste aparelho (a conferência usa o detector de corpo).
      for (const [s, src] of [[depois, d], [antes, a]] as const) {
        const k = chaveOk(s);
        try { if (localStorage.getItem(k)) continue; } catch { /* sem armazenamento */ }
        const varias = await blobDe(src).then(temVariasFotos).catch(() => null);
        if (!vivo) return;
        if (varias) { setMontagem(s); setVendo(false); return; }
        if (varias === null) { setVendo(false); return; } // sem conferir não alinha: mostra as originais e tenta na próxima
        try { localStorage.setItem(k, '1'); } catch { /* cheio */ }
      }
      const r = a === d ? null : await alinharFotos(a, d);
      if (vivo) { setIguais(r); onAlinhadas(r); setVendo(false); }
    })();
    return () => { vivo = false; };
  }, [a, d, pose, vez]); // eslint-disable-line react-hooks/exhaustive-deps

  const [ia, id] = iguais ?? [a, d];
  const encaixe = iguais ? 'object-cover' : 'object-contain';
  const separar = async (s: ItemSerie) => onSeparar(s, await blobDe(s.fotos[pose]!));
  const etiqueta = 'absolute top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white';
  return (
    <div data-testid="comparar-fotos" data-alinhadas={iguais ? 'sim' : 'nao'}>
      {montagem && (
        <div className="mb-3 rounded-xl border border-primary-300 bg-primary-50 p-3" data-testid="aviso-montagem">
          <p className="text-sm font-semibold text-foreground-950">A foto de {dataBr(montagem.data)} tem várias fotos juntas</p>
          <p className="mt-0.5 text-xs text-foreground-700">{soVer ? 'Peça para o aluno separar no app dele.' : 'Separe para comparar uma pose com a outra. Você só confere o dia de cada uma.'}</p>
          {!soVer && <button type="button" onClick={() => void separar(montagem)} className="mt-2 w-full rounded-xl bg-primary-500 py-2.5 text-sm font-bold text-white">Separar as fotos</button>}
          {!soVer && <button type="button" onClick={() => umaSo(montagem)} className="mt-1 w-full py-2 text-sm font-semibold text-foreground-700">É uma foto só</button>}
        </div>
      )}
      {modo === 'lado' ? (
        <div className="grid grid-cols-2 gap-0.5 overflow-hidden rounded-2xl bg-black">
          {[[antes, ia], [depois, id]].map(([s, src], i) => (
            <figure key={i} className="relative">
              <img src={src as string} alt={`${i ? 'Depois' : 'Antes'}, ${dataBr((s as ItemSerie).data)}`} className={`w-full ${encaixe}`} style={iguais ? undefined : { aspectRatio: '3 / 4' }} />
              <figcaption className={`${etiqueta} left-2 ${i ? 'bg-primary-600' : ''}`}>{legenda(s as ItemSerie)}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div>
          <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl bg-black">
            <img src={id} alt={`Depois, ${dataBr(depois.data)}`} className={`block w-full select-none ${encaixe}`} style={iguais ? undefined : { aspectRatio: '3 / 4' }} draggable={false} />
            <img src={ia} alt={`Antes, ${dataBr(antes.data)}`} className={`absolute inset-0 h-full w-full select-none ${encaixe}`} draggable={false} style={{ clipPath: `inset(0 ${100 - corte}% 0 0)` }} />
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white" style={{ left: `${corte}%` }}><span className="absolute top-1/2 -ml-[15px] flex h-8 w-8 items-center justify-center rounded-full bg-white text-black shadow"><i className="ri-arrow-left-right-line"></i></span></div>
            <span className={`${etiqueta} left-2`}>{dataBr(antes.data)}</span>
            <span className={`${etiqueta} right-2 bg-primary-600`}>{dataBr(depois.data)}</span>
            {/* Arrastar na própria foto. */}
            <input type="range" min={0} max={100} value={corte} onChange={(e) => setCorte(Number(e.target.value))} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" aria-label="Arraste para comparar" />
          </div>
          <p className="mt-1.5 text-center text-xs text-foreground-600">Arraste o dedo na foto</p>
        </div>
      )}
      <p className="mt-1.5 text-center text-xs text-foreground-600" role="status">{vendo ? 'Alinhando as fotos…' : iguais ? 'Mesma escala nas duas fotos' : ''}</p>
      {!soVer && (
        <div className="mt-1 grid grid-cols-2 gap-2 text-center text-xs font-semibold">
          {[antes, depois].map((s, i) => (
            <div key={i} className="flex justify-center gap-4">
              <button type="button" onClick={() => void separar(s)} className="py-2 text-primary-700">Separar</button>
              <button type="button" onClick={async () => { if (await confirmar(`Apagar esta foto de ${dataBr(s.data)}? Não dá para desfazer.`)) await onApagar(s); }} className="py-2 text-red-600">Apagar</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
