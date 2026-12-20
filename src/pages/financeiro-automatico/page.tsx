import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { api } from '@/services/api';

const AUTOMACAO_CONFIG = [
  { id: 'rotina', label: 'Rotina Financeira', prazo: 12 },
  { id: 'pluggy', label: 'Bancos (Pluggy)', prazo: 36 },
  { id: 'notificacao', label: 'Captura Notificação', prazo: 72 },
  { id: 'cotacao', label: 'Cotações', prazo: 24 },
  { id: 'email', label: 'E-mail Diário', prazo: 24 },
  { id: 'robos', label: 'Robôs Pregão', prazo: 12 }
];

export default function AutomacoesPage() {
  const [status, setStatus] = useState<any[]>([]);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const data = await api.get('/api/prumo?acao=status-automatico');
      setStatus(data);
    } catch (err) {
      console.error(err);
    }
  };

  const rodarAgora = async (id: string) => {
    await api.post('/api/prumo', { acao: 'rodar-automatico', id });
    fetchStatus();
  };

  const getStatusIcon = (item: any) => {
    const diffHours = (Date.now() - new Date(item.ultimaVez).getTime()) / 3600000;
    const prazo = AUTOMACAO_CONFIG.find(c => c.id === item.id)?.prazo || 24;

    if (item.ultimoErro) return <AlertCircle className=\"text-red-500\" />;
    if (diffHours > prazo) return <AlertTriangle className=\"text-yellow-500\" />;
    return <CheckCircle className=\"text-green-500\" />;
  };

  return (
    <Layout title=\"Automático Financeiro\">
      <div className=\"grid gap-4 md:grid-cols-2 lg:grid-cols-3\">
        {AUTOMACAO_CONFIG.map(config => {
          const item = status.find(s => s.id === config.id) || { id: config.id, ultimaVez: null, ultimoErro: null };
          return (
            <Card key={config.id}>
              <CardHeader className=\"flex flex-row items-center justify-between pb-2\">
                <CardTitle className=\"text-sm font-medium\">{config.label}</CardTitle>
                {getStatusIcon(item)}
              </CardHeader>
              <CardContent>
                <div className=\"text-sm text-muted-foreground\">
                  {item.ultimaVez ? `Rodou há ${Math.round((Date.now() - new Date(item.ultimaVez).getTime()) / 3600000)}h` : 'Nunca rodou'}
                </div>
                <Button variant=\"outline\" size=\"sm\" className=\"mt-4 w-full\" onClick={() => rodarAgora(config.id)}>Rodar agora</Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </Layout>
  );
}
