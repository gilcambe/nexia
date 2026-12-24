import { verAcesso, type Acesso } from '@/lib/acesso';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/feature/AuthContext';
import { interpretMarker } from '@/pages/exams/components/markerRules';
import OfertasDoDia from './OfertasDoDia';
import VitrineProgramas from '@/components/feature/VitrineProgramas';
import EstadoVazio from '@/components/base/EstadoVazio';
import { OUTRAS_LOJAS, PRODUTOS, linkAmazon, linkMercadoLivre, linkShopee, recomendados, type ProdutoLoja } from '@/lib/ferramentas/loja';
import { KITS, destaqueDaEpoca, diasAte, type ItemKit } from '@/lib/ferramentas/lojaDestaques';
import { alternarSalvo, tirarSalvo, limparSalvos, useSalvos } from '@/lib/ferramentas/lojaSalvos';
import { verProdutos, type ProdutoCoach } from '@/lib/coach/leva3';
import Paginas from '@/components/feature/Paginas';
import { quantoCaiu, reais, useFotosLoja, type FotoLoja } from '@/lib/ferramentas/lojaFotos';

// Botão Shopee sempre: link de afiliado quando o robô achou o produto, senão a busca da Shopee.
function BotaoShopee({ link, nome, busca, grande }: { link?: string; nome: string; busca: string; grande?: boolean }) {
  return <a href={linkShopee(busca, link)} target="_blank" rel="noreferrer sponsored" className={grande ? 'rounded-md bg-[#ee4d2d] py-1.5 text-center text-[11px] font-bold text-white' : 'shrink-0 rounded-md bg-[#ee4d2d] px-2 py-1 text-[11px] font-bold text-white'} aria-label={`Ver ${nome} na Shopee`}>Shopee</a>;
}
// Dono 14/12/2026: "sempre mostre a imagem". Foto real da Shopee; até o robô achar, a imagem da categoria (nunca fica só o link).
function Miniatura({ src }: { src?: string }) {
  return src
    ? <img src={src} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-md bg-white object-contain" />
    : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-primary-100 to-primary-200 text-base text-primary-700" aria-hidden="true"><i className="ri-shopping-bag-3-line"></i></span>;
}
// Preço real lido da Shopee pelo robô (com a data da leitura no robô); selo quando caiu ou tem desconto.
function PrecoShopee({ f }: { f?: FotoLoja }) {
  if (!f?.preco) return null;
  const caiu = quantoCaiu(f);
  return (
    <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-foreground-600" data-testid="loja-preco">
      <span>Shopee <b className="text-foreground-900">{reais(f.preco)}</b></span>
      {caiu > 0 ? <span className="rounded bg-emerald-100 px-1 text-[11px] font-bold text-emerald-700" data-testid="loja-caiu">▼ caiu {caiu}%</span>
        : f.desconto ? <span className="rounded bg-[#ee4d2d]/10 px-1 text-[11px] font-bold text-[#ee4d2d]">-{f.desconto}%</span> : null}
    </p>
  );
}

function ImagemProduto({ p, foto }: { p: ProdutoLoja; foto?: string }) {
  const [quebrou, setQuebrou] = useState(false);
  if (foto && !quebrou) return <img src={foto} alt={p.nome} loading="lazy" onError={() => setQuebrou(true)} className="mb-1.5 aspect-[4/3] w-full rounded-lg bg-white object-contain" data-testid="loja-foto" />;
  return (
    <div className="mb-1.5 flex aspect-[4/3] w-full flex-col items-center justify-center gap-0.5 rounded-lg bg-gradient-to-br from-primary-50 via-primary-100 to-primary-200 text-primary-700" data-testid="loja-foto-categoria" aria-hidden="true">
      <i className={`${p.icone} text-3xl`}></i>
      <span className="px-1 text-center text-[11px] font-semibold uppercase tracking-wide text-primary-600">{p.categoria}</span>
    </div>
  );
}

