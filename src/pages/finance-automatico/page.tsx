import { useState, useEffect } from 'react';
import { getCollection, updateDoc, doc } from '@/services/api';

export default function AutomacaoStatus() {
  const [status, setStatus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      // Busca status do config_automatico
      const data = await getCollection('config_automatico');
      
      const calcularStatus = (item: any) => {
        const agora = new Date().getTime();
        const ultimaVez = new Date(item.ultima_execucao).getTime();
        const diffHoras = (agora - ultimaVez) / (1000 * 60 * 60);

        let status = 'verde';
        if (item.id === 'rotina' && diffHoras > 12) status = 'vermelho';
        else if (item.id === 'pluggy' && diffHoras > 36) status = 'vermelho';
        else if (item.id === 'cotacoes' && diffHoras > 24) status = 'vermelho';
        else if (diffHoras > 24) status = 'amarelo';

        return status;
      };

      const formatarTempo = (dataStr: string) => {
        const diff = (new Date().getTime() - new Date(dataStr).getTime()) / (1000 * 60 * 60);
        if (diff < 1) return 'rodou agora';
        if (diff < 24) return `rodou há ${Math.floor(diff)} h`;
        return `rodou há ${Math.floor(diff / 24)} d`;
      };

      setStatus(data.map((item: any) => ({
        ...item,
        status: calcularStatus(item),
        tempo_atras: formatarTempo(item.ultima_execucao)
      })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStatus(); }, []);

  const runNow = async (id: string) => {
    await updateDoc('config_automatico', id, { rodar_agora: true });
    alert('Comando enviado!');
  };

  return (
    <div className=\"p-6\">
      <h1 className=\"text-2xl font-bold mb-4\">Status das Automações</h1>
      {loading ? <p>Carregando...</p> : (
        <div className=\"grid gap-4\">
          {status.map((item: any) => (
            <div key={item.id} className=\"p-4 border rounded shadow flex items-center justify-between\">
              <div>
                <h2 className=\"font-semibold\">{item.nome}</h2>
                <p className=\"text-sm text-gray-500\">Rodou há {item.tempo_atras}</p>
              </div>
              <div className=\"flex items-center gap-4\">
                <div className={`w-4 h-4 rounded-full ${item.status === 'verde' ? 'bg-green-500' : item.status === 'amarelo' ? 'bg-yellow-500' : 'bg-red-500'}`} />
                {item.pode_rodar && <button onClick={() => runNow(item.id)} className=\"bg-blue-600 text-white px-3 py-1 rounded\">Rodar</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
