import { useEffect, useState } from 'react';
import ReadinessCard from '@/pages/home/components/ReadinessCard';
import ContinuityCard from '@/pages/home/components/ContinuityCard';
import StreakCard from '@/pages/home/components/StreakCard';
import EvolutionMini from '@/pages/home/components/EvolutionMini';
import WeeklyReport from '@/pages/home/components/WeeklyReport';
import { useAuth } from '@/components/feature/AuthContext';
import { carregarTreinos } from '@/lib/ferramentas/useHistorico';
import { linkWhats, textoResumoSemana } from '@/lib/ferramentas/resumoWhats';

// Painéis que saíram da tela Hoje para ela ficar só com o essencial: sequência, prontidão,
// último treino, evolução e o relatório da semana.
export default function Resumo() {
  const { user } = useAuth();
  const [texto, setTexto] = useState('');
  useEffect(() => { if (user) void carregarTreinos(user.id).then((t) => setTexto(textoResumoSemana(t))).catch(() => {}); }, [user]);
  return (
    <div className="space-y-6">
      {/* Resumo da semana no WhatsApp (14/12/2026): texto pronto com os números reais. */}
      {texto && (
        <a href={linkWhats(texto)} target="_blank" rel="noreferrer" data-testid="resumo-whatsapp"
          className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white">
          <i className="ri-whatsapp-line text-lg"></i>Mandar meu resumo da semana no WhatsApp
        </a>
      )}
      <StreakCard />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ReadinessCard />
        <ContinuityCard />
      </div>
      <EvolutionMini />
      <WeeklyReport />
    </div>
  );
}
