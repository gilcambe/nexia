import { useNavigate } from 'react-router-dom';
import ConvidarAmigo from '@/pages/home/components/ConvidarAmigo';

// Tela do convite: um toque no "Convidar" da Hoje cai direto aqui (antes caía na lista de ferramentas).
export default function Convidar() {
  const navigate = useNavigate();
  return <div data-testid="tela-convidar"><ConvidarAmigo onFechar={() => navigate('/', { replace: true })} /></div>;
}
