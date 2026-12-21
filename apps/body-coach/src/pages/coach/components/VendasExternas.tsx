// Venda pela Hotmart ou Kiwify (21/12/2026): o coach copia o endereço de aviso, cola na plataforma
// e liga cada programa ao código do produto lá. Quem compra recebe no app ao entrar com o mesmo e-mail.
import { useEffect, useState } from 'react';
import { enderecoAviso, salvarHottok, verVendasConfig, type VendasConfig } from '@/lib/coach/negocio';

const STATUS: Record<string, string> = { aprovado: 'aguardando a pessoa entrar no app', sem_programa: 'nenhum programa com esse código', reembolsado: 'reembolsado (acesso retirado)', conflito: 'não entregue (veja o aviso)' };

export default function VendasExternas() {
  const [cfg, setCfg] = useState<VendasConfig | null>(null);
  const [aberto, setAberto] = useState(false);
  const [hottok, setHottok] = useState('');
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => { if (aberto && !cfg) verVendasConfig().then(setCfg).catch((e) => setErro(e instanceof Error ? e.message : 'Não deu para carregar.')); }, [aberto, cfg]);
  const url = cfg ? enderecoAviso(cfg.caminho) : '';
  const copiar = () => { void navigator.clipboard?.writeText(url).then(() => setMsg('Endereço copiado.')).catch(() => setMsg('Copie o endereço acima.')); };

  return (
    <div className="rounded-2xl border border-background-200 bg-background-50 p-3" data-testid="vendas-externas">
      <button type="button" onClick={() => setAberto(!aberto)} className="flex w-full items-center justify-between text-left">
        <span><span className="block text-sm font-semibold text-foreground-950">Vender também pela Hotmart ou Kiwify</span>
          <span className="block text-xs text-foreground-500">Use os afiliados delas; quem compra recebe o programa no app sozinho.</span></span>
        <i className={`ri-arrow-${aberto ? 'up' : 'down'}-s-line text-lg text-foreground-500`}></i>
      </button>
      {aberto && (
        <div className="mt-3 space-y-3 text-sm">
          {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-600">{erro}</p>}
          {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-accent-800">{msg}</p>}
          {!cfg && !erro && <p className="text-foreground-500">Carregando...</p>}
          {cfg && (<>
            <ol className="list-decimal space-y-1 pl-5 text-foreground-700">
              <li>Crie o produto na Hotmart ou na Kiwify (preço e afiliados ficam lá).</li>
              <li>Copie o endereço abaixo e cole em <b>Webhook</b> (Hotmart: Ferramentas › Webhook; Kiwify: Apps › Webhooks), marcando compra aprovada e reembolso.</li>
              <li>Aqui embaixo, em <b>Editar</b> do programa, cole o código do produto lá.</li>
            </ol>
            <div>
              <p className="text-xs font-semibold text-foreground-600">Endereço de aviso (é secreto: não mostre a ninguém)</p>
              <p className="mt-1 break-all rounded-lg bg-background-100 p-2 font-mono text-xs text-foreground-800" data-testid="endereco-aviso">{url}</p>
              <button type="button" onClick={copiar} className="mt-2 w-full rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white">Copiar endereço</button>
            </div>
            <label className="block text-xs font-semibold text-foreground-600">Hottok da Hotmart (opcional, mais segurança)
              <input value={hottok} onChange={(e) => setHottok(e.target.value)} placeholder={cfg.temHottok ? 'Já guardado. Cole outro para trocar.' : 'Cole o Hottok da Hotmart'} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2 text-sm" />
              <button type="button" disabled={!hottok.trim()} onClick={() => void salvarHottok(hottok.trim()).then((c) => { setCfg(c); setHottok(''); setMsg('Hottok guardado.'); }).catch((e) => setErro(e instanceof Error ? e.message : 'Não salvou.'))} className="mt-2 rounded-lg border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700 disabled:opacity-50">Guardar Hottok</button>
            </label>
            <div>
              <p className="text-xs font-semibold text-foreground-600">Vendas que chegaram</p>
              {cfg.vendas.length ? (
                <ul className="mt-1 space-y-1" data-testid="vendas-lista">
                  {cfg.vendas.map((v) => (
                    <li key={v.id} className="rounded-lg bg-background-100 px-2 py-1.5 text-xs">
                      <b>{v.nome || v.email}</b> · {v.titulo || `produto ${v.produto}`} · {v.plataforma === 'hotmart' ? 'Hotmart' : 'Kiwify'}
                      <span className="block text-foreground-500">{v.entregue ? 'entregue no app' : STATUS[v.status] || v.status} · {new Date(v.em).toLocaleDateString('pt-BR')}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-1 text-xs text-foreground-500">Nenhuma venda ainda.</p>}
            </div>
          </>)}
        </div>
      )}
    </div>
  );
}
