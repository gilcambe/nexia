// Resumo da semana em texto para mandar no WhatsApp (14/12/2026): só números reais dos treinos salvos.
import type { TreinoFeito } from './conquistas';

export function textoResumoSemana(treinos: TreinoFeito[], agora = Date.now()): string {
  const semana = treinos.filter((t) => t.done_at && agora - Date.parse(t.done_at) <= 7 * 86400000 && Date.parse(t.done_at) <= agora);
  const minutos = semana.reduce((s, t) => s + (Number(t.duration_min) || 0), 0);
  const volume = Math.round(semana.reduce((s, t) => s + (Number(t.volume_kg) || 0), 0));
  const km = Math.round(semana.reduce((s, t) => s + (t.cardio ?? []).reduce((a, c) => a + (Number(c.km) || 0), 0), 0) * 10) / 10;
  const linhas = [
    '💪 Minha semana no Body Coach',
    `🏋️ Treinos: ${semana.length}`,
    ...(minutos ? [`⏱️ Tempo treinando: ${minutos} min`] : []),
    ...(volume ? [`📦 Peso levantado: ${volume.toLocaleString('pt-BR')} kg`] : []),
    ...(km ? [`🏃 Cardio: ${String(km).replace('.', ',')} km`] : []),
    semana.length ? 'Bora junto na próxima semana?' : 'Semana de descanso. Na próxima eu volto!',
  ];
  return linhas.join('\n');
}
export const linkWhats = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`;
