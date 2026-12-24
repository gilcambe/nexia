// Fichas de outro app (24/12/2026): vários prints da mesma ficha viram uma ficha só, e cada arquivo do coach
// acha sozinho de qual aluno é (pelo nome do arquivo ou pelo texto de dentro).
import type { FichaCoach } from '@/lib/coach/fichaCoach';

const limpo = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Junta as partes: dia com o mesmo título soma os exercícios (sem repetir os que aparecem em dois prints). */
export function juntarFichas(partes: FichaCoach[]): FichaCoach | null {
  const dias: FichaCoach['dias'] = [];
  for (const p of partes) for (const d of p.dias) {
    const igual = dias.find((x) => limpo(x.titulo) === limpo(d.titulo));
    if (!igual) { if (dias.length < 7) dias.push({ ...d, exercicios: [...d.exercicios] }); continue; }
    for (const e of d.exercicios) if (igual.exercicios.length < 15 && !igual.exercicios.some((x) => limpo(x.nome) === limpo(e.nome))) igual.exercicios.push(e);
  }
  return dias.length ? { nome: partes[0].nome, obs: partes.map((p) => p.obs).find(Boolean) ?? '', dias } : null;
}

/** Pedaços de texto que cabem numa pergunta para a IA (um print não é cortado no meio quando cabe). */
export function pedacos(textos: string[], max = 6000): string[] {
  const out: string[] = [];
  for (const t of textos.map((x) => x.trim()).filter(Boolean)) {
    for (let i = 0; i < t.length; i += max) {
      const p = t.slice(i, i + max); const u = out.length - 1;
      if (u >= 0 && out[u].length + p.length + 1 <= max) out[u] += `\n${p}`; else out.push(p);
    }
  }
  return out;
}

/** De quem é este arquivo? Nome completo vale mais; só o primeiro nome vale quando ninguém mais tem o mesmo. */
export function alunoDoArquivo<T extends { nome: string }>(arquivo: string, texto: string, alunos: T[]): T | null {
  const a = ` ${limpo(arquivo.replace(/\.[a-z0-9]+$/i, ''))} `; const t = ` ${limpo(texto.slice(0, 1500))} `;
  const tem = (onde: string, n: string) => !!n && onde.includes(` ${n} `);
  for (const onde of [a, t]) {
    const inteiro = alunos.filter((x) => limpo(x.nome).includes(' ') && tem(onde, limpo(x.nome)));
    if (inteiro.length === 1) return inteiro[0];
    const doisNomes = alunos.filter((x) => { const n = limpo(x.nome).split(' '); return n.length > 1 && tem(onde, n[0]) && tem(onde, n[n.length - 1]); });
    if (doisNomes.length === 1) return doisNomes[0];
  }
  const primeiro = alunos.filter((x) => { const n = limpo(x.nome).split(' ')[0]; return n.length > 2 && tem(a, n); });
  return primeiro.length === 1 ? primeiro[0] : null;
}

/** Nomes de uma lista (print ou texto colado) sem e-mail nem telefone: uma pessoa por linha. */
export function nomesSoltos(texto: string): string[] {
  const vistos = new Set<string>();
  return texto.split(/\r?\n/).map((l) => l.replace(/^[\s\d.)•·*-]+/, '').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 3 && l.length <= 60 && l.split(' ').length <= 6 && /^[A-Za-zÀ-ÿ' .]+$/.test(l) && !/^(alunos?|clientes?|nome|ativos?|inativos?|buscar|pesquisar|menu|voltar|home|inicio|início)$/i.test(l))
    .filter((l) => { const k = limpo(l); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, 200);
}
