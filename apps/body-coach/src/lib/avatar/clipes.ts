// Movimentos gravados pela própria pessoa. Ficam só neste aparelho (IndexedDB), separados por conta.
import type { Clipe } from './transformar';
const abre = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('bc-personagem', 1); r.onupgradeneeded = () => r.result.createObjectStore('clipes'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function faz<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await abre(); try { return await new Promise<T>((ok, no) => { const t = d.transaction('clipes', modo); const r = f(t.objectStore('clipes')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); } finally { d.close(); } }
const ouvintes = new Set<() => void>(); const avisa = () => ouvintes.forEach((o) => o());
export const ouvirClipes = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const lerClipe = (uid: string, mov: string) => faz<Clipe | undefined>('readonly', (s) => s.get(`${uid}/${mov}`)).catch(() => undefined);
export const listarClipes = async (uid: string) => (await faz<IDBValidKey[]>('readonly', (s) => s.getAllKeys()).catch(() => [])).map(String).filter((k) => k.startsWith(`${uid}/`)).map((k) => k.slice(uid.length + 1));
export const salvarClipe = async (uid: string, mov: string, c: Clipe) => { await faz('readwrite', (s) => s.put(c, `${uid}/${mov}`)); avisa(); };
export const apagarClipe = async (uid: string, mov: string) => { await faz('readwrite', (s) => s.delete(`${uid}/${mov}`)); avisa(); };
