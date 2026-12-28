// O que as pessoas usam (24/12/2026): o celular conta quantas vezes cada tela abriu e manda uma vez por dia, só os números.
// Não vai nenhum dado de saúde, nenhum texto e nenhum código de pessoa no endereço da tela.
import { chatApi } from './chat';

const CHAVE = 'bc_uso_telas';
type Guardado = { dia: string; telas: Record<string, number> };
const hoje = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
const ler = (): Guardado => { try { const g = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (g && typeof g.dia === 'string' && g.telas) return g; } catch { /* vazio */ } return { dia: hoje(), telas: {} }; };
const gravar = (g: Guardado) => { try { localStorage.setItem(CHAVE, JSON.stringify(g)); } catch { /* cheio */ } };

/** "/coach/alunos/AbC123" → "coach/alunos": tira códigos de pessoas e números. */
export function nomeDaTela(caminho: string): string {
  const p = caminho.split('/').filter(Boolean).filter((x) => /^[a-z-]{1,24}[0-9]{0,2}$/.test(x)).slice(0, 2);
  return p.join('/') || 'hoje';
}

export function contarTela(caminho: string) {
  const g = ler(); const t = nomeDaTela(caminho);
  g.telas[t] = Math.min(50, (g.telas[t] ?? 0) + 1);
  gravar(g);
}

/** Manda o que foi contado nos dias anteriores e os passos novos da conta. Uma tentativa por abertura. */
export async function mandarUso(uid: string, passos: { questionario: boolean; treino: boolean }) {
  const g = ler(); const chave = `bc_uso_passos_${uid}`;
  let ja: string[] = []; try { ja = JSON.parse(localStorage.getItem(chave) || '[]'); } catch { /* vazio */ }
  const marcos = (['questionario', 'treino'] as const).filter((k) => passos[k] && !ja.includes(k));
  const temTelas = g.dia !== hoje() && Object.keys(g.telas).length > 0;
  if (!marcos.length && !temTelas) { if (g.dia !== hoje()) gravar({ dia: hoje(), telas: {} }); return; }
  await chatApi({ acao: 'uso_enviar', telas: temTelas ? g.telas : {}, marcos });
  if (temTelas) gravar({ dia: hoje(), telas: {} });
  if (marcos.length) try { localStorage.setItem(chave, JSON.stringify([...ja, ...marcos])); } catch { /* cheio */ }
}

/** Quem ainda não tem conta: conta uma vez por aparelho cada passo (viu a página, testou, quis salvar). */
export function contarVisitante(evento: 'visita' | 'experimentou' | 'quis_salvar') {
  const chave = `bc_uso_${evento}`;
  try { if (localStorage.getItem(chave)) return; localStorage.setItem(chave, '1'); } catch { return; }
  const base = (import.meta.env.VITE_NEXIA_API_URL as string | undefined) || '';
  void fetch(`${base}/api/body-coach-chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'uso_visita', evento }), keepalive: true }).catch(() => undefined);
}
