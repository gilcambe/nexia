// Parcerias do Body Coach: empresas que fecham com a KERNEX e ganham um espaço de divulgação
// dentro do app (tela de Parcerias + pop-up periódico), com cupom de desconto para os alunos.
// A lista base (seed) vem no código e funciona na hora, sem internet. O dono pode adicionar/editar
// parceiros pelo painel do dono; isso fica guardado no servidor (bc_config/parceiros) e aparece para todos.
import { chatApi } from '../chat';

const BASE = import.meta.env.BASE_URL;

export interface Cupom {
  desconto: string;            // ex.: "R$ 100 de desconto"
  regra?: string;              // ex.: "É só falar que veio pelo Body Coach"
  codigo?: string;             // opcional: código para copiar
}
export interface Parceiro {
  id: string;
  nome: string;
  categoria?: string;          // ex.: "Fisioterapia · Teste de pisada"
  descricao: string;
  logo: string;                // caminho do asset (seed) ou URL/imagem (dono)
  cor?: string;                // cor de fundo do logo/destaque (hex)
  instagram?: string;          // https://instagram.com/...
  whatsapp?: string;           // https://wa.me/55...
  msgWhatsapp?: string;        // mensagem que já vem escrita ao abrir o WhatsApp (senão, uma padrão)
  site?: string;
  cupom?: Cupom;
  ativo?: boolean;             // aparece na tela de Parcerias
  popup?: boolean;             // entra no rodízio do pop-up
}

// Primeira parceira: PASSU (fisioterapia da pisada). R$ 100 de desconto para quem vier pelo Body Coach.
export const PARCEIROS_SEED: Parceiro[] = [
  {
    id: 'passu',
    nome: 'PASSU',
    categoria: 'Fisioterapia · Teste de pisada',
    descricao:
      'Fisioterapia especializada em baropodometria (teste de pisada) e podoposturologia (palmilha postural personalizada). Sente dor nos pés, joelhos, quadril ou coluna por causa da pisada errada? Eles avaliam e cuidam.',
    logo: `${BASE}parceiros/passu.jpg`,
    cor: '#3b2f91',
    instagram: 'https://www.instagram.com/passubr',
    whatsapp: 'https://wa.me/5511913588241',
    cupom: { desconto: 'R$ 100 de desconto', regra: 'É só falar que veio pelo Body Coach ao marcar' },
    ativo: true,
    popup: true,
  },
];

// Deixa um parceiro válido e seguro (usado ao ler do servidor e no painel do dono).
const https = (v: unknown, max = 300): string => {
  const s = typeof v === 'string' ? v.trim() : '';
  return /^https:\/\/[^\s]{4,}$/.test(s) ? s.slice(0, max) : '';
};
const texto = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const slug = (v: unknown): string =>
  texto(v, 40).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parceiroLimpo(p: unknown): Parceiro | null {
  if (!p || typeof p !== 'object') return null;
  const o = p as Record<string, unknown>;
  const id = slug(o.id || o.nome);
  const nome = texto(o.nome, 40);
  const descricao = texto(o.descricao, 400);
  // Logo: aceita URL https, uma imagem colada (data URL até ~400 KB) ou um caminho do próprio app (/parceiros/...).
  const logoRaw = typeof o.logo === 'string' ? o.logo.trim() : '';
  const logo = https(logoRaw, 500)
    || (/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]{10,}$/.test(logoRaw) && logoRaw.length < 420000 ? logoRaw : '')
    || (/^[A-Za-z0-9/_.-]{1,120}\.(png|jpe?g|webp)$/.test(logoRaw) ? logoRaw : '');
  if (!id || !nome || !descricao || !logo) return null;
  const cupom = o.cupom && typeof o.cupom === 'object'
    ? (() => {
        const c = o.cupom as Record<string, unknown>;
        const desconto = texto(c.desconto, 60);
        return desconto ? { desconto, regra: texto(c.regra, 140) || undefined, codigo: texto(c.codigo, 24) || undefined } : undefined;
      })()
    : undefined;
  return {
    id,
    nome,
    categoria: texto(o.categoria, 60) || undefined,
    descricao,
    logo,
    cor: /^#[0-9a-fA-F]{6}$/.test(String(o.cor || '')) ? String(o.cor) : undefined,
    instagram: https(o.instagram) || undefined,
    whatsapp: https(o.whatsapp) || undefined,
    msgWhatsapp: texto(o.msgWhatsapp, 300) || undefined,
    site: https(o.site) || undefined,
    cupom,
    ativo: o.ativo !== false,
    popup: o.popup !== false,
  };
}

