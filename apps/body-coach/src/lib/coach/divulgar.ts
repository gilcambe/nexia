// Divulgar hoje (24/12/2026): o app monta sozinho a arte e o texto de um programa à venda; a pessoa só toca em Postar.
// Nada de promessa de resultado (regra dos anúncios de saúde e do CREF): fala do que vem no programa.
import { chatApi } from '@/lib/chat';
import { reais } from '@/lib/ferramentas/pix';
import { carregarMidia, desenharTextos, TAMANHO, type Formato } from '@/lib/postInstagram';

export interface ItemDivulgar { id: string; titulo: string; preco: number; semanas: number; coach: string; responsavel: string; link: string }
export interface ProgramaVitrine { id: string; titulo: string; preco: number; semanas: number; responsavel: string; coach: string; codigo: string }

export const programasVitrine = () => chatApi<{ programas: ProgramaVitrine[] }>({ acao: 'programas_vitrine' }).then((r) => r.programas);

export const ABERTURAS = [
  'Treino pronto, no celular, com vídeo de cada exercício.',
  'Você não precisa montar o treino: ele já vem pronto.',
  'Um treino organizado, semana a semana, para seguir no seu ritmo.',
  'Quer treinar e não sabe por onde começar? Comece por aqui.',
  'Seu treino no bolso: abra o app e siga o passo a passo.',
];

const numeroDoDia = (dia: Date) => Math.floor(Date.UTC(dia.getFullYear(), dia.getMonth(), dia.getDate()) / 86400000);

/** Programa do dia: muda sozinho a cada dia; "Outra arte" soma no pulo. */
export function itemDoDia<T>(itens: T[], dia: Date, pulo = 0): T | null {
  return itens.length ? itens[(numeroDoDia(dia) + pulo) % itens.length] : null;
}

export function textoDoPost(p: ItemDivulgar, dia: Date, pulo = 0): string {
  return [ABERTURAS[(numeroDoDia(dia) + pulo) % ABERTURAS.length], '', `🏋️ ${p.titulo}`, `📅 ${p.semanas} semanas · ${reais(p.preco)}`, ...(p.responsavel ? [`✅ Responsável técnico: ${p.responsavel}`] : []), '', `👉 ${p.link}`].join('\n');
}

export async function desenharDivulgar(c: HTMLCanvasElement, p: ItemDivulgar, formato: Formato, dia: Date, pulo = 0): Promise<void> {
  const foto = await carregarMidia({ id: 'fundo', tipo: 'foto', url: `${import.meta.env.BASE_URL}abertura/${(numeroDoDia(dia) + pulo) % 2 ? 'm5' : 'f5'}.webp` }) as HTMLImageElement;
  const { w, h } = TAMANHO[formato];
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Este aparelho não consegue montar a imagem.');
  ctx.fillStyle = '#141414';
  ctx.fillRect(0, 0, w, h);
  // A figura fica inteira na parte de cima, sem esticar; o texto ocupa a parte de baixo.
  const alt = h * 0.74;
  const larg = alt * (foto.naturalWidth / foto.naturalHeight);
  const e = Math.max(1, w / larg);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(foto, (w - larg * e) / 2, 0, larg * e, alt * e);
  const g = ctx.createLinearGradient(0, h * 0.35, 0, h * 0.72);
  g.addColorStop(0, 'rgba(12,12,12,0)');
  g.addColorStop(1, 'rgba(12,12,12,0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h * 0.35, w, h);
  desenharTextos(ctx, w, h, { titulo: p.titulo, frase: `Com ${p.coach}`, numeros: [{ valor: reais(p.preco), rotulo: '' }, { valor: String(p.semanas), rotulo: 'semanas' }, { valor: 'Vídeo', rotulo: 'em cada exercício' }], selo: p.link });
}
