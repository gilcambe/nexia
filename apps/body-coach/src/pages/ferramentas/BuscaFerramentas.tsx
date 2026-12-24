import { Link } from 'react-router-dom';
import { MAX_RECENTES, procurar, recentes, type Achavel } from '@/lib/ferramentas/busca';

// Uma caixa para achar qualquer função do app e, embaixo, as que a pessoa mais abre.
export default function BuscaFerramentas({ itens, texto, onTexto }: { itens: Achavel[]; texto: string; onTexto: (t: string) => void }) {
  const achados = texto.trim() ? procurar(itens, texto) : recentes().map((to) => itens.find((i) => i.to === to)).filter((i): i is Achavel => !!i).slice(0, MAX_RECENTES);
  return (
    <div className="space-y-2" data-testid="busca-ferramentas">
      <label className="flex items-center gap-2 rounded-xl border border-background-200 bg-background-50 px-3">
        <i className="ri-search-line text-lg text-foreground-500"></i>
        <input type="search" value={texto} onChange={(e) => onTexto(e.target.value)} placeholder="O que você procura? Ex.: dieta, dor, corrida" aria-label="Procurar no app" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" />
      </label>
      {!texto.trim() && achados.length > 0 && <p className="text-xs font-semibold text-foreground-500">Abertas por último</p>}
      {!!texto.trim() && !achados.length && <p className="py-2 text-sm text-foreground-600">Não achei "{texto.trim()}". Tente outra palavra ou olhe as abas.</p>}
      {achados.length > 0 && (
        <ul className={texto.trim() ? 'space-y-1' : 'grid grid-cols-2 gap-x-3'}>
          {achados.map((f) => (
            <li key={f.to} className="border-b border-background-200">
              <Link to={f.to} className="flex items-center gap-2 py-2.5 active:opacity-70">
                <i className={`${f.icone} w-5 shrink-0 text-center text-base text-primary-600`}></i>
                <span className="min-w-0 flex-1 text-[13px] font-medium leading-tight text-foreground-900">{f.nome}{texto.trim() && <span className="block text-xs font-normal text-foreground-600">{f.desc}</span>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
