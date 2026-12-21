import { useState, useEffect } from "react";
import { Carregando } from "../../central/ui";

interface Item { id: string; nome: string; ultima: Date | null; status: 'verde' | 'amarelo' | 'vermelho' }

export default function FinanceAutomaticoPage() {
  const [itens, setItens] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const AUTOMACAO_CONFIG = [
    { id: 'rotina', label: 'Rotina Financeira', prazo: 12 },
    { id: 'pluggy', label: 'Bancos (Pluggy)', prazo: 36 },
    { id: 'notificacao', label: 'Captura Notificação', prazo: 72 },
    { id: 'cotacao', label: 'Cotações', prazo: 24 },
    { id: 'email', label: 'E-mail Diário', prazo: 24 },
    { id: 'robos', label: 'Robôs Pregão', prazo: 12 }
  ];

  async function carregar() {
    setLoading(true);
    try {
      const { data } = await api.get('/api/prumo?acao=status-automatico');
      setItens(data || []);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  async function rodarAgora(id: string) {
    await api.post('/api/prumo', { acao: 'rodar-automatico', id });
    carregar();
  }

  useEffect(() => { carregar(); }, []);

  const getStatus = (item: any) => {
    const config = AUTOMACAO_CONFIG.find(c => c.id === item.id);
    if (!config) return 'verde';
    if (item.ultimoErro) return 'vermelho';
    const diffHours = (Date.now() - new Date(item.ultimaVez || 0).getTime()) / 3600000;
    if (diffHours > config.prazo) return 'vermelho';
    if (diffHours > config.prazo * 0.7) return 'amarelo';
    return 'verde';
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold mb-6">⚙️ Saúde das Automações</h1>
      {loading ? <Carregando /> : (
        <div className="space-y-3">
          {AUTOMACAO_CONFIG.map(config => {
            const item = itens.find(s => s.id === config.id) || { id: config.id, ultimaVez: null, ultimoErro: null };
            const status = getStatus(item);
            return (
              <div key={config.id} className="flex items-center justify-between p-4 bg-nexia-surface2 rounded-xl border border-nexia-border">
                <div>
                  <div className="font-medium">{config.label}</div>
                  <div className="text-xs text-nexia-muted">{item.ultimaVez ? `Rodou há ${Math.round((Date.now() - new Date(item.ultimaVez).getTime()) / 3600000)}h` : 'Nunca rodou'}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${status === 'verde' ? 'bg-green-500' : status === 'amarelo' ? 'bg-yellow-500' : 'bg-red-500'}`} />
                  <button className="text-xs border border-nexia-border px-2 py-1 rounded hover:bg-white/5" onClick={() => rodarAgora(config.id)}>Rodar</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
