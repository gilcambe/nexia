// Um ou vários arquivos (prints, fotos, PDF, texto) → uma ficha. O texto sai no próprio celular; a IA grátis só organiza.
import { perguntar } from '@/lib/coachAI';
import { fichaDoJson } from '@/lib/coach/importarFicha';
import { idDoNome, type FichaCoach } from '@/lib/coach/fichaCoach';
import { BIBLIOTECA } from '@/lib/bibliotecaExercicios';
import { EXERCICIOS } from '@/lib/exerciseDb';
import { juntarFichas, pedacos } from './fichas';

export const MAX_ARQUIVOS = 12;
export async function textosDe(arquivos: File[], passo: (t: string) => void): Promise<string[]> {
  const { textoDoArquivo } = await import('@/lib/avaliacao/lerArquivo');
  const out: string[] = [];
  for (const [i, f] of arquivos.entries()) {
    const n = arquivos.length > 1 ? `${i + 1} de ${arquivos.length}: ` : '';
    passo(`${n}lendo o arquivo…`);
    out.push((await textoDoArquivo(f, (t) => passo(n + t))).trim());
  }
  return out;
}
export const temTexto = (t: string) => t.replace(/[^a-zA-ZÀ-ÿ]/g, '').length >= 20;

export async function fichaDosTextos(textos: string[], passo: (t: string) => void): Promise<FichaCoach | null> {
  const partes: FichaCoach[] = [];
  const l = pedacos(textos);
  for (const [i, p] of l.entries()) {
    passo(l.length > 1 ? `Montando a ficha (${i + 1} de ${l.length})…` : 'Montando a ficha…');
    const f = fichaDoJson(await perguntar('personal', p, {}, undefined, undefined, 'ficha'));
    if (f) partes.push(f);
  }
  return juntarFichas(partes);
}

const POR_NOME = new Map([...BIBLIOTECA, ...EXERCICIOS].map((e) => [e.nome.toLowerCase(), e]));
/** Liga cada exercício ao do app quando o nome é igual (ganha vídeo e grupo muscular). */
export const comIds = (f: FichaCoach): FichaCoach => ({ ...f, dias: f.dias.map((d) => ({ ...d, exercicios: d.exercicios.map((e) => { const x = POR_NOME.get(e.nome.toLowerCase()); return { ...e, id: x?.id ?? idDoNome(e.nome), grupo: e.grupo || x?.grupo || '' }; }) })) });
