import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { temRecebido } from '@/lib/recebido';

const DESTINOS = [
  { to: '/nutrition?aba=cardapio&recebido=1', nome: 'É a minha dieta', desc: 'O app monta as refeições e as trocas', icone: 'ri-restaurant-line' },
  { to: '/evolution?aba=avaliacoes&recebido=1', nome: 'É a minha avaliação', desc: 'Balança, dobras ou medidas', icone: 'ri-body-scan-line' },
];

// Chegou um arquivo de outro app: a pessoa só diz o que é.
export default function Receber() {
  const [nomes, setNomes] = useState<string[] | null>(null);
  useEffect(() => { temRecebido().then(setNomes).catch(() => setNomes([])); }, []);
  if (!nomes) return null;
  return (
    <div className="mx-auto max-w-md space-y-3" data-testid="receber">
      <h1 className="font-heading text-xl font-bold text-foreground-950">{nomes.length ? 'O que é este arquivo?' : 'Nenhum arquivo chegou'}</h1>
      <p className="break-words text-sm text-foreground-600">{nomes.length ? nomes.join(', ') : 'Compartilhe o PDF ou a foto de novo, ou importe pela tela de Nutrição.'}</p>
      {(nomes.length ? DESTINOS : [{ to: '/nutrition?aba=cardapio', nome: 'Importar minha dieta', desc: 'PDF, foto ou texto', icone: 'ri-restaurant-line' }]).map((d) => (
        <Link key={d.to} to={d.to} className="flex items-center gap-3 rounded-2xl border border-background-200 bg-background-50 p-4">
          <i className={`${d.icone} text-2xl text-primary-600`}></i>
          <span><span className="block text-base font-semibold text-foreground-950">{d.nome}</span><span className="text-sm text-foreground-600">{d.desc}</span></span>
        </Link>
      ))}
    </div>
  );
}
