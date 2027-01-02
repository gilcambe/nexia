import { useEffect, useRef, useState } from 'react';
import Card from '@/components/base/Card';
import { ehDonoGuardado } from '@/lib/verComo';
import { avisar } from '@/lib/dialogo';
import {
  listarParceiros, listarTodosParceiros, salvarParceiros, parceiroLimpo, linkWhatsapp,
  type Parceiro,
} from '@/lib/parcerias/parceiros';

function useEhDono(): boolean {
  const [dono, setDono] = useState(() => ehDonoGuardado());
  useEffect(() => {
    const ler = () => setDono(ehDonoGuardado());
    window.addEventListener('bc-eh-dono', ler);
    return () => window.removeEventListener('bc-eh-dono', ler);
  }, []);
  return dono;
}

// Logo do parceiro num quadro com a cor da marca.
function Logo({ p, className = '' }: { p: Parceiro; className?: string }) {
  return (
    <div className={`flex items-center justify-center overflow-hidden rounded-2xl ${className}`} style={{ background: p.cor || '#1b1e26' }}>
      <img src={p.logo} alt={p.nome} className="h-full w-full object-contain" loading="lazy" />
    </div>
  );
}

// Cartão de um parceiro para o aluno: logo, o que faz, cupom e botões de WhatsApp e Instagram.
export function CartaoParceiro({ p }: { p: Parceiro }) {
  const copiar = async () => {
    if (!p.cupom?.codigo) return;
    try { await navigator.clipboard.writeText(p.cupom.codigo); await avisar('Código copiado!'); } catch { /* sem área de transferência */ }
  };
  return (
    <Card padding="p-4">
      <div className="flex items-start gap-3">
        <Logo p={p} className="h-16 w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-heading text-lg font-bold leading-tight text-foreground-950">{p.nome}</p>
          {p.categoria && <p className="mt-0.5 text-xs font-semibold text-primary-600">{p.categoria}</p>}
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-foreground-700">{p.descricao}</p>

      {p.cupom && (
        <div className="mt-3 rounded-2xl border border-dashed border-emerald-400 bg-emerald-50 p-3 dark:bg-emerald-500/10">
          <p className="flex items-center gap-1.5 font-heading text-base font-extrabold text-emerald-700 dark:text-emerald-400"><i className="ri-coupon-3-line"></i>{p.cupom.desconto}</p>
          {p.cupom.regra && <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">{p.cupom.regra}</p>}
          {p.cupom.codigo && (
            <button type="button" onClick={copiar} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">
              <i className="ri-file-copy-line"></i>Código: {p.cupom.codigo} · copiar
            </button>
          )}
        </div>
      )}

      <div className="mt-3 space-y-2">
        {p.whatsapp && (
          <a href={linkWhatsapp(p)} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-center text-sm font-bold text-white">
            <i className="ri-whatsapp-line text-lg"></i><span>Marcar no WhatsApp</span>
          </a>
        )}
        {(p.instagram || p.site) && (
          <div className="flex gap-2">
            {p.instagram && (
              <a href={p.instagram} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] py-2.5 text-center text-sm font-bold text-white">
                <i className="ri-instagram-line text-lg"></i><span>Instagram</span>
              </a>
            )}
            {p.site && (
              <a href={p.site} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-background-300 py-2.5 text-center text-sm font-semibold text-foreground-700">
                <i className="ri-global-line text-lg"></i><span>Site</span>
              </a>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

const VAZIO: Parceiro = { id: '', nome: '', categoria: '', descricao: '', logo: '', cor: '#3b2f91', instagram: '', whatsapp: '', cupom: { desconto: '', regra: '', codigo: '' }, ativo: true, popup: true };

// Linha de edição de um parceiro (só o dono vê).
function EditorParceiro({ p, onChange, onRemover }: { p: Parceiro; onChange: (p: Parceiro) => void; onRemover: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const campo = (k: keyof Parceiro, v: string) => onChange({ ...p, [k]: v });
  const cupom = (k: keyof NonNullable<Parceiro['cupom']>, v: string) => onChange({ ...p, cupom: { desconto: '', ...p.cupom, [k]: v } });
  const escolherLogo = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 400000) { void avisar('Imagem muito grande. Use uma logo de até 400 KB (ou cole um link https).'); return; }
    const r = new FileReader();
    r.onload = () => onChange({ ...p, logo: String(r.result || '') });
    r.readAsDataURL(f);
  };
  const inp = 'w-full rounded-lg border border-background-300 bg-background-50 px-2.5 py-2 text-sm text-foreground-900';
  return (
    <Card padding="p-4" className="space-y-2">
      <div className="flex items-center gap-2">
        {p.logo ? <Logo p={p} className="h-10 w-10" /> : <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-background-200 text-foreground-400"><i className="ri-image-line"></i></span>}
        <input className={inp} placeholder="Nome da empresa" value={p.nome} onChange={(e) => campo('nome', e.target.value)} />
        <button type="button" onClick={onRemover} aria-label="Remover" className="shrink-0 rounded-lg px-2 py-2 text-red-500"><i className="ri-delete-bin-line"></i></button>
      </div>
      <input className={inp} placeholder="Categoria (ex.: Fisioterapia · Teste de pisada)" value={p.categoria || ''} onChange={(e) => campo('categoria', e.target.value)} />
      <textarea className={inp} rows={3} placeholder="O que a empresa faz / como ajuda" value={p.descricao} onChange={(e) => campo('descricao', e.target.value)} />
      <div className="flex gap-2">
        <input className={inp} placeholder="Link da logo (https) ou use o botão →" value={/^data:/.test(p.logo) ? '(imagem colada)' : p.logo} onChange={(e) => campo('logo', e.target.value)} disabled={/^data:/.test(p.logo)} />
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => escolherLogo(e.target.files?.[0])} />
        <button type="button" onClick={() => fileRef.current?.click()} className="shrink-0 rounded-lg border border-background-300 px-3 text-sm font-semibold text-foreground-700">Enviar logo</button>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-foreground-500">Cor do fundo</span>
        <input type="color" value={p.cor || '#3b2f91'} onChange={(e) => campo('cor', e.target.value)} className="h-8 w-12 rounded" />
      </div>
      <input className={inp} placeholder="WhatsApp (https://wa.me/55...)" value={p.whatsapp || ''} onChange={(e) => campo('whatsapp', e.target.value)} />
      <input className={inp} placeholder="Instagram (https://instagram.com/...)" value={p.instagram || ''} onChange={(e) => campo('instagram', e.target.value)} />
      <input className={inp} placeholder="Mensagem pronta do WhatsApp (deixe vazio p/ a padrão: &quot;Vim pelo app Body Coach…&quot;)" value={p.msgWhatsapp || ''} onChange={(e) => campo('msgWhatsapp', e.target.value)} />
      <div className="rounded-lg bg-background-100 p-2">
        <p className="mb-1 text-xs font-semibold text-foreground-600"><i className="ri-coupon-3-line mr-1"></i>Cupom de desconto</p>
        <input className={inp} placeholder="Desconto (ex.: R$ 100 de desconto)" value={p.cupom?.desconto || ''} onChange={(e) => cupom('desconto', e.target.value)} />
        <input className={`${inp} mt-1.5`} placeholder="Como ganhar (ex.: Fale que veio pelo Body Coach)" value={p.cupom?.regra || ''} onChange={(e) => cupom('regra', e.target.value)} />
        <input className={`${inp} mt-1.5`} placeholder="Código p/ copiar (opcional)" value={p.cupom?.codigo || ''} onChange={(e) => cupom('codigo', e.target.value)} />
      </div>
      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.ativo !== false} onChange={(e) => onChange({ ...p, ativo: e.target.checked })} />Aparece na tela</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={p.popup !== false} onChange={(e) => onChange({ ...p, popup: e.target.checked })} />Entra no pop-up</label>
      </div>
    </Card>
  );
}

export default function Parcerias() {
  const dono = useEhDono();
  const [lista, setLista] = useState<Parceiro[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [edicao, setEdicao] = useState<Parceiro[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    (dono ? listarTodosParceiros() : listarParceiros()).then(setLista).catch(() => setLista([]));
  }, [dono]);

  const abrirAdmin = () => { setEdicao((lista || []).map((p) => ({ ...p }))); setAdmin(true); };
  const salvar = async () => {
    const limpos = edicao.map(parceiroLimpo).filter((p): p is Parceiro => !!p);
    if (limpos.length !== edicao.length) { await avisar('Algum parceiro está incompleto (precisa de nome, descrição e logo). Confira antes de salvar.'); return; }
    setSalvando(true);
    const r = await salvarParceiros(edicao);
    setSalvando(false);
    if (!r.ok) { await avisar(r.erro || 'Não consegui salvar agora.'); return; }
    await avisar('Parcerias salvas! Já aparecem para todo mundo.');
    setAdmin(false);
    listarTodosParceiros().then(setLista).catch(() => undefined);
  };

  if (admin) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-xl font-bold text-foreground-950">Gerenciar parcerias</h2>
          <button type="button" onClick={() => setAdmin(false)} className="text-sm font-medium text-foreground-500">Cancelar</button>
        </div>
        {edicao.map((p, i) => (
          <EditorParceiro key={i} p={p} onChange={(np) => setEdicao((l) => l.map((x, j) => (j === i ? np : x)))} onRemover={() => setEdicao((l) => l.filter((_, j) => j !== i))} />
        ))}
        <button type="button" onClick={() => setEdicao((l) => [...l, { ...VAZIO }])} className="w-full rounded-xl border border-dashed border-background-300 py-3 text-sm font-semibold text-foreground-600"><i className="ri-add-line mr-1"></i>Adicionar empresa</button>
        <button type="button" onClick={salvar} disabled={salvando} className="w-full rounded-xl bg-primary-500 py-3.5 text-base font-bold text-background-50 disabled:opacity-60">{salvando ? 'Salvando…' : 'Salvar parcerias'}</button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-primary-600 to-primary-500 p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-wider text-white/80"><i className="ri-shake-hands-line mr-1"></i>Parcerias Body Coach</p>
        <p className="mt-1 font-heading text-2xl font-extrabold leading-tight">Descontos exclusivos para você</p>
        <p className="mt-1 text-sm text-white/85">Empresas parceiras com cupons só para quem é do Body Coach.</p>
      </div>

      {dono && (
        <button type="button" onClick={abrirAdmin} className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary-300 bg-primary-50 py-3 text-sm font-bold text-primary-700 dark:bg-primary-500/10">
          <i className="ri-settings-4-line"></i>Gerenciar parcerias e cupons (dono)
        </button>
      )}

      {lista === null && <Card><p className="py-6 text-center text-sm text-foreground-500">Carregando…</p></Card>}
      {lista !== null && lista.length === 0 && (
        <Card><p className="py-6 text-center text-sm text-foreground-500">Ainda não há parcerias por aqui. Volte em breve!</p></Card>
      )}
      {lista?.map((p) => <CartaoParceiro key={p.id} p={p} />)}

      <p className="px-1 pt-1 text-center text-xs text-foreground-400">É uma empresa e quer ser parceira? Fale com a gente pelo app.</p>
    </div>
  );
}
