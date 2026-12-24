// O laudo em 3 frases (24/12/2026): o que melhorou, o que piorou e no que focar. Só com os números da pessoa
// (as duas últimas medições de cada item); sem número dos dois lados, a frase não aparece.
import { dataBr } from './avaliacao/calculos.ts';

type Item = { data: string; m: Record<string, number> };
interface Mudanca { nome: string; un: string; de: number; para: number; bom: boolean; peso: number; chave: string }
// sentido: 1 = subir é bom; -1 = descer é bom. minimo: abaixo disso é variação normal da balança.
const OLHAR: { chave: string; nome: string; un: string; sentido: 1 | -1; minimo: number }[] = [
  { chave: 'gordura', nome: 'gordura', un: '%', sentido: -1, minimo: 0.5 },
  { chave: 'mlg', nome: 'massa magra', un: ' kg', sentido: 1, minimo: 0.4 },
  { chave: 'cintura', nome: 'cintura', un: ' cm', sentido: -1, minimo: 1 },
  { chave: 'visceral', nome: 'gordura visceral', un: '', sentido: -1, minimo: 1 },
];
const n = (v: number) => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
const texto = (x: Mudanca) => `${x.nome} ${x.para > x.de ? 'subiu' : 'desceu'} de ${n(x.de)} para ${n(x.para)}${x.un}`;
const lista = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}` : l[0]);

export interface Explicacao { desde: string; melhorou: string; piorou: string; foco: string }
export function explicarLaudo(serie: Item[]): Explicacao | null {
  const com = serie.filter((s) => OLHAR.some((o) => s.m[o.chave] != null));
  if (com.length < 2) return null;
  const depois = com[com.length - 1]; const antes = com[com.length - 2];
  const mudou: Mudanca[] = []; let comparou = 0;
  for (const o of OLHAR) {
    const de = antes.m[o.chave]; const para = depois.m[o.chave];
    if (de == null || para == null) continue;
    comparou += 1;
    const d = para - de;
    if (Math.abs(d) < o.minimo) continue;
    mudou.push({ chave: o.chave, nome: o.nome, un: o.un, de, para, bom: Math.sign(d) === o.sentido, peso: Math.abs(d) / o.minimo });
  }
  if (!comparou) return null;
  const bons = mudou.filter((x) => x.bom).sort((a, b) => b.peso - a.peso); const ruins = mudou.filter((x) => !x.bom).sort((a, b) => b.peso - a.peso);
  const tem = (k: string) => ruins.some((x) => x.chave === k);
  const foco = tem('mlg') && !tem('gordura') ? 'proteína em todas as refeições e treino de força pesado, para não perder músculo.'
    : tem('mlg') ? 'dormir bem, bater a proteína do dia e não faltar aos treinos de força.'
      : tem('gordura') || tem('cintura') || tem('visceral') ? 'a dieta do dia a dia e 2 ou 3 cardios por semana. O treino de força continua igual.'
        : bons.length ? 'manter o que está fazendo. Está funcionando.' : 'subir um pouco a carga ou as repetições e seguir a dieta por mais 4 semanas.';
  return {
    desde: dataBr(antes.data),
    melhorou: bons.length ? `${lista(bons.slice(0, 3).map(texto))}.` : 'nenhum número melhorou de forma clara desta vez.',
    piorou: ruins.length ? `${lista(ruins.slice(0, 3).map(texto))}.` : 'nada piorou.',
    foco,
  };
}
