import { useAuth } from '@/components/feature/AuthContext';
import { sexoDe } from '@/lib/dayPlan';

// Regra do dono (13/12/2026): o que é só para mulher (ciclo menstrual, gestante, pós-parto) aparece só para mulher.
// Sem o sexo no perfil, mostra (para não esconder de uma mulher que ainda não preencheu).
export function mostraSoMulher(sexo: 'F' | 'M' | null): boolean {
  return sexo !== 'M';
}

export function useMostraSoMulher(): boolean {
  const { profile } = useAuth();
  const ob = (profile?.onboarding ?? {}) as Record<string, unknown>;
  return mostraSoMulher(sexoDe({ ...ob, gender: profile?.gender }));
}