// ♥ salva o item para comprar depois (fica neste aparelho; tocar de novo tira).
function Coracao({ it }: { it: ItemKit }) {
  const salvo = useSalvos().some((x) => x[1] === it[1]);
  return (
    <button type="button" onClick={() => alternarSalvo(it)} aria-pressed={salvo} aria-label={salvo ? `Tirar ${it[0]} dos salvos` : `Salvar ${it[0]}`} data-testid="loja-salvar" className={`shrink-0 text-base leading-none ${salvo ? 'text-red-500' : 'text-foreground-300'}`}>
      <i className={salvo ? 'ri-heart-fill' : 'ri-heart-line'}></i>
    </button>
  );
}

// Linha de item com os dois botões de compra (kits e destaque).
function LinhaItem({ it }: { it: ItemKit }) {
  const [nome, busca] = it;
  const foto = useFotosLoja()[busca];
  return (
    <li className="flex items-center gap-2 py-1">
      <Coracao it={it} />
      <Miniatura src={foto?.imagem} />
      <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground-900">{nome}</span>
      <a href={linkAmazon(busca)} target="_blank" rel="noreferrer sponsored" className="shrink-0 rounded-md bg-[#ff9900] px-2 py-1 text-[11px] font-bold text-black" aria-label={`Ver ${nome} na Amazon`}>Amazon</a>
      <a href={linkMercadoLivre(busca)} target="_blank" rel="noreferrer sponsored" className="shrink-0 rounded-md bg-[#ffe600] px-2 py-1 text-[11px] font-bold text-[#2d3277]" aria-label={`Ver ${nome} no Mercado Livre`}>M. Livre</a>
      <BotaoShopee link={foto?.link} nome={nome} busca={busca} />
    </li>
  );
}

// Destaque da época no topo da loja (Natal, ano novo, verão, Dia das Mães, Black Friday…).
function DestaqueEpoca() {
  const d = destaqueDaEpoca();
  const [aberto, setAberto] = useState(false);
  const faltam = d.ate ? diasAte(d.ate) : null;
  return (
    <section className="rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 p-3 text-white" data-testid="loja-destaque">
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="flex w-full items-center gap-2 text-left">
        <span className="text-3xl" aria-hidden>{d.emoji}</span>
        <span className="min-w-0 flex-1"><span className="block font-heading text-base font-bold leading-tight">{d.titulo}</span><span className="block text-[11px] opacity-90">{d.sub}</span>{faltam !== null && <span className="mt-0.5 inline-block rounded-full bg-white/25 px-2 text-[11px] font-bold" data-testid="loja-contagem">{faltam === 0 ? 'É hoje!' : faltam === 1 ? 'Falta 1 dia' : `Faltam ${faltam} dias`}</span>}</span>
        <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-primary-700">{aberto ? 'Fechar' : 'Ver ofertas'}</span>
      </button>
      {aberto && <ul className="mt-2 divide-y divide-white/20 rounded-xl bg-white p-2 dark:bg-background-50">{d.itens.map((it) => <LinhaItem key={it[0]} it={it} />)}</ul>}
    </section>
  );
}

function Kits() {
  const [kit, setKit] = useState(KITS[0].id);
  const k = KITS.find((x) => x.id === kit) ?? KITS[0];
  return (
    <section data-testid="loja-kits">
      <div className="grid grid-cols-4 gap-1.5">
        {KITS.map((x) => (
          <button key={x.id} type="button" onClick={() => setKit(x.id)} aria-pressed={kit === x.id} className={`flex flex-col items-center rounded-xl border px-1 py-1.5 text-[11px] font-semibold leading-tight ${kit === x.id ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-background-200 bg-background-50 text-foreground-600'}`}>
            <span className="text-xl" aria-hidden>{x.emoji}</span>{x.titulo.replace(/^Kit /, '')}
          </button>
        ))}
      </div>
      <div className="mt-2 rounded-2xl border border-background-200 bg-background-50 p-3">
        <h2 className="font-heading text-sm font-bold text-foreground-950">{k.emoji} {k.titulo}</h2>
        <p className="text-[11px] text-foreground-500">{k.desc}</p>
        <ul className="mt-1 divide-y divide-background-200">{k.itens.map((it) => <LinhaItem key={it[0]} it={it} />)}</ul>
      </div>
    </section>
  );
}

