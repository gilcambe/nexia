// Guarda um treino curto (câmera, braço, cardio com avatar) no aparelho e na nuvem, no formato de sempre.
import { setUserDoc } from '@/lib/userData';
export async function anotarTreino(uid: string, w: { titulo: string; minutos: number; series?: number; kg?: number; melhores?: Record<string, { weight: number; reps: number }>; cardio?: { tipo: string; minutos: number; km: number | null }[]; origem: string }): Promise<void> {
  const doc = { user_id: uid, title: w.titulo, done_at: new Date().toISOString(), duration_min: Math.max(1, Math.round(w.minutos)), exercises: Object.keys(w.melhores ?? {}).length || 1, sets: w.series ?? 0, volume_kg: w.kg ?? 0, series_por_grupo: {}, melhores: w.melhores ?? {}, cardio: w.cardio ?? [], origem: w.origem };
  try { const k = `bc_workouts_${uid}`; const l = JSON.parse(localStorage.getItem(k) || '[]'); localStorage.setItem(k, JSON.stringify([...(Array.isArray(l) ? l : []), doc])); } catch { /* sem armazenamento */ }
  await setUserDoc(uid, 'workouts', `${w.origem}-${Date.now()}`, doc);
}
