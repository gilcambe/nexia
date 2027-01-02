import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import Marca from './components/Marca';
import Painel from './pages/Painel';
import Empresas from './pages/Empresas';
import Lancamentos from './pages/Lancamentos';
import Conciliacao from './pages/Conciliacao';
import Obrigacoes from './pages/Obrigacoes';
import Ajustes from './pages/Ajustes';
import Entrar from './pages/Entrar';
import { useConta } from './lib/conta';

function Item({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        'px-4 py-2 rounded-full text-sm font-semibold transition ' +
        (isActive ? 'bg-kernexAzul text-white' : 'text-slate-600 hover:bg-slate-100')
      }
    >
      {children}
    </NavLink>
  );
}

function Conta() {
  const { usuario, carregando } = useConta();
  if (carregando) return null;
  if (!usuario) {
    return (
      <Link to="/entrar" className="ml-1 px-4 py-2 rounded-full text-sm font-semibold bg-kernexAzul text-white">
        Entrar
      </Link>
    );
  }
  const nome = usuario.nome || usuario.email || 'Minha conta';
  return (
    <Link to="/ajustes" title="Sua conta" className="ml-1 w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm font-bold"
      aria-label={`Conta: ${nome}`}>
      {nome.trim().charAt(0).toUpperCase()}
    </Link>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <NavLink to="/" className="text-tinta"><Marca alt={34} /></NavLink>
          {/* Menu enxuto (config — Ajustes — fica fora do menu, na engrenagem). */}
          <nav className="flex items-center gap-1">
            <Item to="/">Início</Item>
            <Item to="/conciliacao">Conciliação</Item>
            <Item to="/obrigacoes">Obrigações</Item>
            <Item to="/empresas">Empresas</Item>
            <NavLink to="/ajustes" title="Ajustes" aria-label="Ajustes"
              className={({ isActive }) => 'ml-1 w-9 h-9 rounded-full flex items-center justify-center transition ' + (isActive ? 'bg-kernexAzul text-white' : 'text-slate-500 hover:bg-slate-100')}>
              ⚙
            </NavLink>
            <Conta />
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
      <footer className="max-w-5xl mx-auto px-4 py-8 text-center text-xs text-slate-400">
        Demonstração com dados fictícios. A IA sugere; o contador revisa e assina.
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Layout>
        <Routes>
          <Route path="/" element={<Painel />} />
          <Route path="/conciliacao" element={<Conciliacao />} />
          <Route path="/obrigacoes" element={<Obrigacoes />} />
          <Route path="/empresas" element={<Empresas />} />
          <Route path="/empresa/:id" element={<Lancamentos />} />
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/ajustes" element={<Ajustes />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
