// TV que acompanha o aluno pelo app (21/12/2026): o player fica no AppShell, fora das páginas.
// Assim, ao sair da tela da TV, o vídeo continua numa mini janela (ou dividindo a tela no topo)
// e o aluno usa treino, timer e o resto do Body Coach ao mesmo tempo.
import { useSyncExternalStore } from 'react';
import type { CanalAoVivo } from './tvGratis';

export type Tocando =
  | { tipo: 'hls'; canal: CanalAoVivo }
  | { tipo: 'iframe'; id: string; nome: string; src: string; site?: string }
  | { tipo: 'youtube'; id: string; nome: string; canal: string; site?: string }
  | null;
export type ModoTv = 'mini' | 'topo';

interface Estado { tocando: Tocando; modo: ModoTv }
let estado: Estado = { tocando: null, modo: 'topo' };
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

export function tocarTv(t: Tocando): void { estado = { tocando: t, modo: 'topo' }; avisar(); }
export function modoTv(modo: ModoTv): void { if (estado.tocando) { estado = { ...estado, modo }; avisar(); } }
export function fecharTv(): void { estado = { tocando: null, modo: 'topo' }; avisar(); }

export function useTv(): Estado {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => estado, () => estado);
}

// Vídeo ao vivo agora no canal oficial (o servidor lê o YouTube; guarda 10 min).
export async function videoAoVivo(canal: string): Promise<{ videoId: string; aoVivo: boolean }> {
  const r = await fetch(`/api/body-coach-tv?canal=${encodeURIComponent(canal)}`);
  if (!r.ok) throw new Error('falhou');
  return r.json();
}
