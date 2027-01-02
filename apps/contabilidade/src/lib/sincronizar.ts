// Sincronização com a nuvem (Firestore), GRÁTIS.
// Cada conta guarda TODO o seu escritório num único documento:
//   contabilidade_users/{uid}/estado/atual  =  { dados: {...}, perfil: {nome, papel}, em }
// Um documento só (em vez de um por empresa/lançamento) mantém o uso baixíssimo: 1 leitura ao
// entrar e 1 gravação (com atraso) a cada mudança. Cabe de sobra no plano grátis do Firebase.
// O localStorage continua sendo a cópia do aparelho: o app funciona sem internet e a nuvem só
// serve para levar os dados de um aparelho para outro e não perder nada.
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getNuvem } from './nuvem';
// dados.js é o armazenamento local (localStorage).
import { exportarTudo, importarTudo, assinar } from './dados.js';

export type Papel = 'contador' | 'cliente';
export interface PerfilNuvem {
  nome: string | null;
  papel: Papel;
}

const ATRASO_MS = 1500;

let desassinarLocal: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
// Enquanto aplicamos os dados vindos da nuvem, não devolvemos a gravação para a nuvem (evita laço).
let aplicandoNuvem = false;

async function refEstado(uid: string) {
  const n = await getNuvem();
  if (!n) return null;
  return doc(n.db, 'contabilidade_users', uid, 'estado', 'atual');
}

// Lê o estado da nuvem e, se existir, substitui a cópia do aparelho por ele.
// Devolve o perfil guardado (nome e papel) ou null quando a conta ainda não tem nada na nuvem.
export async function puxarDaNuvem(uid: string): Promise<PerfilNuvem | null> {
  const ref = await refEstado(uid);
  if (!ref) return null;
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const d = snap.data() as { dados?: unknown; perfil?: PerfilNuvem };
  if (d.dados && typeof d.dados === 'object' && Array.isArray((d.dados as { empresas?: unknown }).empresas)) {
    aplicandoNuvem = true;
    try { importarTudo(d.dados); } finally { aplicandoNuvem = false; }
  }
  return d.perfil ?? null;
}

// Envia para a nuvem o estado atual do aparelho (e, se vier, o perfil).
export async function enviarParaNuvem(uid: string, perfil?: PerfilNuvem): Promise<void> {
  const ref = await refEstado(uid);
  if (!ref) return;
  const payload: Record<string, unknown> = { dados: exportarTudo(), em: new Date().toISOString() };
  if (perfil) payload.perfil = perfil;
  await setDoc(ref, payload, { merge: true });
}

// Começa a vigiar as mudanças locais e mandá-las para a nuvem (com um atraso, para não gravar a cada tecla).
export function iniciarSync(uid: string): void {
  pararSync();
  desassinarLocal = assinar(() => {
    if (aplicandoNuvem) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { enviarParaNuvem(uid).catch(() => { /* sem rede: tenta na próxima mudança */ }); }, ATRASO_MS);
  });
}

export function pararSync(): void {
  if (desassinarLocal) desassinarLocal();
  desassinarLocal = null;
  if (timer) { clearTimeout(timer); timer = null; }
}
