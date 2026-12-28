import { NavLink, useLocation } from 'react-router-dom';
import { grupoDaTela } from '@/lib/gruposTelas';

// Abas do topo: as telas do mesmo assunto ficam a um toque, sem passar pelo menu.
export default function AbasDoGrupo({ coach }: { coach: boolean }) {
  const { pathname } = useLocation();
  const g = grupoDaTela(pathname, coach);
  if (!g || g.telas.length < 2) return null;
  return (
    <nav className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Telas deste assunto" data-testid="abas-grupo">
      {g.telas.map((t) => (
        <NavLink key={t.to} to={t.to} end className={({ isActive }) => `shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${isActive ? 'bg-primary-500 text-white' : 'border border-background-200 bg-background-50 text-foreground-600'}`}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
