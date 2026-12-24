import Card from '@/components/base/Card';
import { nomeDaFerramenta } from '@/lib/ferramentas/nomes';
import type { Resumo } from './painelTipos';

// O que as pessoas usam e onde desistem (24/12/2026). Só contagem; começa a contar no dia em que a versão entrou no ar.
export default function Uso({ uso }: { uso: Resumo['uso'] }) {
  const f = uso.funil;
  const passos: [string, number, string][] = [
    ['Viram a página do app', f.visitas, 'aparelhos'], ['Testaram sem cadastro', f.experimentou, 'aparelhos'], ['Tocaram em salvar', f.quisSalvar, 'aparelhos'],
    ['Criaram conta', f.contas, 'contas'], ['Responderam o questionário', f.questionario, 'contas'], ['Fizeram o 1º treino', f.treino, 'contas'], ['Pagaram', f.pagou, 'contas'],
  ];
  const max = Math.max(1, ...passos.map((p) => p[1]));
  const conta = [['questionário', f.contas - f.questionario], ['1º treino', f.questionario - f.treino], ['pagamento', f.treino - f.pagou]] as [string, number][];
  const pior = conta.filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0];
  const maxT = Math.max(1, ...uso.telas.map((t) => t.pessoas));
  return (
    <div className="space-y-4" data-testid="uso-app">
      <Card>
        <p className="text-sm font-semibold text-foreground-900">Onde as pessoas desistem (30 dias)</p>
        <ul className="mt-2 space-y-2">{passos.map(([nome, n, un]) => <li key={nome}><div className="flex justify-between text-sm text-foreground-800"><span>{nome}</span><strong>{n} <span className="text-xs font-normal text-foreground-500">{un}</span></strong></div><div className="mt-1 h-2 rounded-full bg-background-200"><div className="h-full rounded-full bg-primary-500" style={{ width: `${(n / max) * 100}%` }}></div></div></li>)}</ul>
        {pior && <p className="mt-3 text-sm text-foreground-800">A maior perda é antes do <strong>{pior[0]}</strong>: {pior[1]} {pior[1] === 1 ? 'pessoa parou' : 'pessoas pararam'} aí.</p>}
        <p className="mt-2 text-xs text-foreground-500">Alunos e quem treina sozinho. Questionário e treino de contas antigas entram quando a pessoa abre o app de novo.</p>
      </Card>
      <Card>
        <p className="text-sm font-semibold text-foreground-900">Telas mais usadas (30 dias)</p>
        {!uso.telas.length ? <p className="mt-1 text-sm text-foreground-600">Ainda sem números. Cada celular manda a contagem no dia seguinte.</p> : (
          <ul className="mt-2 space-y-1.5">{uso.telas.slice(0, 20).map((t) => <li key={t.tela} className="flex items-center gap-2 text-sm"><span className="w-40 shrink-0 truncate text-foreground-800">{nomeDaFerramenta(t.tela)}</span><span className="h-2 flex-1 rounded-full bg-background-200"><span className="block h-full rounded-full bg-primary-500" style={{ width: `${(t.pessoas / maxT) * 100}%` }}></span></span><span className="w-20 shrink-0 text-right text-xs text-foreground-600">{t.n} aberturas</span></li>)}</ul>
        )}
      </Card>
    </div>
  );
}
