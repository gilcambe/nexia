import { useState, useEffect } from "react";
import { Carregando } from "../../central/ui";

interface Item { id: string; nome: string; ultima: Date | null; status: 'verde' | 'amarelo' | 'vermelho' }

export default function FinanceAutomaticoPage() {
  const [itens, setItens] = useState<Item[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    // Simulação da busca de estados - em produção usaria o endpoint real
    setItens([
      { id: 'rotina', nome: 'Rotina 4x/dia', ultima: new Date(), status: 'verde' },
      { id: 'pluggy', nome: 'Bancos (Pluggy)', ultima: new Date(Date.now() - 40 * 3600000), status: 'vermelho' },
      { id: 'notificacao', nome: 'Notificação', ultima: new Date(Date.now() - 10000), status: 'verde' },
      { id: 'cotacao', nome: 'Cotações', ultima: new Date(Date.now() - 30000), status: 'verde' },
      { id: 'email', nome: 'E-mail Diário', ultima: new Date(Date.now() - 50000), status: 'verde' },
      { id: 'robos', nome: 'Robôs no Pregão', ultima: new Date(Date.now() - 7200000), status: 'amarelo' },
    ]);
    setCarregando(false);
  }, []);

  const formatarTempo = (d: Date | null) => d ? `rodou há ${Math.floor((Date.now() - d.getTime()) / 3600000)} h` : 'Nunca rodou';

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold mb-6">⚙️ Saúde das Automações</h1>
      {carregando ? <Carregando /> : (
        <div className="space-y-3">
          {itens.map(i => (
            <div key={i.id} className="flex items-center justify-between p-4 bg-nexia-surface2 rounded-xl border border-nexia-border">
              <div>
                <div className="font-medium">{i.nome}</div>
                <div className="text-xs text-nexia-muted">{formatarTempo(i.ultima)}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${i.status === 'verde' ? 'bg-green-500' : i.status === 'amarelo' ? 'bg-yellow-500' : 'bg-red-500'}`} />
                <button className="text-xs border border-nexia-border px-2 py-1 rounded hover:bg-white/5">Rodar</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
