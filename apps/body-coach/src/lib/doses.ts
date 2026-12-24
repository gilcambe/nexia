// Dose que parece erro de digitação na dieta (ex.: "Melatonina 5 a 10g", que é mg). O app só avisa; quem corrige é a pessoa.
const MAXIMO_MG: [RegExp, number][] = [
  [/melatonina/i, 30], [/cafe[ií]na/i, 1000], [/ferro/i, 400], [/zinco/i, 200], [/vitamina\s*(k2?|d3?|b\d+)/i, 200], [/coenzima|q10/i, 1500], [/magn[eé]sio/i, 2000],
];
const EM_GRAMAS = /(\d+(?:[.,]\d+)?)\s*g\b/gi;

/** Devolve o texto corrigido para mg quando a dose em gramas não faz sentido; senão, null. */
export function doseEstranha(nome: string): { corrigido: string } | null {
  const regra = MAXIMO_MG.find(([r]) => r.test(nome));
  if (!regra) return null;
  const valores = [...nome.matchAll(EM_GRAMAS)].map((m) => Number(m[1].replace(',', '.')) * 1000);
  if (!valores.some((v) => v > regra[1])) return null;
  return { corrigido: nome.replace(EM_GRAMAS, '$1 mg') };
}
