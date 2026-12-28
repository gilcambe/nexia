// Baixar um vídeo do app (guardado como data URL) de um jeito que funciona no celular (12/12/2026).
// O "Baixar" do próprio player não funciona com esse tipo de vídeo, por isso o player esconde o dele
// (controlsList="nodownload") e o app mostra este botão. No iPhone/Android abre o "Salvar vídeo"
// do celular (compartilhar arquivo); no computador baixa o arquivo direto.

export function nomeArquivo(nome: string, tipo: string): string {
  const base = (nome || 'video').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'video';
  return `${base}.${tipo.includes('mp4') ? 'mp4' : 'webm'}`;
}

export function blobDoTexto(dataUrl: string): Blob {
  const i = dataUrl.indexOf(',');
  const tipo = (dataUrl.slice(5, i).split(';')[0]) || 'video/webm';
  const bin = atob(dataUrl.slice(i + 1));
  const u8 = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k += 1) u8[k] = bin.charCodeAt(k);
  return new Blob([u8], { type: tipo });
}

/** Devolve 'compartilhado' (abriu o salvar do celular), 'baixado' ou 'cancelado'. */
export async function baixarVideo(dataUrl: string, nome: string): Promise<'compartilhado' | 'baixado' | 'cancelado'> {
  const blob = blobDoTexto(dataUrl);
  const arquivo = new File([blob], nomeArquivo(nome, blob.type), { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const celular = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (celular && nav.canShare?.({ files: [arquivo] }) && nav.share) {
    try { await nav.share({ files: [arquivo], title: nome }); return 'compartilhado'; }
    catch (e) { if ((e as Error).name === 'AbortError') return 'cancelado'; /* cai para o download */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = arquivo.name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'baixado';
}
