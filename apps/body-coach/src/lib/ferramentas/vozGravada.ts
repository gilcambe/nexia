// Vozes de verdade no treino (25/12/2026): toca a frase gravada (do coach, de um amigo ou a própria) antes da voz do celular.
import { falar, vozLigada } from './vozCoach';
export type Momento = 'inicio' | 'serie' | 'ultima' | 'recorde' | 'forca' | 'fim';
export const MOMENTOS: { id: Momento; nome: string; exemplo: string }[] = [{ id: 'inicio', nome: 'Começo do treino', exemplo: 'Bora! Hoje é dia!' }, { id: 'serie', nome: 'Depois de uma série', exemplo: 'Boa! Respira e volta.' }, { id: 'ultima', nome: 'Última série', exemplo: 'Última série, dá tudo!' }, { id: 'recorde', nome: 'Recorde', exemplo: 'Recorde! Sabia que você conseguia!' }, { id: 'forca', nome: 'Força no meio', exemplo: 'Não para, falta pouco!' }, { id: 'fim', nome: 'Fim do treino', exemplo: 'Acabou! Orgulho de você.' }];
export interface VozEscolhida { nome: string; clipes: Partial<Record<Momento, string>> }
const CHAVE = 'bc_voz_gravada';
export function vozEscolhida(): VozEscolhida | null { try { const v = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return v?.clipes ? v : null; } catch { return null; } }
export function escolherVoz(v: VozEscolhida | null) { try { if (v) localStorage.setItem(CHAVE, JSON.stringify(v)); else localStorage.removeItem(CHAVE); } catch { /* cheio */ } }
let tocando: HTMLAudioElement | null = null;
export function tocar(src: string): Promise<void> { tocando?.pause(); const a = new Audio(src); tocando = a; return new Promise((ok) => { a.onended = () => ok(); a.onerror = () => ok(); a.play().catch(() => ok()); }); }
/** A frase gravada do momento (se houver) e, em seguida, a informação falada pelo celular. */
export function falarMomento(m: Momento, texto: string): void { const c = vozLigada() ? vozEscolhida()?.clipes[m] : undefined; if (!c) { falar(texto); return; } void tocar(c).then(() => falar(texto)); }