// Mais lojas: fechado por padrão (cartão continua pequeno); abre Americanas, AliExpress, Decathlon e comparar preços.
function MaisLojas({ busca, nome }: { busca: string; nome: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="pt-1">
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="w-full text-center text-[11px] font-semibold text-primary-700" data-testid="loja-mais-lojas">
        {aberto ? 'Menos lojas' : `+${OUTRAS_LOJAS.length} lojas`}
      </button>
      {aberto && (
        <div className="mt-1 grid grid-cols-2 gap-1">
          {OUTRAS_LOJAS.map((l) => <a key={l.nome} href={l.link(busca)} target="_blank" rel="noreferrer" className="rounded-md border border-background-200 py-1 text-center text-[11px] font-semibold text-foreground-700" aria-label={`Ver ${nome}: ${l.nome}`}>{l.nome}</a>)}
        </div>
      )}
    </div>
  );
}

function Produto({ p }: { p: ProdutoLoja }) {
  const foto = useFotosLoja()[p.busca];
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-background-200 bg-background-50 p-2" data-testid="loja-produto">
      <ImagemProduto p={p} foto={foto?.imagem} />
      <div className="flex items-center gap-1.5">
        <p className="line-clamp-2 min-w-0 flex-1 text-xs font-semibold leading-tight text-foreground-950">{p.nome}</p>
        <Coracao it={[p.nome, p.busca]} />
      </div>
      <PrecoShopee f={foto} />
      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-foreground-500" title={p.porque}>{p.porque}</p>
      <div className="mt-auto grid grid-cols-3 gap-1 pt-1.5">
        <a href={linkAmazon(p.busca)} target="_blank" rel="noreferrer sponsored" className="rounded-md bg-[#ff9900] py-1.5 text-center text-[11px] font-bold text-black" aria-label={`Ver ${p.nome} na Amazon`}>Amazon</a>
        <a href={linkMercadoLivre(p.busca)} target="_blank" rel="noreferrer sponsored" className="rounded-md bg-[#ffe600] py-1.5 text-center text-[11px] font-bold text-[#2d3277]" aria-label={`Ver ${p.nome} no Mercado Livre`}>M. Livre</a>
        <BotaoShopee link={foto?.link} nome={p.nome} busca={p.busca} grande />
      </div>
      <MaisLojas busca={p.busca} nome={p.nome} />
    </div>
  );
}

// Salvos (♥) e o que o coach indicou: ficam no começo de "Para você".
function SalvosECoach() {
  const salvos = useSalvos();
  const fotos = useFotosLoja();
  const [coach, setCoach] = useState<{ nome: string | null; produtos: ProdutoCoach[] }>({ nome: null, produtos: [] });
  useEffect(() => { verProdutos().then((r) => setCoach({ nome: r.coach, produtos: r.produtos })).catch(() => {}); }, []);
  return (<>
    {coach.produtos.length > 0 && (
      <section className="rounded-2xl border border-accent-200 bg-accent-50 p-3" data-testid="loja-coach">
        <h2 className="font-heading text-sm font-bold text-foreground-950">⭐ Indicados por {coach.nome || 'seu coach'}</h2>
        <ul className="mt-1 divide-y divide-accent-200">{coach.produtos.map((p) => (
          <li key={p.nome + p.link} className="flex items-center gap-2 py-1">
            <span className="min-w-0 flex-1 text-xs font-medium text-foreground-900">{p.nome}{p.porque && <span className="block truncate text-[11px] text-foreground-500">{p.porque}</span>}</span>
            <a href={p.link} target="_blank" rel="noopener noreferrer sponsored" className="shrink-0 rounded-md bg-accent-600 px-2 py-1 text-[11px] font-bold text-white">Ver</a>
          </li>))}</ul>
      </section>
    )}
    {salvos.some((it) => quantoCaiu(fotos[it[1]]) > 0) && (
      <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800" data-testid="loja-aviso-caiu">
        <i className="ri-arrow-down-circle-line mr-1"></i>{salvos.filter((it) => quantoCaiu(fotos[it[1]]) > 0).length} item(ns) salvo(s) ficaram mais baratos na Shopee.
      </p>
    )}
    {salvos.length > 0 && (
      <section className="rounded-2xl border border-background-200 bg-background-50 p-3" data-testid="loja-salvos">
        <div className="flex items-center justify-between"><h2 className="font-heading text-sm font-bold text-foreground-950">♥ Salvos ({salvos.length})</h2>
          <button type="button" onClick={() => { if (confirm('Tirar todos os itens salvos?')) limparSalvos(); }} className="text-[11px] font-semibold text-foreground-500 underline">Limpar</button></div>
        <ul className="mt-1 divide-y divide-background-200">{salvos.map((it) => (
          <li key={it[1]} className="flex items-center gap-2 py-1">
            <Miniatura src={fotos[it[1]]?.imagem} />
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground-900">{it[0]}{quantoCaiu(fotos[it[1]]) > 0 && <span className="block text-[11px] font-bold text-emerald-700">▼ caiu {quantoCaiu(fotos[it[1]])}% · {reais(fotos[it[1]]!.preco!)}</span>}</span>
            <a href={linkAmazon(it[1])} target="_blank" rel="noreferrer sponsored" className="shrink-0 rounded-md bg-[#ff9900] px-2 py-1 text-[11px] font-bold text-black">Amazon</a>
            <a href={linkMercadoLivre(it[1])} target="_blank" rel="noreferrer sponsored" className="shrink-0 rounded-md bg-[#ffe600] px-2 py-1 text-[11px] font-bold text-[#2d3277]">M. Livre</a>
            <BotaoShopee link={fotos[it[1]]?.link} nome={it[0]} busca={it[1]} />
            <button type="button" onClick={() => tirarSalvo(it[1])} aria-label={`Tirar ${it[0]}`} className="shrink-0 text-foreground-400"><i className="ri-close-line"></i></button>
          </li>))}</ul>
      </section>
    )}
  </>);
}

