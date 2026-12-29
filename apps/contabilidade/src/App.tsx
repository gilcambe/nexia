import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import Documentos from './pages/Documentos';
import Obrigacoes from './pages/Obrigacoes';

// Exemplo básico de App com menu e rotas para contabilidade
export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="font-bold text-lg text-gray-800">KERNEX Contabilidade</div>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link to="/" className="text-gray-600 hover:text-blue-600">Início</Link>
          <Link to="/documentos" className="text-gray-600 hover:text-blue-600">Documentos</Link>
          <Link to="/obrigacoes" className="text-gray-600 hover:text-blue-600">Obrigações</Link>
        </nav>
      </header>

      <main className="flex-1">
        <Routes>
          <Route path="/documentos" element={<Documentos />} />
          <Route path="/obrigacoes" element={<Obrigacoes />} />
          <Route path="/" element={
            <div className="p-8 text-center">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Bem-vindo ao KERNEX Contabilidade</h1>
              <p className="text-gray-600 mb-4">Acesse a aba Documentos para transformar recibos e notas em lançamentos automaticamente.</p>
              <div className="flex justify-center gap-3">
                <Link to="/documentos" className="inline-block bg-blue-600 text-white font-medium px-4 py-2 rounded-lg text-sm">
                  Ir para Documentos
                </Link>
                <Link to="/obrigacoes" className="inline-block bg-emerald-600 text-white font-medium px-4 py-2 rounded-lg text-sm">
                  Ver Obrigações
                </Link>
              </div>
            </div>
          } />
        </Routes>
      </main>
    </div>
  );
}
