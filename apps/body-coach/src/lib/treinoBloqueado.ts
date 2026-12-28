// "Treino com a tela bloqueada", como um player de música (Spotify): o aluno bloqueia o celular e o
// treino continua. Grátis, sem app nativo: um som de fundo em repetição mantém a página viva, e o
// controle de mídia da tela de bloqueio mostra o exercício e o descanso, com botões
// (pular descanso, +15 s, -15 s). Assim o bip e a voz do fim do descanso tocam com a tela apagada.
// Liga sozinho ao iniciar o treino; o aluno só desliga se quiser (fica lembrado).
//
// Música de outros apps (21/12/2026): um <audio> tocando toma o "foco de áudio" do Android e PAUSA
// Spotify, Deezer e YouTube. Por isso o padrão agora é o "modo música": o mesmo tom inaudível sai
// pelo Web Audio, que mantém a página viva sem tomar o foco (a música do aluno continua).
// Os botões na tela de bloqueio só existem com <audio>: ficam como opção ("Controles na tela"),
// avisando que pausam a música de outros apps.

const CHAVE = 'bc_treino_bloqueado';
const CHAVE_CONTROLES = 'bc_bloqueio_controles';
let fundoWa: OscillatorNode | null = null;

// Controles na tela de bloqueio (pausa a música de outros apps). Padrão: desligado.
export function controlesLigados(): boolean {
  try { return localStorage.getItem(CHAVE_CONTROLES) === '1'; } catch { return false; }
}
export function definirControles(ligar: boolean): void {
  try { localStorage.setItem(CHAVE_CONTROLES, ligar ? '1' : '0'); } catch { /* sem armazenamento */ }
}
let audio: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
let urlFundo = '';

export function bloqueadoLigado(): boolean {
  try { return localStorage.getItem(CHAVE) !== '0'; } catch { return true; }
}

export const bloqueadoAtivo = () => (!!audio && !audio.paused) || (!!fundoWa && ctx?.state === 'running');

// Modo música: tom de fundo pelo Web Audio (não pausa Spotify/YouTube/Deezer).
async function ligarFundoWebAudio(): Promise<boolean> {
  const c = contexto();
  if (!c) return false;
  if (c.state === 'suspended') await c.resume().catch(() => undefined);
  if (!fundoWa) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.frequency.value = FUNDO_HZ;
    g.gain.value = FUNDO_AMPLITUDE / 32767;
    osc.connect(g).connect(c.destination);
    osc.start();
    fundoWa = osc;
  }
  return c.state === 'running';
}
function desligarFundoWebAudio(): void {
  try { fundoWa?.stop(); fundoWa?.disconnect(); } catch { /* ok */ }
  fundoWa = null;
}

// WAV de 10 s (8 kHz, 16 bits), gerado na hora: nada para baixar.
// - 10 s: o Chrome do Android ignora som com menos de 5 s (não põe o controle na tela de bloqueio).
// - NÃO pode ser silêncio puro: o Chrome mede o volume real e congela a página "muda" quando a
//   tela apaga. Por isso é um tom de 20 Hz bem baixo (cerca de -40 dB): o Chrome conta como som
//   tocando, mas o ouvido não escuta (alto-falante de celular nem reproduz 20 Hz).
// 20 Hz x 10 s = 200 ondas inteiras: a repetição emenda sem clique.
export const FUNDO_HZ = 20;
export const FUNDO_AMPLITUDE = 330; // de 32767
const TAXA = 8000;
const n = 80000;
function wavFundo(): string {
  if (urlFundo) return urlFundo;
  const b = new ArrayBuffer(44 + n * 2);
  const v = new DataView(b);
  const txt = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVE'); txt(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, TAXA, true);
  v.setUint32(28, TAXA * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(FUNDO_AMPLITUDE * Math.sin((2 * Math.PI * FUNDO_HZ * i) / TAXA)), true);
  urlFundo = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  return urlFundo;
}

function contexto(): AudioContext | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = ctx ?? new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

// Bip do fim do descanso. Usa um único contexto de áudio, criado no toque do "Iniciar treino":
// com a tela apagada o navegador não deixa começar um novo, mas deixa usar o que já existe.
export function bipe(): void {
  try {
    const c = contexto();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.4, c.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + 0.65);
  } catch { /* sem áudio */ }
}

// Precisa ser chamado dentro de um toque (o navegador só deixa tocar áudio assim).
export async function ligarBloqueado(): Promise<boolean> {
  try { localStorage.setItem(CHAVE, '1'); } catch { /* sem armazenamento */ }
  if (!controlesLigados()) {
    try { audio?.pause(); } catch { /* ok */ }
    try { return await ligarFundoWebAudio(); } catch { return false; }
  }
  desligarFundoWebAudio();
  try {
    audio = audio ?? new Audio(wavFundo());
    audio.loop = true;
    audio.volume = 1;
    try { contexto(); } catch { /* sem áudio: o bip cria depois */ }
    await audio.play();
    const ms = navigator.mediaSession;
    if (ms) {
      ms.playbackState = 'playing';
      // "pausar" na tela de bloqueio não deve parar o treino sem querer: só volta a tocar.
      try { ms.setActionHandler('pause', () => { void audio?.play(); }); } catch { /* sem suporte */ }
      try { ms.setActionHandler('play', () => { void audio?.play(); }); } catch { /* sem suporte */ }
    }
    return true;
  } catch { return false; }
}

export function desligarBloqueado(lembrar = true): void {
  if (lembrar) { try { localStorage.setItem(CHAVE, '0'); } catch { /* ok */ } }
  try { audio?.pause(); } catch { /* ok */ }
  desligarFundoWebAudio();
  controlesTelaBloqueada(null);
  try { if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } } catch { /* ok */ }
}

// Mostra na tela de bloqueio o que está acontecendo. Com descanso, aparece a barra de tempo.
export function mostrarNaTelaBloqueada(titulo: string, linha: string, descanso?: { total: number; passou: number }): void {
  if (!bloqueadoAtivo() || !navigator.mediaSession || typeof MediaMetadata === 'undefined') return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: titulo, artist: linha, album: 'Body Coach',
      artwork: [{ src: '/body-coach/icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
    if (descanso && descanso.total > 0) {
      navigator.mediaSession.setPositionState?.({ duration: descanso.total, position: Math.min(descanso.total, Math.max(0, descanso.passou)), playbackRate: 1 });
    } else {
      navigator.mediaSession.setPositionState?.();
    }
  } catch { /* navegador sem suporte: segue sem */ }
}

// Botões da tela de bloqueio durante o descanso (como "próxima música" e "avançar 15 s").
// Sem descanso, passe null: os botões somem.
export interface ControlesDescanso { pular: () => void; mais15: () => void; menos15: () => void }
export function controlesTelaBloqueada(c: ControlesDescanso | null): void {
  const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
  if (!ms) return;
  const por = (acao: Parameters<MediaSession['setActionHandler']>[0], fn: (() => void) | null) => { try { ms.setActionHandler(acao, fn); } catch { /* sem suporte */ } };
  por('nexttrack', c ? c.pular : null);
  por('seekforward', c ? c.mais15 : null);
  por('seekbackward', c ? c.menos15 : null);
}
