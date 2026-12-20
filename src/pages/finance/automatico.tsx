import React, { useEffect, useState } from 'react';
import { Layout, Card, Typography, List, Tag, Button, Spin, message } from 'antd';
import { api } from '@/services/api';

const { Title } = Typography;

export default function AutomacoesPage() {
  const [loading, setLoading] = useState(true);
  const [itens, setItens] = useState([]);

  const carregar = async () => {
    setLoading(true);
    try {
      const res = await api.post('/api/prumo', { acao: 'verificar_saude' });
      setItens(res.data);
    } catch (e) {
      message.error('Erro ao carregar status');
    } finally {
      setLoading(false);
    }
  };

  const rodarAgora = async (id) => {
    try {
      message.info('Executando...');
      await api.post('/api/prumo', { acao: 'rodar_agora', id });
      message.success('Solicitado');
      carregar();
    } catch (e) {
      message.error('Erro ao rodar');
    }
  };

  useEffect(() => { carregar(); }, []);

  const getCor = (status) => status === 'verde' ? 'success' : status === 'amarelo' ? 'warning' : 'error';
  const getTexto = (h) => h === null ? 'Nunca rodou' : `rodou há ${Math.round(h)} h`;

  return (
    <Layout style={{ padding: 24 }}>
      <Title level={2}>Automático</Title>
      <Card loading={loading}>
        <List
          dataSource={itens}
          renderItem={(i) => (
            <List.Item
              actions={[<Button size="small" onClick={() => rodarAgora(i.id)}>Rodar agora</Button>]}
            >
              <List.Item.Meta
                title={i.nome}
                description={
                  <>
                    <Tag color={getCor(i.status)}>{i.status.toUpperCase()}</Tag>
                    {getTexto(i.diffHoras)}
                  </>
                }
              />
            </List.Item>
          )}
        />
      </Card>
    </Layout>
  );
}
