import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import Duvidas from '@/components/feature/Duvidas';
import EstadoVazio from '@/components/base/EstadoVazio';
import { dataCurta, listarVersoes, meuCoach, MOTIVOS, pedidosTroca, type PedidoTroca, type Versao } from '@/lib/coach/acompanha';
import { LinhaDoTempo, MetasDoAluno } from '../coach/components/Acompanhamento';

// "Meu acompanhamento" (aluno com coach, 15/12/2026): metas combinadas, pedidos de troca e a linha do
// tempo com tudo que o coach comentou, ajustou e o que o aluno conquistou.
export default function MeuAcompanhamento() {
  const [coach, setCoach] = useState<{ uid: string; nome: string } | null | undefined>(undefined);
  const [pedidos, setPedidos] = useState<PedidoTroca[] | null>(null);
  useEffect(() => { meuCoach().then(setCoach).catch(() => setCoach(null)); }, []);
  const [versoes, setVersoes] = useState<Versao[]>([]);
  useEffect(() => { if (coach) listarVersoes(coach.uid).then((r) => setVersoes(r.versoes.filter((v) => v.mudou.length).slice(0, 3))).catch(() => undefined); }, [coach]);
  useEffect(() => { if (coach) pedidosTroca(coach.uid).then((r) => setPedidos(r.pedidos)).catch(() => setPedidos([])); }, [coach]);
  if (coach === undefined) return <div className="tela"><p className="text-sm text-foreground-500">Carregando...</p></div>;
  if (!coach) {
    return (
      <div className="tela">
        <h1 className="font-heading text-xl font-bold text-foreground-950">Meu acompanhamento</h1>
        <EstadoVazio icone="ri-user-star-line" texto="Esta tela é para quem treina com um coach. Você treina sozinho: seus marcos estão em Progresso > Gráficos > História." acao={<Link to="/evolution?aba=graficos" className="text-sm font-semibold text-primary-600">Ver minha história</Link>} />
      </div>
    );
  }
  const motivo = (m: string) => MOTIVOS.find((x) => x.id === m)?.nome ?? m;
  return (
    <div className="tela">
      <h1 className="font-heading text-xl font-bold text-foreground-950">Meu acompanhamento</h1>
      <p className="-mt-2 text-sm text-foreground-500">Com {coach.nome}</p>
      <MetasDoAluno com={coach.uid} />
      <Duvidas com={coach.uid} nome={coach.nome.split(' ')[0]} />
      {versoes.length > 0 && (
        <Card padding="p-4">
          <h2 className="mb-2 font-heading text-base font-semibold text-foreground-950"><i className="ri-history-line mr-1 text-primary-500"></i>O que mudou na sua ficha</h2>
          <ul className="space-y-2" data-testid="mudou-na-ficha">
            {versoes.map((v) => (
              <li key={v.id} className="text-sm text-foreground-900"><b className="text-xs text-foreground-600">{dataCurta(v.em)}</b>
                <ul>{v.mudou.slice(0, 8).map((m) => <li key={m}>{m.replace(/^\+ /, 'Entrou: ').replace(/^- /, 'Saiu: ')}</li>)}</ul>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {pedidos && pedidos.length > 0 && (
        <Card padding="p-4">
          <h2 className="mb-2 font-heading text-base font-semibold text-foreground-950"><i className="ri-refresh-line mr-1 text-primary-500"></i>Meus pedidos de troca</h2>
          <ul className="space-y-2" data-testid="meus-pedidos">
            {pedidos.slice(0, 10).map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-2 rounded-xl border border-background-200 bg-background-50 p-3 text-sm">
                <div className="min-w-0"><p className="font-semibold text-foreground-900">{p.exercicio}</p><p className="text-xs text-foreground-500">{dataCurta(p.em)} · {motivo(p.motivo)}</p></div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${p.status === 'aprovado' ? 'bg-primary-50 text-primary-700' : p.status === 'recusado' ? 'bg-background-100 text-foreground-600' : 'bg-amber-50 text-amber-700'}`}>
                  {p.status === 'aprovado' ? `→ ${p.novo?.nome}` : p.status === 'recusado' ? 'Manter' : 'Aguardando'}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <LinhaDoTempo com={coach.uid} titulo="Linha do tempo com o coach" />
    </div>
  );
}
