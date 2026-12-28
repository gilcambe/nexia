import { useEffect, useState } from 'react';
import Card from '@/components/base/Card';
import Divulgar from '@/pages/coach/components/Divulgar';
import { ganhoDoCoach, linkDaLoja, kernexConfig, kernexFila, type KernexDoCoach } from '@/lib/coach/negocio';
import { reais } from '@/lib/ferramentas/pix';

const campo = 'mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-2.5 py-2 text-sm text-foreground-900';

// Programas dos coaches (23/12/2026): cada linha é o conteúdo de UM coach. O dono cria o produto na Hotmart/Kiwify
// com o coach como coprodutor e cola aqui o código e o link; preço e comissão podem mudar a qualquer hora.
export default function KernexVendas() {
  const [lista, setLista] = useState<KernexDoCoach[] | null>(null);
  const [ed, setEd] = useState<KernexDoCoach | null>(null);
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { kernexFila().then(setLista).catch((e: Error) => setErro(e.message)); }, []);
  const salvar = async () => {
    if (!ed) return;
    setErro(''); setMsg(''); setSalvando(true);
    try {
      setLista(await kernexConfig({ id: ed.id, comissao: ed.comissao, preco: ed.preco, linkVenda: ed.linkVenda, produto: ed.produto, produto2: ed.produto2 || '' }));
      setMsg(ed.linkVenda ? 'Salvo. Está na loja do coach.' : 'Salvo. Falta o link para vender.'); setEd(null);
    } catch (e) { setErro((e as Error).message); } finally { setSalvando(false); }
  };
  const paraDivulgar = (lista ?? []).filter((p) => p.liberado && p.loja).map((p) => ({ id: p.id, titulo: p.titulo, preco: p.precoVenda || p.preco, semanas: p.semanas, coach: p.coach, responsavel: p.responsavel, link: linkDaLoja(p.loja) }));
  return (<>
    <Divulgar itens={paraDivulgar} />
    <Card>
      <div data-testid="kernex-vendas">
        <h2 className="font-semibold text-foreground-900">Programas dos coaches</h2>
        <p className="text-sm text-foreground-500">Cada um tem o conteúdo, o CREF e os alunos de um coach só. A Hotmart/Kiwify divide o dinheiro.</p>
        {msg && <p role="status" className="mt-2 rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
        {erro && <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
        {lista && !lista.length && <p className="mt-2 text-sm text-foreground-500">Nenhum coach assinou um programa pronto ainda.</p>}
        <ul className="mt-3 space-y-2">
          {lista?.map((p) => (
            <li key={p.id} className="rounded-xl bg-background-100 p-3 text-sm" data-testid="kernex-item">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground-950">{p.titulo}</p>
                  <p className="text-xs text-foreground-600">{p.coach} · {p.responsavel}</p>
                  <p className="mt-1 text-xs text-foreground-600">{reais(p.preco)} · coach {p.comissao}% · {p.vendas} venda{p.vendas === 1 ? '' : 's'}</p>
                  <p className={`mt-1 text-xs font-semibold ${p.liberado ? 'text-emerald-700' : 'text-amber-700'}`}>{!p.liberado ? 'Falta criar o produto e colar o link' : p.precoVenda !== p.preco ? `O coach mudou o preço: na plataforma está ${reais(p.precoVenda || 0)}` : 'À venda'}</p>
                </div>
                <button type="button" onClick={() => { setEd(ed?.id === p.id ? null : p); setErro(''); setMsg(''); }} className="shrink-0 px-2 py-1 text-xs font-semibold text-primary-700">{ed?.id === p.id ? 'Fechar' : 'Editar'}</button>
              </div>
              {ed?.id === p.id && (
                <div className="mt-3 space-y-2 border-t border-background-200 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs font-semibold text-foreground-600">Preço (R$)<input data-testid="kernex-preco" type="number" inputMode="decimal" min={1} step="0.01" value={ed.preco || ''} onChange={(e) => setEd({ ...ed, preco: Number(e.target.value) })} className={campo} /></label>
                    <label className="text-xs font-semibold text-foreground-600">Parte do coach (%)<input data-testid="kernex-comissao" type="number" inputMode="numeric" min={1} max={90} value={ed.comissao || ''} onChange={(e) => setEd({ ...ed, comissao: Number(e.target.value) })} className={campo} /></label>
                  </div>
                  <p className="text-xs text-foreground-600">Coach {reais(ganhoDoCoach(ed.preco, ed.comissao))} · você {reais(ed.preco - ganhoDoCoach(ed.preco, ed.comissao))}, antes da taxa. Ponha o mesmo preço e a mesma porcentagem na plataforma: é ela que paga.</p>
                  <label className="block text-xs font-semibold text-foreground-600">Código do produto<input data-testid="kernex-produto" value={ed.produto} onChange={(e) => setEd({ ...ed, produto: e.target.value })} maxLength={60} className={campo} /></label>
                  <label className="block text-xs font-semibold text-foreground-600">Link de venda (Hotmart ou Kiwify)<input data-testid="kernex-link" value={ed.linkVenda} onChange={(e) => setEd({ ...ed, linkVenda: e.target.value })} maxLength={400} placeholder="https://" className={campo} /></label>
                  <label className="block text-xs font-semibold text-foreground-600">Código na outra plataforma (opcional)<input data-testid="kernex-produto2" value={ed.produto2 || ''} onChange={(e) => setEd({ ...ed, produto2: e.target.value })} maxLength={60} className={campo} /><span className="font-normal text-foreground-500">Se o link acima é da Hotmart, este é o código da Kiwify (ou o contrário). A compra feita lá cai neste mesmo coach.</span></label>
                  <button type="button" disabled={salvando} onClick={() => void salvar()} className="w-full rounded-xl bg-primary-500 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{salvando ? 'Salvando...' : 'Salvar'}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  </>);
}
