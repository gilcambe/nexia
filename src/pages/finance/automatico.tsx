import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { AlertTriangle, CheckCircle, Clock, RefreshCw, XCircle } from 'lucide-react';

export function AutomacoesFinanceiro() {
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);

  async function carregar() {
    setLoading(true);
    try {
      const res = await api.post('/api/automatico', { acao: 'verificar_saude' });
      setItens(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { carregar(); }, []);

  const formatarTempo = (data) => {
    if (!data) return 'Nunca rodou';
    const diff = (new Date() - new Date(data)) / 36e5;
    if (diff < 1) return 'rodou agora';
    return `rodou há ${Math.floor(diff)} h`;
  };

  return (
    <div className="p-4 bg-white rounded-lg shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold">Saúde das Automações</h2>
        <button onClick={carregar} className="p-2 hover:bg-gray-100 rounded-full" title="Atualizar">
          <RefreshCw className={loading ? 'animate-spin' : ''} size={20} />
        </button>
      </div>
      <div className="space-y-3">
        {itens.map(i => (
          <div key={i.id} className="flex items-center gap-3 p-3 border rounded-lg">
            {i.status === 'verde' && <CheckCircle className="text-green-500" size={20} />}
            {i.status === 'amarelo' && <AlertTriangle className="text-yellow-500" size={20} />}
            {i.status === 'vermelho' && <XCircle className="text-red-500" size={20} />}
            <div className="flex-1">
              <div className="font-semibold">{i.nome}</div>
              <div className="text-sm text-gray-500 flex items-center gap-1">
                <Clock size={14} /> {formatarTempo(i.data)}
              </div>
            </div>
            {i.pode_rodar && (
              <button className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded">Rodar agora</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