const semAcento = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Patrocínio (só quando o dono liga no admin): sempre escrito "Patrocinado", link marcado como sponsored.
function Patrocinado() {
  const [p, setP] = useState<Acesso['patrocinio'] | null>(null);
  useEffect(() => { let vivo = true; verAcesso().then((a) => { if (vivo) setP(a.patrocinio ?? null); }).catch(() => {}); return () => { vivo = false; }; }, []);
  if (!p) return null;
  return (
    <a href={p.link} target="_blank" rel="noopener noreferrer sponsored" data-testid="loja-patrocinado" className="block rounded-2xl border border-amber-300 bg-amber-50 p-3">
      <span className="text-[11px] font-bold uppercase tracking-wide text-amber-700">Patrocinado · {p.marca}</span>
      {p.texto && <span className="mt-0.5 block text-sm font-semibold text-foreground-900">{p.texto}</span>}
      <span className="mt-1 inline-block text-xs font-semibold text-amber-800 underline">Ver oferta</span>
    </a>
  );
}

export default function Loja() {
  const { profile } = useAuth();
  const ob = (profile?.onboarding ?? {}) as Record<string, unknown>;
  const ult = [...(profile?.marcadores_hist ?? [])].sort((a, b) => a.data.localeCompare(b.data)).pop();
  const baixos = ult ? Object.entries(ult.valores).filter(([k, v]) => interpretMarker(k, v)?.status === 'low').map(([k]) => k) : [];
  const altos = ult ? Object.entries(ult.valores).filter(([k, v]) => interpretMarker(k, v)?.status === 'high').map(([k]) => k) : [];
  const recs = useMemo(() => recomendados({
    objetivo: String(ob.goal ?? ''),
    modalidades: Array.isArray(ob.modality) ? (ob.modality as string[]) : [],
    marcadoresBaixos: [...baixos, ...altos],
    suplementos: (profile?.suplementos ?? []).map((s) => s.nome),
  }), [ob.goal, ob.modality, baixos.join(), altos.join(), profile?.suplementos]); // eslint-disable-line react-hooks/exhaustive-deps
  const cats = [...new Set(PRODUTOS.map((p) => p.categoria))];
  const [cat, setCat] = useState<string>(cats[0]);
  const [busca, setBusca] = useState('');
  const [parte, setParte] = useState<'ofertas' | 'kits' | 'voce' | 'catalogo'>('ofertas');
  const b = busca.trim();
  const achados = b ? PRODUTOS.filter((p) => semAcento(`${p.nome} ${p.busca} ${p.porque}`).includes(semAcento(b))) : [];

  // Em abas (ofertas, para você, catálogo) e cartões em 2 colunas: menos rolagem no celular.
  return (
    <div className="tela">
      <form onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} className="flex gap-2">
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar entre centenas de produtos" className="min-w-0 flex-1 rounded-xl border border-background-200 bg-background-50 px-3 py-2 text-sm" aria-label="Buscar produto" />
        <button type="submit" className="rounded-xl bg-primary-500 px-4 text-background-50 dark:text-foreground-950" aria-label="Buscar"><i className="ri-search-line"></i></button>
      </form>

      {b ? (
        // Busca filtra aqui dentro do app: ofertas do dia + catálogo. Só sem nada achado oferece procurar fora.
        <section data-testid="loja-busca">
          <OfertasDoDia busca={b} />
          <h2 className="mb-2 mt-3 text-xs font-semibold uppercase tracking-wide text-foreground-400">Catálogo · {achados.length} para "{b}"</h2>
          {achados.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{achados.map((p) => <Produto key={p.id} p={p} />)}</div>}
          <div className="mt-3 rounded-xl border border-background-200 p-3 text-xs text-foreground-600" data-testid="loja-busca-fora">
            {achados.length ? 'Quer mais opções?' : `Não achei "${b}" aqui.`} Procurar direto na loja:
            <div className="mt-2 grid grid-cols-3 gap-2">
              <a href={linkAmazon(b)} target="_blank" rel="noreferrer sponsored" className="rounded-md bg-[#ff9900] py-1.5 text-center text-[11px] font-bold text-black">Amazon</a>
              <a href={linkMercadoLivre(b)} target="_blank" rel="noreferrer sponsored" className="rounded-md bg-[#ffe600] py-1.5 text-center text-[11px] font-bold text-[#2d3277]">M. Livre</a>
              <BotaoShopee nome={b} busca={b} grande />
            </div>
            <MaisLojas busca={b} nome={b} />
          </div>
        </section>
      ) : (<>
      <VitrineProgramas />
      <DestaqueEpoca />
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-background-100 p-1" role="tablist" aria-label="Partes da loja">
        {([['ofertas', 'Ofertas'], ['kits', 'Kits'], ['voce', 'Para você'], ['catalogo', 'Catálogo']] as const).map(([id, nome]) => (
          <button key={id} type="button" role="tab" aria-selected={parte === id} onClick={() => setParte(id)} className={`rounded-lg py-1.5 text-xs font-semibold ${parte === id ? 'bg-background-50 text-foreground-950 shadow-sm' : 'text-foreground-500'}`}>{nome}</button>
        ))}
      </div>

      <Paginas chave={parte + cat}>
      {parte === 'ofertas' && <><Patrocinado /><OfertasDoDia /></>}

      {parte === 'kits' && <Kits />}

      {parte === 'voce' && <SalvosECoach />}

      {parte === 'voce' && (recs.length > 0
        ? <div role="group" aria-label="Indicados para você" className="grid grid-cols-2 gap-2 sm:grid-cols-3">{recs.map((p) => <Produto key={p.id} p={p} />)}</div>
        : <EstadoVazio icone="ri-user-heart-line" texto="Responda o questionário e registre seus exames para ver indicações para você." testId="loja-voce-vazio" />)}

      {parte === 'catalogo' && (
        // role="group": a Paginas não separa os filtros dos produtos; o catálogo aparece inteiro e a página rola.
        <section role="group" aria-label="Catálogo">
          <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {cats.map((c) => <button key={c} type="button" onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${cat === c ? 'bg-primary-500 text-background-50 dark:text-foreground-950' : 'border border-background-200 bg-background-50 text-foreground-600'}`}>{c}</button>)}
          </div>
          <p className="mb-2 text-xs text-foreground-500">{PRODUTOS.length} produtos</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{PRODUTOS.filter((p) => p.categoria === cat).map((p) => <Produto key={p.id} p={p} />)}</div>
        </section>
      )}
      </Paginas>
      </>)}

      {/* Aviso de parceria: exigido pela Amazon Associados e pelo Mercado Livre Afiliados (sem ele a conta é encerrada). Fica curto, no rodapé. */}
      <p className="mt-auto text-[11px] leading-snug text-foreground-400">Como associado da Amazon e do Mercado Livre, recebemos por compras qualificadas. Suplementos: confira com seu nutricionista.</p>
    </div>
  );
}
