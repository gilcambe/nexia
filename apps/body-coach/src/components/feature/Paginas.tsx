import { useEffect, useRef, useState, type ReactNode } from 'react';

// Dono 13/12/2026: "telas sem barra de rolagem". No celular, o conteúdo que passa da tela vira páginas
// com abas pequenas no topo (igual ao Kernex Finance). Nada some: cada bloco fica em alguma página, e um
// bloco que sozinho é maior que a tela (ex.: tabela de medidas) mostra o começo com um botão "Ver tudo".
// Mede depois de desenhar e de novo quando o conteúdo muda (dados chegando, gráfico trocado).

const ALTURA_MENU = 130; // barra de baixo + folga
const ALTURA_ABAS = 44;
const ALTURA_BOTAO = 48;

export type Pagina = { blocos: HTMLElement[]; altos: HTMLElement[]; rotulo: string };

const NAO_QUEBRA = 'svg, canvas, img, ul, ol, table, form, button, a, [role="radiogroup"], [role="group"]';

function semCaixa(el: HTMLElement) {
  const st = window.getComputedStyle(el);
  const fundo = st.backgroundColor;
  return parseFloat(st.borderTopWidth) === 0 && (fundo === 'transparent' || fundo === 'rgba(0, 0, 0, 0)') && !el.classList.contains('grid');
}

// Quebra um bloco alto nos filhos dele (até 3 níveis), para caber uma parte por página.
export function blocosDe(raiz: HTMLElement, max: number, nivel = 0): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const c of Array.from(raiz.children)) {
    const el = c as HTMLElement;
    if (el.dataset && el.dataset.paginasAbas !== undefined) continue;
    // Só abre caixas "invisíveis" (agrupadores); um cartão nunca é partido ao meio.
    const quebravel = nivel < 3 && el.offsetHeight > max && el.children.length > 1 && !el.matches(NAO_QUEBRA) && semCaixa(el);
    if (quebravel) out.push(...blocosDe(el, max, nivel + 1));
    else out.push(el);
  }
  return out;
}

// Nome da aba: o primeiro título do bloco; se não tiver, a primeira linha com palavra.
export function rotuloDe(blocos: HTMLElement[], n: number) {
  const curto = (t: string) => (t.length > 22 ? t.slice(0, 21) + '…' : t);
  for (const b of blocos) {
    const t = b.querySelector('h2, h3, h4')?.textContent?.trim();
    if (t && /[a-zà-ú]{3}/i.test(t)) return curto(t);
    const linha = (b.innerText || b.textContent || '').split(/[\n\t]/).map((x) => x.trim()).find((x) => /[a-zà-ú]{3}/i.test(x));
    if (linha) return curto(linha);
  }
  return `Parte ${n + 1}`;
}

export function montarPaginas(raiz: HTMLElement, alturaTela: number, topo: number): { paginas: Pagina[]; max: number } {
  const max = Math.max(alturaTela - topo - ALTURA_MENU - ALTURA_ABAS, 240);
  const paginas: Pagina[] = [];
  let altura = Infinity;
  for (const b of blocosDe(raiz, max)) {
    const h = b.offsetHeight + 10;
    if (paginas.length && (b.offsetHeight === 0 || altura + h <= max)) { paginas[paginas.length - 1].blocos.push(b); altura += h; continue; }
    paginas.push({ blocos: [b], altos: [], rotulo: '' }); altura = h;
  }
  paginas.forEach((p, i) => {
    p.rotulo = rotuloDe(p.blocos, i);
    p.altos = p.blocos.filter((b) => b.offsetHeight > max + 40);
  });
  return { paginas, max };
}

function encolher(b: HTMLElement, alt: number | null) {
  b.style.maxHeight = alt ? `${alt}px` : '';
  b.style.overflow = alt ? 'hidden' : '';
  b.style.maskImage = alt ? 'linear-gradient(#000 80%, transparent)' : '';
}

