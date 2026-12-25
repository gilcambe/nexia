import type { SexoAvatar } from './movimentos';
// Bicicleta desenhada atrás do personagem (a filmada some no escuro). Posições medidas em cada vídeo, na tela de 640x720.
const ONDE = { m: { banco: [140, 462], guidao: [575, 262], pedal: [305, 640], roda: [470, 668] }, f: { banco: [540, 372], guidao: [62, 356], pedal: [410, 676], roda: [205, 690] } } as const;
export function cenaComBicicleta(fundo: HTMLImageElement, sexo: SexoAvatar): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 640; c.height = 720; const x = c.getContext('2d')!; const k = Math.max(640 / fundo.width, 720 / fundo.height); x.drawImage(fundo, (640 - fundo.width * k) / 2, (720 - fundo.height * k) / 2, fundo.width * k, fundo.height * k);
  const o = ONDE[sexo]; const d = o.guidao[0] > o.banco[0] ? 1 : -1; const [rx, ry] = o.roda; x.lineCap = 'round'; x.lineJoin = 'round';
  const tubo = (p: readonly (readonly number[])[], l: number) => { for (const [cor, w] of [['#ff3f8e', l + 7], ['#12081f', l + 2], ['#3b2358', l * 0.4]] as [string, number][]) { x.strokeStyle = cor; x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } };
  tubo([[rx + d * 95, 716], [o.pedal[0] - d * 190, 716]], 22);
  x.fillStyle = '#12081f'; x.beginPath(); x.arc(rx, ry, 122, 0, 7); x.fill(); x.lineWidth = 12; x.strokeStyle = '#27e0ff'; x.stroke(); x.lineWidth = 3; x.strokeStyle = 'rgba(39,224,255,.45)'; x.beginPath(); x.arc(rx, ry, 88, 0, 7); x.stroke();
  tubo([[o.banco[0], o.banco[1] + 20], o.pedal, [rx, ry]], 24); tubo([[o.banco[0] + d * 40, o.banco[1] + 95], [rx + d * 6, ry - 210], [o.guidao[0] - d * 70, o.guidao[1] + 60]], 24); tubo([[rx, ry], [rx + d * 6, ry - 210]], 22);
  tubo([[o.guidao[0] - d * 70, o.guidao[1] + 60], [o.guidao[0] - d * 40, o.guidao[1] + 24], [o.guidao[0] + d * 30, o.guidao[1] + 16]], 14); tubo([[o.banco[0] - d * 45, o.banco[1] + 8], [o.banco[0] + d * 55, o.banco[1] + 14]], 22);
  x.fillStyle = '#ff3f8e'; x.beginPath(); x.arc(o.pedal[0], o.pedal[1], 34, 0, 7); x.fill(); x.fillStyle = '#12081f'; x.beginPath(); x.arc(o.pedal[0], o.pedal[1], 24, 0, 7); x.fill();
  return c;
}
