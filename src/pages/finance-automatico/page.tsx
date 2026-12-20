import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';

export default function FinanceAutomaticoPage() {
  const [itens, setItens] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function carregar() {
    setLoading(true);
    const { data } = await api.post('/api/prumo', { acao: 'verificar_saude' });
    setItens(data || []);
    setLoading(false);
  }

  useEffect(() => { carregar(); }, []);

  const getCor = (status: string) => {
    if (status === 'verde') return 'bg-green-500';
    if (status === 'amarelo') return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Automações Financeiras</h1>
      {loading ? <p>Carregando status...</p> : (
        <div className="space-y-4">
          {itens.map((i: any) => (
            <div key={i.id} className="p-4 border rounded-lg flex items-center justify-between bg-white shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${getCor(i.status)}`} />
                <div>
                  <p className="font-semibold">{i.nome}</p>
                  <p className="text-sm text-gray-500">
                    {i.data ? `Rodou há ${Math.round(i.diffHoras)}h` : 'Nunca rodou'}
                  </p>
                </div>
              </div>
              {i.status === 'vermelho' && (
                <button onClick={carregar} className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded">
                  Rodar agora
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
