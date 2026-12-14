import { useRef, useState } from 'react';
import { useAuth } from '@/components/feature/AuthContext';
import { compartilharCanvas, desenharCartao, linkIndicacao } from '@/lib/ferramentas/cartao';
import { hojeISO } from '@/lib/ferramentas/desafio30';
import { DESAFIOS_7, dia7, lerProgresso7, marcarHoje7, salvarProgresso7, terminou7, type Progresso7 } from '@/lib/ferramentas/desafio7';
import { confirmar } from '@/lib/dialogo';

// Desafio de 7 dias (grátis): uma tarefa por dia e um cartão para os Stories a cada dia feito.
export default function Desafio7() {
  const { user, profile } = useAuth();
  const uid = user?.id ?? 'anon';
  const [p, setP] = useState<Progresso7 | null>(() => lerProgresso7(uid));
  const [msg, setMsg] = useState('');
  const tela = useRef<HTMLCanvasElement>(null);
  const mudar = (n: Progresso7 | null) => { setP(n); salvarProgresso7(uid, n); };
  const d = p ? DESAFIOS_7.find((x) => x.id === p.id) : null;

  if (!p || !d) {
    return (
      <div className="space-y-2" data-testid="desafio7">
        <p className="text-sm text-foreground-600">7 dias, uma tarefa curta por dia. A cada dia feito, um cartão pronto para os Stories.</p>
        {DESAFIOS_7.map((x) => (
          <button key={x.id} type="button" onClick={() => mudar({ id: x.id, inicio: hojeISO(), feitos: [] })} data-testid="desafio7-escolher"
            className="flex w-full items-center gap-3 rounded-2xl border border-background-200 bg-background-50 p-3 text-left">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-xl text-primary-700"><i className={x.icone}></i></span>
            <span className="min-w-0 flex-1"><b className="block text-sm text-foreground-950">{x.nome}</b><span className="text-xs text-foreground-500">{x.desc}</span></span>
          </button>
        ))}
      </div>
    );
  }
  const dia = Math.min(7, Math.max(1, dia7(p)));
  const acabou = terminou7(p);
  const feitoHoje = p.feitos.includes(dia7(p));
  const postar = async () => {
    if (!tela.current) return;
    const nome = profile?.full_name || '';
    desenharCartao(tela.current, {
      titulo: acabou ? `${d.nome}: concluído!` : `${d.nome} · dia ${dia} de 7`, data: new Date(), nome,
      itens: [{ rotulo: 'dias feitos', valor: `${p.feitos.length}/7` }, { rotulo: 'tarefa de hoje', valor: '✓' }],
      destaque: d.tarefas[dia - 1], link: user ? linkIndicacao(user.id) : undefined,
    });
    const r = await compartilharCanvas(tela.current, `Desafio ${d.nome} no Body Coach. Vem comigo!`, user ? linkIndicacao(user.id) : undefined);
    setMsg(r === 'baixado' ? 'Imagem salva. Poste nos seus Stories!' : '');
  };
  return (
    <div className="space-y-3" data-testid="desafio7">
      <div className="grid grid-cols-7 gap-1">
        {d.tarefas.map((_, i) => {
          const n = i + 1;
          const cor = p.feitos.includes(n) ? 'bg-primary-500 text-white' : n === dia7(p) ? 'border-2 border-primary-500 text-primary-800' : n < dia7(p) ? 'bg-background-200 text-foreground-400 line-through' : 'border border-background-200 text-foreground-400';
          return <span key={n} className={`flex h-9 items-center justify-center rounded-lg text-sm font-semibold ${cor}`}>{n}</span>;
        })}
      </div>
      {acabou ? (
        <p className="rounded-xl bg-primary-50 p-3 text-sm font-semibold text-primary-800">Desafio terminado: {p.feitos.length} de 7 dias. Poste o resultado!</p>
      ) : (
        <div className="rounded-xl border border-background-200 bg-background-50 p-3">
          <p className="text-xs font-semibold uppercase text-foreground-500">Dia {dia} · tarefa de hoje</p>
          <p className="mt-1 text-base font-semibold text-foreground-950" data-testid="desafio7-tarefa">{d.tarefas[dia - 1]}</p>
          <button type="button" disabled={feitoHoje} onClick={() => mudar(marcarHoje7(p))} className="mt-3 w-full rounded-xl bg-primary-500 py-2.5 text-sm font-semibold text-white disabled:opacity-60" data-testid="desafio7-feito">
            {feitoHoje ? 'Feito hoje ✓' : 'Fiz a tarefa de hoje'}
          </button>
        </div>
      )}
      {(feitoHoje || acabou) && (
        <button type="button" onClick={() => void postar()} className="w-full rounded-xl bg-gradient-to-r from-[#feda75] via-[#d62976] to-[#4f5bd5] py-2.5 text-sm font-bold text-white" data-testid="desafio7-postar">
          <i className="ri-instagram-line mr-1"></i>Postar nos Stories
        </button>
      )}
      {msg && <p className="text-xs text-foreground-600">{msg}</p>}
      <button type="button" onClick={async () => { if (await confirmar('Sair deste desafio e escolher outro?')) mudar(null); }} className="text-xs font-semibold text-foreground-500 underline">Trocar de desafio</button>
      <canvas ref={tela} className="hidden" />
    </div>
  );
}
