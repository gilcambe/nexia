import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { Link } from 'react-router-dom';
import { chatApi } from '@/lib/chat';

// Constância da carteira (15/12/2026): cada aluno numa linha, os últimos 28 dias em quadradinhos
// (cheio = treinou). Menos constante primeiro. Abre fechado e só busca quando o coach toca.
interface Grade { datas: string[]; linhas: { uid: string; nome: string; marcas: boolean[]; total: number }[] }

export default function GradeConstancia() {
  const [g, setG] = useState<Grade | null>(null);
  const [erro, setErro] = useState('');
  // Abre mostrando os dias mais recentes (fim da grade).
  const rolagem = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = rolagem.current; if (el) el.scrollLeft = el.scrollWidth; }, [g]);
  const abrir = (e: SyntheticEvent<HTMLDetailsElement>) => {
    if (!(e.currentTarget as HTMLDetailsElement).open || g) return;
    chatApi<Grade>({ acao: 'alunos_constancia' }).then(setG).catch((x) => setErro(x instanceof Error ? x.message : 'Não deu para carregar.'));
  };
  return (
    <details onToggle={abrir} className="rounded-2xl border border-background-200 bg-background-50 p-3" data-testid="grade-constancia">
      <summary className="cursor-pointer text-sm font-bold text-foreground-950"><i className="ri-grid-line mr-1 text-primary-500"></i>Constância dos alunos (28 dias)</summary>
      {erro && <p className="mt-2 text-sm text-rose-600">{erro}</p>}
      {!g && !erro && <p className="mt-2 text-sm text-foreground-500">Carregando...</p>}
      {g && (
        <div ref={rolagem} className="mt-2 overflow-x-auto">
          <table className="border-separate border-spacing-[2px] text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-background-50 pr-2 text-left font-semibold text-foreground-500">Aluno</th>
                {g.datas.map((d, i) => <th key={d} className="w-[11px] font-normal text-foreground-400">{i % 7 === 0 ? d.slice(8, 10) : ''}</th>)}
                <th className="pl-1 text-right font-semibold text-foreground-500">Dias</th>
              </tr>
            </thead>
            <tbody>
              {g.linhas.map((l) => (
                <tr key={l.uid}>
                  <td className="sticky left-0 max-w-[110px] truncate bg-background-50 pr-2"><Link to={`/coach/alunos/${l.uid}`} className="font-medium text-foreground-900">{l.nome}</Link></td>
                  {l.marcas.map((m, i) => <td key={i} title={`${g.datas[i].split('-').reverse().join('/')}: ${m ? 'treinou' : 'não treinou'}`}><span className={`block h-[11px] w-[11px] rounded-[3px] ${m ? 'bg-primary-500' : 'bg-background-200'}`} /></td>)}
                  <td className={`pl-1 text-right font-bold ${l.total === 0 ? 'text-rose-600' : 'text-foreground-900'}`}>{l.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-[11px] text-foreground-500">Quadrado cheio = treinou no dia. Toque no nome para abrir a ficha.</p>
        </div>
      )}
    </details>
  );
}
