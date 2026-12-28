// Testadores do app Android (teste fechado do Google Play). Troque os links aqui se mudarem.
import { chatApi } from './chat';

export const TESTADOR = {
  grupo: 'https://groups.google.com/g/nexia-bodycoach-testes',
  ativarTeste: 'https://play.google.com/apps/testing/app.nexia.bodycoach',
  instalar: 'https://play.google.com/store/apps/details?id=app.nexia.bodycoach',
  convite: 'https://bodycoach.kernex.com.br/body-coach/testador',
  diasPremium: 30,
  diasInstalado: 14,
  diasBonus: 10,
};

export const CHAVE_TESTADOR_OK = 'bc_testador_ok';
const CHAVE_BANNER_FECHADO = 'bc_testador_banner_fechado';

const CHAVE_PLAY = 'bc_aberto_pela_play';
const CHAVE_DIAS_PLAY = 'bc_play_dias';
const SETE_DIAS = 7 * 86400000;

const ler = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k: string, v = '1') => { try { localStorage.setItem(k, v); } catch { /* ok */ } };

export const marcarTestadorOk = () => gravar(CHAVE_TESTADOR_OK);
// "Agora não" esconde o convite por 7 dias (antes era para sempre e quase ninguém via de novo).
export const fecharBannerTestador = (agora = Date.now()) => gravar(CHAVE_BANNER_FECHADO, String(agora));
const fechadoRecente = (agora = Date.now()) => { const v = Number(ler(CHAVE_BANNER_FECHADO)); return v > 1 && agora - v < SETE_DIAS; };

// O app da Play Store (TWA) abre o site com o referrer android-app://app.nexia.bodycoach. Guardado na sessão
// porque o referrer some ao trocar de tela.
export function abertoPelaPlay(): boolean {
  try {
    if (sessionStorage.getItem(CHAVE_PLAY)) return true;
    if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://app.nexia.bodycoach')) { sessionStorage.setItem(CHAVE_PLAY, '1'); return true; }
  } catch { /* ok */ }
  return false;
}

const hojeBR = (agora = Date.now()) => new Date(agora - 3 * 3600000).toISOString().slice(0, 10);
export function diasPlay(): string[] { try { const v = JSON.parse(ler(CHAVE_DIAS_PLAY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }

// Uma vez por dia, quando aberto pelo app da Play: guarda o dia e avisa o servidor (que dá o bônus).
// O AppShell chama em qualquer tela; o cartão do Início reaproveita o mesmo pedido. Sem rede, o dia não é marcado e tenta de novo.
let pedidoDia: Promise<DiaTestador | null> | null = null;
let diaPedido = '';
export function registrarDiaPlay(agora = Date.now()): Promise<DiaTestador | null> {
  if (!abertoPelaPlay()) return Promise.resolve(null);
  const hoje = hojeBR(agora);
  if (pedidoDia && diaPedido === hoje) return pedidoDia;
  if (diasPlay().includes(hoje)) return Promise.resolve(null);
  diaPedido = hoje;
  pedidoDia = chatApi<DiaTestador>({ acao: 'acesso_testador_dia' }).then((r) => {
    gravar(CHAVE_DIAS_PLAY, JSON.stringify([...diasPlay(), hoje].slice(-60)));
    return r;
  }).catch(() => { pedidoDia = null; return null; });
  return pedidoDia;
}
export interface DiaTestador { ok: boolean; dias: number; meta: number; bonus: boolean; jaTemBonus: boolean }

const ehAndroid = () => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

// Convite: em todo Android (navegador ou app instalado pelo site), menos no app da Play, para quem ainda não ganhou.
export function mostrarBannerTestador(agora = Date.now()): boolean {
  if (!ehAndroid() || abertoPelaPlay()) return false;
  return !ler(CHAVE_TESTADOR_OK) && !fechadoRecente(agora);
}

// Quem já ganhou o prêmio mas abre pelo site: lembrar de abrir pelo app da Play (só lá conta para o Google).
export function lembrarAbrirPelaPlay(): boolean {
  return ehAndroid() && !abertoPelaPlay() && !!ler(CHAVE_TESTADOR_OK) && diasPlay().length < 14;
}

export interface PremioTestador { ok: boolean; jaGanhou: boolean; dias?: number; pagoAte?: number; em?: number }
export const pedirPremioTestador = () => chatApi<PremioTestador>({ acao: 'acesso_testador' });

export interface Testador { uid: string; email: string; nome: string; em: number; dias?: number; ultimo?: number; passos?: Partial<Record<PassoTestador, number>>; premio?: boolean; primeiroDia?: string }
export type PassoTestador = 'cadastro' | 'grupo' | 'teste' | 'instalar';
// Avisa o servidor que a pessoa tocou num passo (o dono vê no painel). Sem conta ou sem rede: ignora.
export const marcarPassoTestador = (passo: PassoTestador) => { void chatApi({ acao: 'acesso_testador_passo', passo }).catch(() => {}); };
// Conta criada num Android depois que os termos passaram a falar do teste: o e-mail entra sozinho na lista (uma vez).
export function entrarNaListaDeTeste(uid: string, criadaEm: string | undefined) {
  if (!ehAndroid() || !criadaEm || criadaEm < '2026-12-24T15:00') return;
  const k = `bc_testador_cadastro_${uid}`;
  if (ler(k)) return;
  gravar(k);
  marcarPassoTestador('cadastro');
}
export const listarTestadores = () => chatApi<{ testadores: Testador[] }>({ acao: 'acesso_testadores' });
