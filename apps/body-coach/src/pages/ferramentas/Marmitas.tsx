import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { useNutrition } from '@/components/feature/NutritionContext';
import { dietasDosDias } from '@/lib/cicloDieta';
import { hojeDaDieta } from '@/lib/diaDieta';
import { ehSuplemento, soSuplementos } from '@/lib/suplementosDaDieta';
import { somarItens } from '@/lib/ferramentas/porcoes';
import { planosSugeridos } from '@/lib/ferramentas/listaCompras';

// Marmitas (24/12/2026): escolhe as refeições e os dias; o app diz quanto cozinhar e quanto vai em cada pote.
export default function Marmitas() {
  const { profile } = useAuth();
  const { targets } = useNutrition();
  // Sem dieta importada, vale o cardápio que o app monta pelo questionário (o mesmo da lista de compras).
  const importada = profile?.plano_nutri?.refeicoes?.length ? profile.plano_nutri : null;
  const semana = useMemo(() => {
    if (importada) return dietasDosDias(importada, profile?.ciclo_dieta, hojeDaDieta(profile), 7);
    const ob = profile?.onboarding as Record<string, unknown> | undefined;
    return ob ? planosSugeridos(ob, { kcal: targets.calories, proteina: targets.protein, carbo: targets.carbs, gordura: targets.fat }, profile?.alimentos_evitar ?? []) : [];
  }, [importada, profile, targets]);
  const nomes = useMemo(() => ((importada ?? semana[0])?.refeicoes ?? []).filter((r) => !soSuplementos(r)).map((r) => r.nome), [importada, semana]);
  const [escolhidas, setEscolhidas] = useState<string[] | null>(null);
  const [dias, setDias] = useState(4);
  const [pessoas, setPessoas] = useState(1);
  const [aviso, setAviso] = useState('');
  if (!nomes.length) return (
    <Card><p className="text-sm text-foreground-600">Responda o questionário ou importe a sua dieta para o app calcular as marmitas.</p>
      <Link to="/nutrition?aba=cardapio" className="mt-3 inline-block rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50">Ir para Nutrição</Link></Card>
  );
  const quais = escolhidas ?? nomes.filter((n) => /almo[cç]o|jantar/i.test(n));
  const planos = semana.slice(0, dias);
  const potes = Array.from({ length: pessoas }, () => planos).flat().flatMap((p) => p.refeicoes.filter((r) => quais.includes(r.nome)).map((r) => ({ nome: r.nome, itens: r.itens.filter((i) => !ehSuplemento(i)) })));
  const total = somarItens(potes.flatMap((p) => p.itens));
  // Potes iguais juntos: "8 potes: Arroz 280g..." (no rodízio pode haver mais de um tipo).
  const tipos = new Map<string, { nomes: Set<string>; n: number; itens: typeof potes[number]['itens'] }>();
  for (const p of potes) { const k = JSON.stringify(p.itens); const t = tipos.get(k); if (t) { t.n += 1; t.nomes.add(p.nome); } else tipos.set(k, { nomes: new Set([p.nome]), n: 1, itens: p.itens }); }
  const texto = () => [`Marmitas para ${dias} dias (Body Coach)`, '', 'Cozinhar:', ...total.map((t) => `- ${t.nome}: ${t.total}`), ...[...tipos.values()].flatMap((t) => ['', `${t.n} potes de ${[...t.nomes].join(' e ')}:`, ...t.itens.map((i) => `- ${i.nome}${i.qtd ? `: ${i.qtd}` : ''}`)])].join('\n');
  const mandar = async () => {
    try { if (navigator.share) { await navigator.share({ title: 'Marmitas', text: texto() }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(texto()); setAviso('Lista copiada.'); } catch { setAviso('Não consegui copiar.'); }
  };
  return (
    <div className="space-y-3" data-testid="marmitas">
      <Card padding="p-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Refeições nas marmitas">
          {nomes.map((n) => { const on = quais.includes(n); return <button key={n} type="button" aria-pressed={on} onClick={() => setEscolhidas(on ? quais.filter((x) => x !== n) : [...quais, n])} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${on ? 'bg-primary-500 text-background-50' : 'border border-background-200 text-foreground-700'}`}>{n}</button>; })}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-foreground-800">Para<select value={pessoas} onChange={(e) => setPessoas(Number(e.target.value))} aria-label="Quantas pessoas" className="rounded-lg border border-background-200 bg-background-50 px-2 py-2 text-sm">{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n === 1 ? 'só eu' : `${n} pessoas`}</option>)}</select></label>
        <div className="mt-3 flex items-center gap-3 text-sm font-semibold text-foreground-900">
          <button type="button" aria-label="Menos dias" disabled={dias <= 1} onClick={() => setDias(dias - 1)} className="h-10 w-10 rounded-lg bg-background-100 text-lg disabled:opacity-40">−</button>
          <span>{dias} dia{dias > 1 ? 's' : ''} · {potes.length} pote{potes.length === 1 ? '' : 's'}</span>
          <button type="button" aria-label="Mais dias" disabled={dias >= 7} onClick={() => setDias(dias + 1)} className="h-10 w-10 rounded-lg bg-background-100 text-lg disabled:opacity-40">+</button>
        </div>
      </Card>
      {potes.length > 0 && <>
        <Card padding="p-3">
          <h2 className="font-heading text-base font-semibold text-foreground-950">Prepare tudo de uma vez</h2>
          <ul className="mt-1 divide-y divide-background-200">{total.map((t) => <li key={t.id} className="flex justify-between gap-3 py-2 text-sm text-foreground-900"><span>{t.nome}</span><b className="shrink-0">{t.total}</b></li>)}</ul>
        </Card>
        {[...tipos.values()].map((t, i) => (
          <Card key={i} padding="p-3">
            <h2 className="font-heading text-base font-semibold text-foreground-950">Em cada pote ({t.n} de {[...t.nomes].join(' e ')})</h2>
            <ul className="mt-1 text-sm text-foreground-800">{t.itens.map((x) => <li key={x.nome} className="flex justify-between gap-3 py-1"><span>{x.nome}</span><span className="shrink-0">{x.qtd}</span></li>)}</ul>
          </Card>
        ))}
        <button type="button" onClick={() => void mandar()} className="w-full rounded-xl bg-primary-500 py-3 text-sm font-semibold text-background-50"><i className="ri-share-line mr-1"></i>Mandar a lista</button>
        {aviso && <p role="status" className="text-center text-sm text-primary-700">{aviso}</p>}
        <p className="text-xs text-foreground-600">{dias > 3 ? 'Deixe na geladeira os potes dos 3 primeiros dias e congele os outros. ' : ''}Os pesos são os da sua dieta. Fruta fresca, folhas e azeite ficam melhores fora do pote.</p>
      </>}
    </div>
  );
}
