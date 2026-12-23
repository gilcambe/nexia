import { useState } from 'react';
import { ganhoDoCoach, type Programa } from '@/lib/coach/negocio';
import { reais } from '@/lib/ferramentas/pix';

// Situação do programa pronto KERNEX deste coach: preparando a venda ou no ar, com o link para divulgar.
export default function ProgramaKernex({ p }: { p: Programa }) {
  const [copiado, setCopiado] = useState(false);
  const link = p.linkVenda;
  if (!link || !p.precoVenda) return <p className="mt-2 rounded-lg bg-secondary-50 px-3 py-2 text-xs text-secondary-900" data-testid="kernex-situacao">⏳ Preparando a página de venda. Você recebe um aviso quando estiver no ar.</p>;
  const copiar = () => { void navigator.clipboard?.writeText(link).then(() => setCopiado(true)).catch(() => undefined); };
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-accent-50 p-3 text-xs text-accent-800" data-testid="kernex-situacao">
      <p><b>À venda por {reais(p.precoVenda)}.</b> Você ganha cerca de {reais(ganhoDoCoach(p.precoVenda, p.comissao))} por venda ({p.comissao}%), antes da taxa. A plataforma paga direto para você.</p>
      {p.preco !== p.precoVenda && <p>O preço novo ({reais(p.preco)}) passa a valer quando for atualizado na plataforma.</p>}
      <div className="grid grid-cols-2 gap-2 font-semibold">
        <button type="button" onClick={copiar} className="rounded-lg bg-primary-500 px-2 py-2 text-white">{copiado ? 'Copiado' : 'Copiar link'}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${p.titulo}: ${link}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-background-200 bg-background-50 px-2 py-2 text-center text-foreground-700">WhatsApp</a>
      </div>
    </div>
  );
}
