import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { useNutrition } from '@/components/feature/NutritionContext';
import { dietasDosDias } from '@/lib/cicloDieta';
import { hojeDaDieta } from '@/lib/diaDieta';
import { listaDaSemana } from '@/lib/ferramentas/listaCompras';
import { listaDosPlanos } from '@/lib/ferramentas/porcoes';
import { reais } from '@/lib/ferramentas/pix';
import { linkMercadoLivre } from '@/lib/ferramentas/loja';

export default function ListaCompras() {
  const { user, profile } = useAuth();
  const { targets } = useNutrition();
  const ob = profile?.onboarding as Record<string, unknown> | undefined;
  const itens = useMemo(() => {
    if (profile?.plano_nutri?.refeicoes?.length) return listaDosPlanos(dietasDosDias(profile.plano_nutri, profile.ciclo_dieta, hojeDaDieta(profile), 7));
    if (!ob) return [];
    return listaDaSemana(ob, { kcal: targets.calories, proteina: targets.protein, carbo: targets.carbs, gordura: targets.fat }, profile?.alimentos_evitar ?? []);
  }, [ob, targets, profile]);
  const chave = user ? `bc_compras_${user.id}` : '';
  const [marcados, setMarcados] = useState<string[]>([]);
  useEffect(() => {
    try { setMarcados(chave ? JSON.parse(localStorage.getItem(chave) || '[]') : []); } catch { setMarcados([]); }
  }, [chave]);
  const marcar = (id: string) => {
    const l = marcados.includes(id) ? marcados.filter((x) => x !== id) : [...marcados, id];
    setMarcados(l);
    try { if (chave) localStorage.setItem(chave, JSON.stringify(l)); } catch { /* sem armazenamento */ }
  };
  // Preço que a pessoa pagou no mercado dela: fica guardado para a próxima lista.
  const chavePreco = user ? `bc_precos_${user.id}` : '';
  const [precos, setPrecos] = useState<Record<string, string>>({});
  const [comPreco, setComPreco] = useState(false);
  useEffect(() => { try { setPrecos(chavePreco ? JSON.parse(localStorage.getItem(chavePreco) || '{}') : {}); } catch { setPrecos({}); } }, [chavePreco]);
  const mudarPreco = (id: string, v: string) => { const n = { ...precos, [id]: v.replace(/[^\d,.]/g, '').slice(0, 8) }; setPrecos(n); try { if (chavePreco) localStorage.setItem(chavePreco, JSON.stringify(n)); } catch { /* sem armazenamento */ } };
  const total = itens.reduce((s, i) => s + (Number((precos[i.id] || '').replace(/\./g, (_m, p, t: string) => (t.includes(',') ? '' : '.')).replace(',', '.')) || 0), 0);
  const semPreco = itens.filter((i) => !precos[i.id]).length;
  const texto = () => {
    const grupos = [...new Set(itens.map((i) => i.grupo))];
    return 'Lista de compras da semana (Body Coach)\n' + grupos.map((g) => `\n${g}\n` + itens.filter((i) => i.grupo === g).map((i) => `- ${i.nome}: ${i.total}`).join('\n')).join('\n');
  };
  const [copiado, setCopiado] = useState(false);
  const compartilhar = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: 'Lista de compras', text: texto() }); return; }
    } catch { return; }
    try { await navigator.clipboard.writeText(texto()); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { /* sem área de transferência */ }
  };

  if (!itens.length) {
    return (
      <Card>
        <p className="text-sm text-foreground-600">Ainda não há dieta para montar a lista. Responda o questionário ou importe o plano do seu nutricionista.</p>
        <Link to="/nutrition" className="mt-3 inline-block rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50 dark:text-foreground-950">Ir para Nutrição</Link>
      </Card>
    );
  }
  const grupos = [...new Set(itens.map((i) => i.grupo))];
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button type="button" onClick={() => void compartilhar()} className="flex-1 rounded-xl bg-primary-500 py-3 text-sm font-semibold text-background-50 dark:text-foreground-950"><i className="ri-share-line mr-1"></i>{copiado ? 'Copiado!' : 'Enviar no WhatsApp'}</button>
        <button type="button" onClick={() => { setMarcados([]); try { localStorage.removeItem(chave); } catch { /* */ } }} className="rounded-xl border border-background-300 px-4 py-3 text-sm font-semibold text-foreground-600">Limpar</button>
      </div>
      <div className="flex items-center gap-3 rounded-2xl border border-[#ffe600]/40 bg-[#ffe600]/10 p-3" data-testid="carrinho-ml">
        <i className="ri-shopping-cart-2-fill text-2xl text-[#ffe600]"></i>
        <p className="min-w-0 flex-1 text-xs text-foreground-700"><strong className="block text-sm text-foreground-950">Carrinho pronto da sua dieta</strong>Toque no carrinho amarelo de cada item para comprar online e receber em casa.</p>
      </div>
      <p className="text-xs text-foreground-500">{profile?.plano_nutri ? 'Total para os próximos 7 dias da sua dieta. Legumes e folhas são à parte.' : 'Quantidades para 7 dias do seu cardápio, já arredondadas.'} {marcados.length}/{itens.length} no carrinho.</p>
      <div className="flex items-center gap-3 rounded-2xl border border-background-200 p-3" data-testid="total-compra">
        <p className="min-w-0 flex-1 text-sm text-foreground-900">{total > 0 ? <><b>Total: {reais(total)}</b>{semPreco > 0 && <span className="block text-xs text-foreground-600">{semPreco} {semPreco === 1 ? 'item sem preço' : 'itens sem preço'}</span>}</> : 'Quer saber quanto vai gastar? Anote o preço de cada item.'}</p>
        <button type="button" aria-pressed={comPreco} onClick={() => setComPreco(!comPreco)} className="shrink-0 rounded-xl border border-primary-300 px-3 py-2 text-xs font-semibold text-primary-700">{comPreco ? 'Pronto' : 'Anotar preços'}</button>
      </div>
      {grupos.map((g) => (
        <Card key={g} padding="p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-400">{g}</h2>
          <ul className="divide-y divide-background-200">
            {itens.filter((i) => i.grupo === g).map((i) => {
              const ok = marcados.includes(i.id);
              return (
                <li key={i.id} className="flex items-center gap-2">
                  <button type="button" onClick={() => marcar(i.id)} aria-pressed={ok} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${ok ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-background-300 text-transparent'}`}><i className="ri-check-line"></i></span>
                    <span className={`flex-1 text-sm ${ok ? 'text-foreground-400 line-through' : 'text-foreground-900'}`}>{i.nome}</span>
                    <span className="text-sm font-semibold text-foreground-700">{i.total}</span>
                  </button>
                  {comPreco && <input inputMode="decimal" value={precos[i.id] ?? ''} onChange={(e) => mudarPreco(i.id, e.target.value)} placeholder="R$" aria-label={`Preço de ${i.nome}`} className="w-16 rounded-lg border border-background-200 bg-background-50 px-2 py-1.5 text-right text-sm" />}
                  <a href={linkMercadoLivre(i.nome)} target="_blank" rel="noopener sponsored" aria-label={`Comprar ${i.nome} online`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ffe600] text-[#2d3277]"><i className="ri-shopping-cart-2-line"></i></a>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}
