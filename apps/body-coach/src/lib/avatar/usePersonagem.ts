import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/feature/AuthContext';
import { lerAvatar } from '@/lib/avaliacao/avatar';
import { useCorpoBase } from '@/pages/ferramentas/useCorpoBase';
import { sexoDoCadastro } from '@/lib/sexoCadastro';
import { getUserDoc, setUserDoc } from '@/lib/userData';
import { montar, type Personagem } from './personagens';

let guardado: { uid: string; p: Personagem | null } | null = null; const ouvintes = new Set<() => void>();
/** O personagem escolhido. Sem escolha, usa o sexo (Evolução, perfil ou cadastro) e o tom de pele da pessoa. */
export function usePersonagem() {
  const { user } = useAuth(); const b = useCorpoBase(); const [, muda] = useState(0); const uid = user?.id;
  useEffect(() => { const f = () => muda((n) => n + 1); ouvintes.add(f); if (uid && guardado?.uid !== uid) void getUserDoc<Personagem>(uid, 'profile', 'personagem').then((p) => { guardado = { uid, p }; ouvintes.forEach((o) => o()); }).catch(() => undefined); return () => { ouvintes.delete(f); }; }, [uid]);
  const p = uid && guardado?.uid === uid ? guardado.p : null; const temAvatar = !!b.avatar; const a = lerAvatar(b.avatar, b.sexo ?? (sexoDoCadastro() || null));
  const pronto = useMemo(() => montar(p, a.sexo, temAvatar ? a.pele : undefined), [p, a.sexo, a.pele, temAvatar]);
  const salvar = useCallback(async (n: Personagem) => { if (!uid) return; guardado = { uid, p: n }; ouvintes.forEach((o) => o()); await setUserDoc(uid, 'profile', 'personagem', { base: n.base, nome: n.nome ?? '', lema: n.lema ?? '', pele: n.pele ?? null, cena: n.cena ?? null, foto: n.foto ?? null, eu: n.eu ?? null, rosto: n.rosto ?? null }, false); }, [uid]);
  return { personagem: pronto, escolha: p, salvar };
}
