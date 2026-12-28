// Exercícios criados pelo coach (ex.: "Supino inclinado pronado"). O aluno do coach vê a mesma lista
// e a mídia (vídeo ou foto) que o coach mandou para cada um.
import { chatApi } from '@/lib/chat';
import { lerComoTexto, MAX_CHARS } from '@/lib/gravar';

export interface MeuExercicio { id: string; nome: string; grupo: string; dica: string; em?: number }

let cache: MeuExercicio[] | null = null;
let pedido: Promise<MeuExercicio[]> | null = null;

const semAcento = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Lista do coach (ou, para o aluno, a do coach dele). Guarda durante a sessão. */
export function listarMeus(forcar = false): Promise<MeuExercicio[]> {
  if (cache && !forcar) return Promise.resolve(cache);
  if (pedido && !forcar) return pedido;
  pedido = chatApi<{ itens: MeuExercicio[] }>({ acao: 'meus_ex_listar' })
    .then((r) => { cache = Array.isArray(r.itens) ? r.itens : []; return cache; })
    .catch(() => cache ?? [])
    .finally(() => { pedido = null; });
  return pedido;
}

export async function salvarMeu(dados: { id?: string; nome: string; grupo: string; dica?: string }): Promise<MeuExercicio> {
  const r = await chatApi<{ item: MeuExercicio }>({ acao: 'meus_ex_salvar', ...dados });
  cache = [...(cache ?? []).filter((e) => e.id !== r.item.id), r.item];
  return r.item;
}

export async function apagarMeu(id: string): Promise<void> {
  await chatApi({ acao: 'meus_ex_apagar', id });
  cache = (cache ?? []).filter((e) => e.id !== id);
}

/** Busca simples pelos exercícios do coach (palavras em qualquer ordem, sem acento). */
export function buscarMeus(lista: MeuExercicio[], texto: string, grupo = ''): MeuExercicio[] {
  const pal = semAcento(texto).split(/\s+/).filter(Boolean);
  return lista.filter((e) => (!grupo || e.grupo === grupo) && pal.every((p) => semAcento(e.nome).includes(p)));
}

export const ehFoto = (v: string | null | undefined): v is string => typeof v === 'string' && v.startsWith('data:image/');

/** Foto do exercício reduzida no próprio aparelho (JPEG até 1000 px), para caber no banco grátis. */
export async function fotoReduzida(arquivo: Blob): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    await new Promise<void>((ok, erro) => {
      img.onload = () => ok();
      img.onerror = () => erro(new Error('Não consegui abrir essa foto. Tente uma foto JPG ou PNG.'));
      img.src = url;
    });
    for (const lado of [1000, 800, 600, 400]) {
      const esc = Math.min(1, lado / Math.max(img.naturalWidth || lado, img.naturalHeight || lado));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * esc));
      c.height = Math.max(1, Math.round(img.naturalHeight * esc));
      const ctx = c.getContext('2d');
      if (!ctx) break;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.8));
      if (!blob) continue;
      const txt = await lerComoTexto(blob);
      if (txt.length <= MAX_CHARS) return txt;
    }
    throw new Error('A foto ficou grande demais. Tente outra.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
