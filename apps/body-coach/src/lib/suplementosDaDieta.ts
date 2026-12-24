// Suplementos escritos na dieta viram uma lista de marcar (24/12/2026): a pessoa não precisa procurar no meio das refeições.
import type { ItemPlano, PlanoAlimentar, RefeicaoPlano } from './planoAlimentar';

const FORMA = /c[aá]psula|comprimido|tablete|sach[eê]|\bgotas?\b/i;
const NOME = /creatina|melatonina|[oô]mega\s*3|vitamina|cafe[ií]na|magn[eé]sio|coenzima|zinco|multivit|ferro\s*\d|beta.?alanina|glutamina|probi[oó]tico/i;
export const ehSuplemento = (i: ItemPlano) => FORMA.test(i.qtd) || NOME.test(i.nome);
export const soSuplementos = (r: RefeicaoPlano) => r.itens.length > 0 && r.itens.every(ehSuplemento);

export interface SuplementoDaDieta { chave: string; nome: string; qtd: string; quando: string }
const semPeso = (q: string) => q.replace(/\((?:s|es|ões)\)/gi, '').replace(/\s*\(\d[\d.,]*\s*(?:g|ml)\)\s*$/i, '').trim();

export function suplementosDaDieta(p: PlanoAlimentar): SuplementoDaDieta[] {
  const out: SuplementoDaDieta[] = [];
  p.refeicoes.forEach((r, i) => r.itens.forEach((it, k) => {
    if (!ehSuplemento(it)) return;
    const quando = r.horario ? (soSuplementos(r) ? r.horario : `${r.horario} · ${r.nome}`) : r.nome.replace(/ \(\d\)$/, '').replace(/^tomar seu suplemento$/i, 'Sem horário na dieta');
    out.push({ chave: `${i}|${k}|${it.nome}`, nome: it.nome, qtd: semPeso(it.qtd), quando });
  }));
  // "•Creatina - 5g todos os dias" costuma vir solto numa parte chamada Suplementação.
  for (const e of p.extras) if (/suplement/i.test(e.titulo)) for (const t of e.texto) {
    const m = t.match(/^[•\-*]\s*([^-–:]{3,40})\s*[-–:]\s*(.+)$/);
    if (m) out.push({ chave: `x|${m[1].trim()}`, nome: m[1].trim(), qtd: m[2].replace(/;$/, '').trim(), quando: '' });
  }
  return out;
}
