// Soma as porções escritas na dieta ("280g", "3 Unidade(s) (150g)", "1 Cápsula(s) (1g)") para compras e marmitas.
import { identificar } from '../trocas';
import { ehSuplemento } from '../suplementosDaDieta';
import type { ItemPlano } from '../planoAlimentar';
import type { ItemCompra } from './listaCompras';

const n = (s: string) => Number(s.replace(',', '.'));
const CONTAVEIS: [RegExp, string, string][] = [[/unidade/i, 'unidade', 'unidades'], [/fatia/i, 'fatia', 'fatias'], [/c[aá]psula/i, 'cápsula', 'cápsulas'], [/comprimido/i, 'comprimido', 'comprimidos'], [/por[cç][aã]o/i, 'porção', 'porções']];

export interface Porcao { un: string; qtd: number }
/** Uma porção na unidade que faz sentido comprar: unidades inteiras contam; colher, copo e prato viram peso. */
export function lerPorcao(texto: string): Porcao | null {
  const t = texto.replace(/\((?:s|es|ões)\)/gi, '').replace(/\s+/g, ' ').trim();
  const conta = t.match(/^(\d+(?:[.,]\d+)?)\s+([^\d(]+)/);
  if (conta) { const c = CONTAVEIS.find(([r]) => r.test(conta[2])); if (c) return { un: c[1], qtd: n(conta[1]) }; }
  const peso = t.match(/\((\d+(?:[.,]\d+)?)\s*(g|ml)\)$/i) ?? t.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/i);
  if (!peso) return null;
  const u = peso[2].toLowerCase();
  return { un: u === 'kg' ? 'g' : u === 'l' ? 'ml' : u, qtd: n(peso[1]) * (u === 'kg' || u === 'l' ? 1000 : 1) };
}
export function textoPorcao({ un, qtd }: Porcao, arredondar = true): string {
  const c = CONTAVEIS.find(([, s]) => s === un);
  if (c) { const q = arredondar ? Math.ceil(qtd) : qtd; return `${q.toLocaleString('pt-BR')} ${q > 1 ? c[2] : c[1]}`; }
  if (qtd >= 1000) return `${(Math.ceil(qtd / 50) / 20).toLocaleString('pt-BR')} ${un === 'g' ? 'kg' : 'L'}`;
  return `${(arredondar ? Math.ceil(qtd / 10) * 10 : qtd).toLocaleString('pt-BR')} ${un}`;
}

const GRUPO: Record<string, string> = { prot: 'Carnes e ovos', prot_leve: 'Laticínios e proteínas leves', leguminosa: 'Grãos', carbo: 'Arroz, massas e raízes', carbo_cafe: 'Padaria', fruta: 'Frutas', gord: 'Castanhas, azeite e gorduras', leg: 'Verduras e legumes' };
const ORDEM = [...Object.values(GRUPO), 'Outros', 'Suplementos'];
export interface Somado { id: string; nome: string; grupo: string; total: string; vezes: number }
export function somarItens(itens: ItemPlano[]): Somado[] {
  const m = new Map<string, { nome: string; grupo: string; soma: Map<string, number>; vezes: number }>();
  for (const i of itens) {
    const id = i.nome.trim().toLowerCase();
    if (!id) continue;
    let s = m.get(id);
    if (!s) {
      const b = ehSuplemento(i) ? null : identificar(i.nome);
      s = { nome: i.nome.trim(), grupo: ehSuplemento(i) ? 'Suplementos' : b ? GRUPO[b.grupos[0]] ?? 'Outros' : 'Outros', soma: new Map(), vezes: 0 };
      m.set(id, s);
    }
    s.vezes += 1;
    const p = lerPorcao(i.qtd);
    if (p) s.soma.set(p.un, (s.soma.get(p.un) ?? 0) + p.qtd);
  }
  return [...m].map(([id, s]) => ({ id, nome: s.nome, grupo: s.grupo, vezes: s.vezes, total: [...s.soma].map(([un, qtd]) => textoPorcao({ un, qtd })).join(' + ') || `${s.vezes}x` }))
    .sort((a, b) => ORDEM.indexOf(a.grupo) - ORDEM.indexOf(b.grupo) || a.nome.localeCompare(b.nome));
}

// Plano do nutricionista: soma a semana inteira, com a dieta de cada dia (no rodízio pode mudar no meio).
export const listaDosPlanos = (dias: { refeicoes: { itens: { nome: string; qtd: string }[] }[] }[]): ItemCompra[] =>
  somarItens(dias.flatMap((p) => p.refeicoes.flatMap((r) => r.itens))).map(({ id, nome, total, grupo }) => ({ id, nome, total, grupo }));
