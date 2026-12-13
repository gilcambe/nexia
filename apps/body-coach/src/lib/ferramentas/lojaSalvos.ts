// Itens que o aluno salvou na loja (♥). Ficam só neste aparelho e podem ser tirados a qualquer hora.
import { useEffect, useState } from 'react';
import type { ItemKit } from './lojaDestaques';

const CHAVE = 'bc-loja-salvos';
const EVENTO = 'bc-loja-salvos';

export function lerSalvos(): ItemKit[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    return Array.isArray(v) ? v.filter((x): x is ItemKit => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string') : [];
  } catch { return []; }
}

function gravar(lista: ItemKit[]) {
  try { localStorage.setItem(CHAVE, JSON.stringify(lista.slice(0, 100))); } catch { /* sem espaço: ignora */ }
  window.dispatchEvent(new Event(EVENTO));
}

export const estaSalvo = (busca: string) => lerSalvos().some((x) => x[1] === busca);
export function alternarSalvo(it: ItemKit) {
  const l = lerSalvos();
  gravar(l.some((x) => x[1] === it[1]) ? l.filter((x) => x[1] !== it[1]) : [it, ...l]);
}
export const tirarSalvo = (busca: string) => gravar(lerSalvos().filter((x) => x[1] !== busca));
export const limparSalvos = () => gravar([]);

// Lista sempre atualizada (outras telas e abas).
export function useSalvos(): ItemKit[] {
  const [l, setL] = useState<ItemKit[]>(lerSalvos);
  useEffect(() => {
    const at = () => setL(lerSalvos());
    window.addEventListener(EVENTO, at);
    window.addEventListener('storage', at);
    return () => { window.removeEventListener(EVENTO, at); window.removeEventListener('storage', at); };
  }, []);
  return l;
}
