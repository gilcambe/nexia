import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Marca } from './components/Marca';
import { Obrigações } from './pages/Obrigacoes';
import Fiscal from './pages/Fiscal';
import Conciliacao from './pages/Conciliacao';

export function App() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b bg-background/50 backdrop-blur sticky top-0 z-10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Marca />
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium">
            <Link
              to="/obrigacoes"
              className={`transition-colors hover:text-primary ${
                location.pathname === '/obrigacoes' ? 'text-primary font-semibold' : 'text-muted-foreground'
              }`}
            >
              Obrigações
            </Link>
            <Link
              to="/conciliacao"
              className={`transition-colors hover:text-primary ${
                location.pathname === '/conciliacao' ? 'text-primary font-semibold' : 'text-muted-foreground'
              }`}
            >
              Conciliação
            </Link>
            <Link
              to="/fiscal"
              className={`transition-colors hover:text-primary ${
                location.pathname === '/fiscal' ? 'text-primary font-semibold' : 'text-muted-foreground'
              }`}
            >
              Fiscal
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
        <Routes>
          <Route path="/" element={<Obrigações />} />
          <Route path="/obrigacoes" element={<Obrigações />} />
          <Route path="/conciliacao" element={<Conciliacao />} />
          <Route path="/fiscal" element={<Fiscal />} />
        </Routes>
      </main>

      <div className="md:hidden border-t bg-background p-3 flex justify-around text-xs font-medium">
        <Link
          to="/obrigacoes"
          className={location.pathname === '/obrigacoes' ? 'text-primary font-semibold' : 'text-muted-foreground'}
        >
          Obrigações
        </Link>
        <Link
          to="/conciliacao"
          className={location.pathname === '/conciliacao' ? 'text-primary font-semibold' : 'text-muted-foreground'}
        >
          Conciliação
        </Link>
        <Link
          to="/fiscal"
          className={location.pathname === '/fiscal' ? 'text-primary font-semibold' : 'text-muted-foreground'}
        >
          Fiscal
        </Link>
      </div>
    </div>
  );
}

export default App;
