// O aluno tem personal? (22/12/2026) Usado no rodapé: quem tem personal vê "Personal" (conversa com ele)
// no lugar de "Coach IA"; a IA fica no botão do topo. Uma chamada por sessão (guardada), para poupar o banco.
import { useEffect, useState } from 'react';
import { chatApi } from './chat';

const CHAVE = 'bc_tem_personal';

export function useTemPersonal(uid: string | undefined, ativo: boolean): boolean {
  const [tem, setTem] = useState(() => {
    try { return !!uid && sessionStorage.getItem(CHAVE) === `${uid}:1`; } catch { return false; }
  });
  useEffect(() => {
    if (!uid || !ativo) return;
    try { const g = sessionStorage.getItem(CHAVE); if (g && g.startsWith(`${uid}:`)) { setTem(g === `${uid}:1`); return; } } catch { /* sem armazenamento */ }
    let vivo = true;
    chatApi<{ personal: unknown }>({ acao: 'meu_personal' })
      .then((r) => { if (!vivo) return; const sim = !!r.personal; setTem(sim); try { sessionStorage.setItem(CHAVE, `${uid}:${sim ? 1 : 0}`); } catch { /* ok */ } })
      .catch(() => undefined);
    return () => { vivo = false; };
  }, [uid, ativo]);
  return tem;
}
