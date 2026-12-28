import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { chatApi } from '@/lib/chat';

interface Interessado { uid: string; nome: string; situacao: string; livre: boolean }
interface Nota { aluno: string; nome: string; nota: number; texto: string; mes: string }
const resumo = 'flex cursor-pointer items-center justify-between py-2 text-sm font-semibold text-foreground-950';

// Quem quase virou aluno e o que os alunos acham do acompanhamento (24/12/2026).
export default function Cuidar() {
  const [inter, setInter] = useState<Interessado[]>([]);
  const [sat, setSat] = useState<{ media: number | null; respostas: Nota[] } | null>(null);
  useEffect(() => {
    chatApi<{ interessados: Interessado[] }>({ acao: 'interessados_listar' }).then((r) => setInter(r.interessados)).catch(() => undefined);
    chatApi<{ media: number | null; respostas: Nota[] }>({ acao: 'satisfacao_painel' }).then(setSat).catch(() => undefined);
  }, []);
  if (!inter.length && !sat?.respostas.length) return null;
  return (
    <div className="rounded-2xl border border-background-200 bg-background-50 px-3 py-1" data-testid="cuidar">
      {inter.length > 0 && (
        <details><summary className={resumo}>Interessados<span className="rounded-full bg-primary-100 px-2 text-primary-700">{inter.length}</span></summary>
          <ul className="pb-2">{inter.map((i) => <li key={i.uid} className="py-1.5 text-sm text-foreground-900"><b>{i.nome}</b><span className="block text-xs text-foreground-600">{i.situacao}{i.livre ? '' : ' · já tem outro personal'}</span></li>)}</ul>
        </details>
      )}
      {!!sat?.respostas.length && (
        <details className={inter.length ? 'border-t border-background-200' : ''}><summary className={resumo}>Nota dos alunos<span>{sat.media != null ? `${sat.media.toLocaleString('pt-BR')} neste mês` : 'sem nota neste mês'}</span></summary>
          <ul className="pb-2">{sat.respostas.map((r) => <li key={r.aluno + r.mes} className="flex items-start gap-2 py-1.5 text-sm text-foreground-900"><b className={r.nota <= 6 ? 'text-red-600' : 'text-emerald-600'}>{r.nota}</b><span className="min-w-0 flex-1">{r.nome} <span className="text-xs text-foreground-500">{r.mes.split('-').reverse().join('/')}</span>{r.texto && <span className="block text-xs text-foreground-700">{r.texto}</span>}</span><Link to={`/chat?com=${r.aluno}`} className="text-xs font-semibold text-primary-700">Conversar</Link></li>)}</ul>
        </details>
      )}
    </div>
  );
}
