// "Aparelho ocupado" (15/12/2026): academia lotada. O exercício da vez vai para o fim do treino e o
// próximo assume o lugar, sem perder séries já feitas (as séries ficam guardadas pelo id do exercício).
// Bi-set anda junto (os dois exercícios vão para o fim). Puro: recebe e devolve a lista.

export interface ExercicioBase { id: string; name: string; biset?: boolean }

/** Pode adiar: precisa haver outro exercício depois do bloco atual. */
export function podeAdiar(lista: ExercicioBase[], idx: number): boolean {
  const [ini, fim] = bloco(lista, idx);
  return ini >= 0 && fim < lista.length - 1;
}

// Início e fim do bloco (exercício sozinho ou par de bi-set) que contém idx.
function bloco(lista: ExercicioBase[], idx: number): [number, number] {
  if (idx < 0 || idx >= lista.length) return [-1, -1];
  let ini = idx;
  if (idx > 0 && lista[idx - 1]?.biset) ini = idx - 1;
  const fim = lista[ini]?.biset && ini + 1 < lista.length ? ini + 1 : ini;
  return [ini, fim];
}

/** Move o bloco do exercício idx para o fim. Devolve a lista nova e o índice que fica na tela. */
export function adiarExercicio<T extends ExercicioBase>(lista: T[], idx: number): { lista: T[]; idx: number } {
  if (!podeAdiar(lista, idx)) return { lista, idx };
  const [ini, fim] = bloco(lista, idx);
  const movidos = lista.slice(ini, fim + 1);
  const resto = [...lista.slice(0, ini), ...lista.slice(fim + 1)];
  // O último do resto não pode ficar marcado como bi-set com o bloco que chegou depois dele.
  const ajustado = resto.map((e, i) => (i === resto.length - 1 && e.biset ? { ...e, biset: false } : e));
  return { lista: [...ajustado, ...movidos], idx: ini };
}
