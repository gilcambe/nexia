// Atualização do app (21/12/2026): a conferência automática (main.tsx) e o botão "Procurar atualização" do Perfil
// usam a mesma regra: compara o arquivo principal do index.html no ar com o que está aberto.
export const VERSAO_APP: string = __VERSAO__;

const arquivoAtual = (): string | undefined => Array.from(document.scripts).map((sc) => sc.src).find((u) => /\/assets\/index-[^/]+\.js/.test(u));

export async function haVersaoNova(): Promise<boolean> {
  const atual = arquivoAtual();
  if (!atual) return false;
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}index.html?v=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return false;
    const m = /\/assets\/index-[^"'/]+\.js/.exec(await r.text());
    return !!m && !atual.endsWith(m[0]);
  } catch { return false; }
}

// Pega a versão nova e abre de novo (o login e as preferências ficam).
export async function abrirVersaoNova(): Promise<void> {
  try { const regs = await navigator.serviceWorker?.getRegistrations(); await Promise.all((regs ?? []).map((g) => g.update())); } catch { /* sem SW */ }
  location.reload();
}