// Junta a lista do servidor (do dono) com a base do código, sem repetir id. O servidor manda primeiro.
export function mesclar(doServidor: Parceiro[]): Parceiro[] {
  const limpos = doServidor.map(parceiroLimpo).filter((p): p is Parceiro => !!p);
  const ids = new Set(limpos.map((p) => p.id));
  return [...limpos, ...PARCEIROS_SEED.filter((p) => !ids.has(p.id))];
}

// Link do WhatsApp já com a mensagem escrita ("Vim pelo app Body Coach…"), para a empresa saber que veio por aqui.
export function linkWhatsapp(p: Parceiro): string | undefined {
  if (!p.whatsapp) return undefined;
  if (p.whatsapp.includes('?')) return p.whatsapp; // o dono já colou um link com texto/parâmetro próprio
  const padrao = `Olá! Vim pelo app Body Coach e gostaria de marcar uma consulta.${p.cupom?.desconto ? ` Quero aproveitar: ${p.cupom.desconto} para quem vem pelo Body Coach.` : ''}`;
  const msg = (p.msgWhatsapp && p.msgWhatsapp.trim()) || padrao;
  return `${p.whatsapp}?text=${encodeURIComponent(msg)}`;
}

const CACHE = 'bc_parceiros_cache';

// Lista para os alunos (só os ativos). Mostra na hora a base + o cache, e atualiza do servidor por baixo.
export async function listarParceiros(): Promise<Parceiro[]> {
  let base = PARCEIROS_SEED;
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE) || 'null');
    if (Array.isArray(cache)) base = mesclar(cache);
  } catch { /* sem cache */ }
  try {
    const r = await chatApi<{ parceiros?: unknown[] }>({ acao: 'parcerias_listar' });
    const lista = Array.isArray(r.parceiros) ? r.parceiros : [];
    try { localStorage.setItem(CACHE, JSON.stringify(lista)); } catch { /* sem armazenamento */ }
    return mesclar(lista as Parceiro[]).filter((p) => p.ativo !== false);
  } catch {
    return base.filter((p) => p.ativo !== false);
  }
}

// Painel do dono: lista completa (ativos e desligados) e salvar.
export async function listarTodosParceiros(): Promise<Parceiro[]> {
  try {
    const r = await chatApi<{ parceiros?: unknown[] }>({ acao: 'parcerias_todos' });
    const lista = Array.isArray(r.parceiros) ? r.parceiros : [];
    return mesclar(lista as Parceiro[]);
  } catch {
    return [...PARCEIROS_SEED];
  }
}

export async function salvarParceiros(lista: Parceiro[]): Promise<{ ok: boolean; erro?: string }> {
  const limpos = lista.map(parceiroLimpo).filter((p): p is Parceiro => !!p);
  try {
    await chatApi({ acao: 'parcerias_salvar', lista: limpos });
    try { localStorage.setItem(CACHE, JSON.stringify(limpos)); } catch { /* sem armazenamento */ }
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'Não consegui salvar agora.' };
  }
}

// ── Pop-up periódico ──
// Mostra UM parceiro por dia (rodízio), no máximo uma vez por dia, e nunca o que a pessoa já fechou/dispensou hoje.
const POP = 'bc_parceiro_popup';
const hoje = () => new Date().toISOString().slice(0, 10);
type EstadoPop = { dia: string; i: number; desligado?: boolean };

function lerPop(): EstadoPop {
  try { return { dia: '', i: 0, ...JSON.parse(localStorage.getItem(POP) || '{}') }; } catch { return { dia: '', i: 0 }; }
}
function salvarPop(e: EstadoPop) { try { localStorage.setItem(POP, JSON.stringify(e)); } catch { /* sem armazenamento */ } }

export function popupDesligado(): boolean { return !!lerPop().desligado; }
export function desligarPopupParceiros() { salvarPop({ ...lerPop(), desligado: true }); }

// Escolhe o parceiro do dia (rodízio) se ainda não apareceu hoje; senão null.
export function parceiroDoDia(lista: Parceiro[]): Parceiro | null {
  const elegiveis = lista.filter((p) => p.ativo !== false && p.popup !== false);
  if (!elegiveis.length) return null;
  const e = lerPop();
  if (e.desligado || e.dia === hoje()) return null;
  const i = e.i % elegiveis.length;
  salvarPop({ ...e, dia: hoje(), i: i + 1 });
  return elegiveis[i];
}
