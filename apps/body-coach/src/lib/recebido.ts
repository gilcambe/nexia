// Arquivo compartilhado de outro app (ex.: a dieta que chegou no WhatsApp › Compartilhar › Body Coach).
// O sw.js guarda o que chegou em CAIXA; aqui a tela escolhida pega e esvazia.
const CAIXA = 'bc-recebido';
export async function temRecebido(): Promise<string[]> {
  if (typeof caches === 'undefined') return [];
  const c = await caches.open(CAIXA);
  const nomes = await Promise.all((await c.keys()).map(async (k) => (await c.match(k))?.headers.get('x-nome') ?? ''));
  return nomes.filter(Boolean).map((n) => decodeURIComponent(n));
}
export async function pegarRecebidos(): Promise<File[]> {
  if (typeof caches === 'undefined') return [];
  const c = await caches.open(CAIXA);
  const arquivos: File[] = [];
  for (const k of await c.keys()) {
    const r = await c.match(k);
    if (r) arquivos.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nome') || 'arquivo'), { type: r.headers.get('content-type') || '' }));
    await c.delete(k);
  }
  return arquivos;
}
export const veioCompartilhado = () => new URLSearchParams(window.location.search).get('recebido') === '1';
