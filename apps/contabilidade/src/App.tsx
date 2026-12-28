import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Marca from './components/Marca';
import Painel from './pages/Painel';
import Empresas from './pages/Empresas';
import Lancamentos from './pages/Lancamentos';
import Conciliacao from './pages/Conciliacao';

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

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <NavLink to="/" className="text-tinta"><Marca alt={34} /></NavLink>
          {/* Menu enxuto: só Início e Empresas (config fica fora do menu). */}
          <nav className="flex items-center gap-1">
            <Item to="/">Início</Item>
            <Item to="/conciliacao">Conciliação</Item>
            <Item to="/empresas">Empresas</Item>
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
          <Route path="/empresas" element={<Empresas />} />
          <Route path="/empresa/:id" element={<Lancamentos />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
