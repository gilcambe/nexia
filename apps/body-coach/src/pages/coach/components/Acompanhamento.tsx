import { useEffect, useState } from 'react';
import Card from '@/components/base/Card';
import EstadoVazio from '@/components/base/EstadoVazio';
import Confete from '@/components/feature/Confete';
import { dataCurta, linhaDoTempo, listarMetas, nomeMeta, valorMeta, type ItemLinha, type Meta } from '@/lib/coach/acompanha';

// Partes usadas pelo coach (ficha do aluno) e pelo aluno (Meu acompanhamento): metas e linha do tempo.

export function BarraMeta({ m, onApagar, onEditar }: { m: Meta; onApagar?: () => void; onEditar?: () => void }) {
  const batida = m.pct >= 100;
  return (
    <li className="rounded-xl border border-background-200 bg-background-50 p-3" data-testid="meta">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-foreground-950">{batida && <i className="ri-trophy-fill mr-1 text-primary-500"></i>}{nomeMeta(m)}</p>
          <p className="text-xs text-foreground-500">{valorMeta(m)}{m.prazo ? ` · até ${m.prazo.split('-').reverse().join('/')}` : ''}</p>
        </div>
        <span className={`shrink-0 text-sm font-bold ${batida ? 'text-primary-600' : 'text-foreground-800'}`}>{m.pct}%</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-background-200">
        <div className={`h-full rounded-full transition-all duration-700 ${batida ? 'bg-primary-600' : 'bg-primary-400'}`} style={{ width: `${Math.max(4, m.pct)}%` }} />
      </div>
      {(onEditar || onApagar) && (
        <div className="mt-2 flex justify-end gap-3 text-xs font-semibold">
          {onEditar && <button type="button" onClick={onEditar} className="text-primary-600"><i className="ri-edit-line mr-0.5"></i>Editar</button>}
          {onApagar && <button type="button" onClick={onApagar} className="text-rose-600"><i className="ri-delete-bin-line mr-0.5"></i>Apagar</button>}
        </div>
      )}
    </li>
  );
}

/** Metas do aluno (só leitura). Comemora uma vez cada meta batida nos últimos 3 dias. */
const CHAVE_FESTA = 'bc_metas_comemoradas';
function comemorarNovas(metas: Meta[]): boolean {
  try {
    const vistas: string[] = JSON.parse(localStorage.getItem(CHAVE_FESTA) || '[]');
    const novas = metas.filter((m) => m.batidaEm && Date.now() - m.batidaEm < 3 * 86400000 && !vistas.includes(m.id)).map((m) => m.id);
    if (novas.length) localStorage.setItem(CHAVE_FESTA, JSON.stringify([...vistas, ...novas].slice(-50)));
    return novas.length > 0;
  } catch { return false; }
}
export function MetasDoAluno({ com }: { com: string }) {
  const [metas, setMetas] = useState<Meta[] | null>(null);
  const [erro, setErro] = useState('');
  const [festa, setFesta] = useState(false);
  useEffect(() => { listarMetas(com).then((r) => { setMetas(r.metas); setFesta(comemorarNovas(r.metas)); }).catch((e) => setErro(e instanceof Error ? e.message : 'Não deu para carregar.')); }, [com]);
  return (
    <Card padding="p-4">
      {festa && <Confete />}
      <h2 className="mb-2 font-heading text-base font-semibold text-foreground-950"><i className="ri-focus-3-line mr-1 text-primary-500"></i>Metas com o seu coach</h2>
      {erro ? <p className="text-sm text-rose-600">{erro}</p> : !metas ? <p className="text-sm text-foreground-500">Carregando...</p> : metas.length === 0 ? (
        <EstadoVazio icone="ri-focus-3-line" texto="Seu coach ainda não combinou metas com você." />
      ) : <ul className="space-y-2">{metas.map((m) => <BarraMeta key={m.id} m={m} />)}</ul>}
    </Card>
  );
}

const ICONE: Record<ItemLinha['tipo'], string> = { comentario: 'ri-chat-quote-line', plano: 'ri-file-list-3-line', meta: 'ri-focus-3-line', troca: 'ri-refresh-line', mensagem: 'ri-message-3-line', conquista: 'ri-trophy-line', treino: 'ri-run-line' };
const NOME: Record<ItemLinha['tipo'], string> = { comentario: 'Comentários', plano: 'Plano', meta: 'Metas', troca: 'Trocas', mensagem: 'Mensagens', conquista: 'Conquistas', treino: 'Treinos' };

export function LinhaDoTempo({ com, titulo = 'Linha do tempo' }: { com: string; titulo?: string }) {
  const [linha, setLinha] = useState<ItemLinha[] | null>(null);
  const [filtro, setFiltro] = useState<ItemLinha['tipo'] | 'tudo'>('tudo');
  const [erro, setErro] = useState('');
  useEffect(() => { linhaDoTempo(com).then((r) => setLinha(r.linha)).catch((e) => setErro(e instanceof Error ? e.message : 'Não deu para carregar.')); }, [com]);
  const tipos = [...new Set((linha ?? []).map((x) => x.tipo))];
  const vis = (linha ?? []).filter((x) => filtro === 'tudo' || x.tipo === filtro);
  return (
    <Card padding="p-4">
      <h2 className="mb-2 font-heading text-base font-semibold text-foreground-950"><i className="ri-route-line mr-1 text-primary-500"></i>{titulo}</h2>
      {tipos.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar">
          {(['tudo', ...tipos] as const).map((t) => (
            <button key={t} type="button" onClick={() => setFiltro(t)} aria-pressed={filtro === t}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${filtro === t ? 'bg-primary-500 text-background-50' : 'border border-background-200 text-foreground-700'}`}>{t === 'tudo' ? 'Tudo' : NOME[t]}</button>
          ))}
        </div>
      )}
      {erro ? <p className="text-sm text-rose-600">{erro}</p> : !linha ? <p className="text-sm text-foreground-500">Carregando...</p> : vis.length === 0 ? (
        <EstadoVazio icone="ri-route-line" texto="Ainda não há nada no acompanhamento." />
      ) : (
        <ol className="relative ml-2 border-l-2 border-background-200" data-testid="linha-do-tempo">
          {vis.map((x, i) => (
            <li key={`${x.em}-${i}`} className="mb-3 ml-4">
              <span className="absolute -left-[11px] flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-background-50"><i className={`${ICONE[x.tipo]} text-xs`}></i></span>
              <p className="text-xs text-foreground-500">{dataCurta(x.em)}</p>
              <p className="whitespace-pre-line text-sm text-foreground-900">{x.texto}</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
