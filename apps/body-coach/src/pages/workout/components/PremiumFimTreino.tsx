import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PLANOS_PREMIUM, verAcesso } from '@/lib/acesso';

// Momento feliz (fim do treino) é o melhor para oferecer o Premium (14/12/2026).
// Só para quem está no plano grátis, no máximo 1 vez por dia; some com "Agora não".
const CHAVE = 'bc_premium_fim_treino';
export default function PremiumFimTreino() {
  const [mostrar, setMostrar] = useState(false);
  useEffect(() => {
    const hoje = new Date().toDateString();
    try { if (localStorage.getItem(CHAVE) === hoje) return; } catch { /* sem armazenamento */ }
    let vivo = true;
    verAcesso().then((a) => { if (vivo && a.situacao === 'basico' && a.papel !== 'aluno') setMostrar(true); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  if (!mostrar) return null;
  const fechar = () => { setMostrar(false); try { localStorage.setItem(CHAVE, new Date().toDateString()); } catch { /* ok */ } };
  return (
    <div className="mx-auto mt-4 max-w-md rounded-2xl bg-gradient-to-br from-[#1c1917] to-[#431407] p-4 text-left text-white" data-testid="premium-fim-treino">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#fb923c]"><i className="ri-vip-crown-line mr-1"></i>Treino feito! Quer ir mais longe?</p>
      <p className="mt-1 text-sm">No Premium: coach de IA sem limite, evolução com fotos e medidas, exames, equipe e todas as ferramentas.</p>
      <div className="mt-3 flex items-center gap-2">
        <Link to="/planos" onClick={fechar} className="flex-1 rounded-xl bg-[#ea580c] px-4 py-2.5 text-center text-sm font-bold" data-testid="premium-fim-ver">
          Ver o Premium · R$ {PLANOS_PREMIUM.mensal.valor.toFixed(2).replace('.', ',')}/mês
        </Link>
        <button type="button" onClick={fechar} className="rounded-xl px-3 py-2.5 text-xs font-semibold text-white/70">Agora não</button>
      </div>
    </div>
  );
}