export default function Paginas({ chave, children }: { chave: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const paginas = useRef<Pagina[]>([]);
  const maxRef = useRef(0);
  const [rotulos, setRotulos] = useState<string[]>([]);
  const [atual, setAtual] = useState(0);
  const [aberto, setAberto] = useState(false);
  const [temAlto, setTemAlto] = useState(false);

  const limpar = () => paginas.current.forEach((p) => p.blocos.forEach((b) => { b.style.display = ''; encolher(b, null); }));
  const mostrar = (i: number, tudo: boolean) => {
    paginas.current.forEach((p, n) => p.blocos.forEach((b) => {
      b.style.display = n === i ? '' : 'none';
      encolher(b, n === i && !tudo && p.altos.includes(b) ? Math.max(maxRef.current - ALTURA_BOTAO, 200) : null);
    }));
    setTemAlto(!!paginas.current[i]?.altos.length);
  };

  useEffect(() => {
    const raiz = ref.current;
    if (!raiz || window.innerWidth >= 900) return;
    let espera: ReturnType<typeof setTimeout> | undefined;
    let vezes = 0; // trava de segurança: no máximo 8 montagens por aba
    const montar = () => {
      vezes += 1;
      limpar();
      const sobra = document.documentElement.scrollHeight - window.innerHeight;
      const { paginas: novas, max } = sobra > 24 ? montarPaginas(raiz, window.innerHeight, raiz.getBoundingClientRect().top + window.scrollY) : { paginas: [], max: 0 };
      maxRef.current = max;
      paginas.current = novas.length > 1 || novas.some((p) => p.altos.length) ? novas : [];
      setRotulos(paginas.current.map((p) => p.rotulo));
      setAtual((a) => Math.min(a, Math.max(paginas.current.length - 1, 0)));
      setAberto(false);
    };
    const depois = (ms: number) => { clearTimeout(espera); espera = setTimeout(montar, ms); };
    depois(500);
    // Conteúdo novo (dados chegando, gráfico trocado): refaz as páginas. Ignora a própria barra de abas.
    const daBarra = (n: Node) => n instanceof HTMLElement && (n.dataset.paginasAbas !== undefined || !!n.closest('[data-paginas-abas]'));
    // Também ignora gráficos (se redesenham sozinhos) e o que está escondido em outra página.
    const conta = (m: MutationRecord) => {
      const el = m.target instanceof HTMLElement ? m.target : m.target.parentElement;
      if (!el || daBarra(el) || el.closest('svg, .recharts-wrapper, .recharts-responsive-container')) return false;
      if (el !== raiz && el.getClientRects().length === 0) return false;
      return ![...Array.from(m.addedNodes), ...Array.from(m.removedNodes)].every(daBarra);
    };
    const obs = new MutationObserver((lista) => {
      if (vezes >= 8 || !lista.some(conta)) return;
      depois(600);
    });
    obs.observe(raiz, { childList: true, subtree: true });
    return () => { obs.disconnect(); clearTimeout(espera); limpar(); paginas.current = []; };
  }, [chave]);

  useEffect(() => { setAtual(0); }, [chave]);
  useEffect(() => { mostrar(atual, aberto); }, [atual, aberto, rotulos]);

  const ir = (i: number) => { setAberto(false); setAtual(i); window.scrollTo(0, 0); };

  return (
    <div ref={ref} className="tela" data-testid="paginas">
      {rotulos.length > 1 && (
        <nav data-paginas-abas="" aria-label="Páginas desta parte" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          {rotulos.map((r, i) => (
            <button key={`${r}-${i}`} type="button" onClick={() => ir(i)} aria-pressed={atual === i}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${atual === i ? 'border-primary-500 bg-primary-500 text-background-50' : 'border-background-200 text-foreground-600'}`}>
              {r}
            </button>
          ))}
        </nav>
      )}
      {children}
      {temAlto && (
        <button type="button" data-paginas-abas="" onClick={() => setAberto((v) => !v)} className="mx-auto rounded-full border border-background-200 px-4 py-1.5 text-xs font-semibold text-foreground-700">
          {aberto ? 'Ver menos ▴' : 'Ver tudo ▾'}
        </button>
      )}
    </div>
  );
}
