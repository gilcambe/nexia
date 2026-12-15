import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Abas from '@/components/base/Abas';
import Card from '@/components/base/Card';
import EstadoVazio from '@/components/base/EstadoVazio';
import {
  apagarMeta, apagarNota, dataCurta, listarMetas, listarNotas, listarVersoes, MOTIVOS, pedidosTroca, responderTroca, salvarMeta, salvarNota, voltarVersao,
  type Meta, type Nota, type PedidoTroca, type TipoMeta, type Versao,
} from '@/lib/coach/acompanha';
import { BarraMeta, LinhaDoTempo } from './components/Acompanhamento';

// Acompanhamento do aluno, visto pelo coach (15/12/2026): notas privadas, pedidos de troca,
// versões da ficha, metas combinadas e a linha do tempo.
type Aba = 'notas' | 'trocas' | 'metas' | 'versoes' | 'linha';
const ABAS: { id: Aba; label: string; icone: string }[] = [
  { id: 'notas', label: 'Notas', icone: 'ri-sticky-note-line' },
  { id: 'trocas', label: 'Trocas', icone: 'ri-refresh-line' },
  { id: 'metas', label: 'Metas', icone: 'ri-focus-3-line' },
  { id: 'versoes', label: 'Versões', icone: 'ri-history-line' },
  { id: 'linha', label: 'Linha', icone: 'ri-route-line' },
];
const msgErro = (e: unknown) => (e instanceof Error ? e.message : 'Não deu certo. Tente de novo.');
const campo = 'w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900';
const botao = 'rounded-xl bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 disabled:opacity-60';

function Notas({ aluno }: { aluno: string }) {
  const [notas, setNotas] = useState<Nota[] | null>(null);
  const [texto, setTexto] = useState('');
  const [fixa, setFixa] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState('');
  useEffect(() => { listarNotas(aluno).then((r) => setNotas(r.notas)).catch((e) => setErro(msgErro(e))); }, [aluno]);
  const salvar = async () => {
    if (!texto.trim()) return;
    try { setNotas((await salvarNota(aluno, texto, fixa, editando ?? undefined)).notas); setTexto(''); setFixa(false); setEditando(null); setErro(''); } catch (e) { setErro(msgErro(e)); }
  };
  const lista = (notas ?? []).filter((n) => !busca || n.texto.toLowerCase().includes(busca.toLowerCase())).sort((a, b) => Number(b.fixa) - Number(a.fixa) || b.em - a.em);
  return (
    <Card padding="p-4">
      <p className="mb-2 text-xs text-foreground-500"><i className="ri-lock-line mr-1"></i>Só você vê estas notas. O aluno nunca lê.</p>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={2000} placeholder="Ex.: joelho esquerdo dói no agachamento fundo" className={campo} data-testid="nota-texto" />
      <div className="mt-2 flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-sm text-foreground-700"><input type="checkbox" checked={fixa} onChange={(e) => setFixa(e.target.checked)} />Fixar no topo</label>
        <div className="flex gap-2">
          {editando && <button type="button" onClick={() => { setEditando(null); setTexto(''); setFixa(false); }} className="text-sm text-foreground-600">Cancelar</button>}
          <button type="button" onClick={() => void salvar()} className={botao} data-testid="nota-salvar">{editando ? 'Salvar' : 'Adicionar'}</button>
        </div>
      </div>
      {erro && <p className="mt-2 text-sm text-rose-600">{erro}</p>}
      {(notas?.length ?? 0) > 3 && <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar nas notas" className={`${campo} mt-3`} />}
      {!notas ? <p className="mt-3 text-sm text-foreground-500">Carregando...</p> : lista.length === 0 ? (
        <div className="mt-3"><EstadoVazio icone="ri-sticky-note-line" texto={busca ? 'Nenhuma nota com esse texto.' : 'Nenhuma nota ainda.'} /></div>
      ) : (
        <ul className="mt-3 space-y-2" data-testid="notas">
          {lista.map((n) => (
            <li key={n.id} className={`rounded-xl border p-3 ${n.fixa ? 'border-primary-300 bg-primary-50' : 'border-background-200 bg-background-50'}`}>
              <p className="whitespace-pre-line text-sm text-foreground-900">{n.fixa && <i className="ri-pushpin-fill mr-1 text-primary-500"></i>}{n.texto}</p>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-foreground-500">{dataCurta(n.editada ?? n.em)}{n.editada ? ' (editada)' : ''}</span>
                <span className="flex gap-3 font-semibold">
                  <button type="button" onClick={() => { setEditando(n.id); setTexto(n.texto); setFixa(n.fixa); }} className="text-primary-600">Editar</button>
                  <button type="button" onClick={() => { if (confirm('Apagar esta nota?')) void apagarNota(aluno, n.id).then((r) => setNotas(r.notas)).catch((e) => setErro(msgErro(e))); }} className="text-rose-600">Apagar</button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Trocas({ aluno }: { aluno: string }) {
  const [pedidos, setPedidos] = useState<PedidoTroca[] | null>(null);
  const [escolha, setEscolha] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const carregar = useCallback(() => { pedidosTroca(aluno).then((r) => setPedidos(r.pedidos)).catch((e) => setErro(msgErro(e))); }, [aluno]);
  useEffect(carregar, [carregar]);
  const responder = async (p: PedidoTroca, aprovar: boolean) => {
    const nome = (escolha[p.id] ?? p.sugestoes[0]?.nome ?? '').trim();
    if (aprovar && !nome) { setErro('Escolha ou escreva o exercício novo.'); return; }
    const sug = p.sugestoes.find((s) => s.nome === nome);
    try { await responderTroca(aluno, p.id, aprovar, aprovar ? { id: sug?.id ?? '', nome } : undefined); setErro(''); carregar(); } catch (e) { setErro(msgErro(e)); }
  };
  const motivo = (m: string) => MOTIVOS.find((x) => x.id === m)?.nome ?? m;
  return (
    <Card padding="p-4">
      {erro && <p className="mb-2 text-sm text-rose-600">{erro}</p>}
      {!pedidos ? <p className="text-sm text-foreground-500">Carregando...</p> : pedidos.length === 0 ? (
        <EstadoVazio icone="ri-refresh-line" texto="O aluno ainda não pediu nenhuma troca. Ele pede pela tela de treino, em Trocar exercício." />
      ) : (
        <ul className="space-y-3" data-testid="pedidos-troca">
          {pedidos.map((p) => (
            <li key={p.id} className="rounded-xl border border-background-200 bg-background-50 p-3">
              <p className="font-semibold text-foreground-950">{p.exercicio}</p>
              <p className="text-xs text-foreground-500">{dataCurta(p.em)} · {motivo(p.motivo)}{p.detalhe ? ` · "${p.detalhe}"` : ''}</p>
              {p.status === 'aberto' ? (
                <>
                  <label className="mt-2 block text-xs font-semibold text-foreground-700">Trocar por</label>
                  <input list={`sug-${p.id}`} value={escolha[p.id] ?? p.sugestoes[0]?.nome ?? ''} onChange={(e) => setEscolha({ ...escolha, [p.id]: e.target.value })} className={campo} />
                  <datalist id={`sug-${p.id}`}>{p.sugestoes.map((s) => <option key={s.nome} value={s.nome} />)}</datalist>
                  {p.sugestoes.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{p.sugestoes.map((s) => <button key={s.nome} type="button" onClick={() => setEscolha({ ...escolha, [p.id]: s.nome })} className="rounded-full border border-background-200 px-2.5 py-1 text-xs text-foreground-700">{s.nome}</button>)}</div>}
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={() => void responder(p, true)} className={botao} data-testid="troca-aprovar"><i className="ri-check-line mr-1"></i>Aprovar</button>
                    <button type="button" onClick={() => void responder(p, false)} className="rounded-xl border border-background-200 px-4 py-2 text-sm font-semibold text-foreground-700">Manter o atual</button>
                  </div>
                </>
              ) : (
                <p className={`mt-1 text-sm font-semibold ${p.status === 'aprovado' ? 'text-primary-600' : 'text-foreground-600'}`}>{p.status === 'aprovado' ? `Aprovado: ${p.novo?.nome}` : 'Mantido o atual'}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Metas({ aluno }: { aluno: string }) {
  const [metas, setMetas] = useState<Meta[] | null>(null);
  const [f, setF] = useState<{ id?: string; tipo: TipoMeta; alvo: string; exercicio: string; prazo: string; titulo: string }>({ tipo: 'treinos_semana', alvo: '', exercicio: '', prazo: '', titulo: '' });
  const [erro, setErro] = useState('');
  useEffect(() => { listarMetas(aluno).then((r) => setMetas(r.metas)).catch((e) => setErro(msgErro(e))); }, [aluno]);
  const salvar = async () => {
    try {
      setMetas((await salvarMeta(aluno, { id: f.id, tipo: f.tipo, alvo: Number(f.alvo.replace(',', '.')), exercicio: f.exercicio, prazo: f.prazo || undefined, titulo: f.titulo })).metas);
      setF({ tipo: 'treinos_semana', alvo: '', exercicio: '', prazo: '', titulo: '' }); setErro('');
    } catch (e) { setErro(msgErro(e)); }
  };
  return (
    <Card padding="p-4">
      <h2 className="mb-2 font-heading text-base font-semibold text-foreground-950">{f.id ? 'Editar meta' : 'Nova meta'}</h2>
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Tipo de meta">
        {([['treinos_semana', 'Treinos/semana'], ['peso', 'Peso do corpo'], ['carga', 'Carga']] as const).map(([id, nome]) => (
          <button key={id} type="button" role="radio" aria-checked={f.tipo === id} onClick={() => setF({ ...f, tipo: id })}
            className={`rounded-xl border-2 px-1 py-2 text-xs font-semibold ${f.tipo === id ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-background-200 text-foreground-700'}`}>{nome}</button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input inputMode="decimal" value={f.alvo} onChange={(e) => setF({ ...f, alvo: e.target.value })} placeholder={f.tipo === 'treinos_semana' ? 'Ex.: 4' : 'Ex.: 80 (kg)'} className={campo} data-testid="meta-alvo" />
        <input type="date" value={f.prazo} onChange={(e) => setF({ ...f, prazo: e.target.value })} className={campo} aria-label="Prazo (opcional)" />
      </div>
      {f.tipo === 'carga' && <input value={f.exercicio} onChange={(e) => setF({ ...f, exercicio: e.target.value })} placeholder="Exercício (igual ao da ficha), ex.: Supino reto" className={`${campo} mt-2`} />}
      <input value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} placeholder="Nome da meta (opcional)" className={`${campo} mt-2`} />
      <div className="mt-2 flex justify-end gap-2">
        {f.id && <button type="button" onClick={() => setF({ tipo: 'treinos_semana', alvo: '', exercicio: '', prazo: '', titulo: '' })} className="text-sm text-foreground-600">Cancelar</button>}
        <button type="button" onClick={() => void salvar()} className={botao} data-testid="meta-salvar">{f.id ? 'Salvar' : 'Combinar meta'}</button>
      </div>
      {erro && <p className="mt-2 text-sm text-rose-600">{erro}</p>}
      <div className="my-3 border-t border-background-200" />
      {!metas ? <p className="text-sm text-foreground-500">Carregando...</p> : metas.length === 0 ? <EstadoVazio icone="ri-focus-3-line" texto="Nenhuma meta combinada ainda." /> : (
        <ul className="space-y-2">{metas.map((m) => (
          <BarraMeta key={m.id} m={m}
            onEditar={() => setF({ id: m.id, tipo: m.tipo, alvo: String(m.alvo), exercicio: m.exercicio, prazo: m.prazo ?? '', titulo: m.titulo })}
            onApagar={() => { if (confirm('Apagar esta meta?')) void apagarMeta(aluno, m.id).then((r) => setMetas(r.metas)).catch((e) => setErro(msgErro(e))); }} />
        ))}</ul>
      )}
      <p className="mt-3 text-[11px] text-foreground-500">O progresso vem do que o aluno registra: treinos da semana, peso das avaliações e a melhor carga do exercício.</p>
    </Card>
  );
}

function Versoes({ aluno }: { aluno: string }) {
  const [versoes, setVersoes] = useState<Versao[] | null>(null);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const carregar = useCallback(() => { listarVersoes(aluno).then((r) => setVersoes(r.versoes)).catch((e) => setErro(msgErro(e))); }, [aluno]);
  useEffect(carregar, [carregar]);
  return (
    <Card padding="p-4">
      <p className="mb-2 text-xs text-foreground-500">Cada ficha nova guarda a anterior aqui (até 20). Veja o que mudou e volte se precisar.</p>
      {erro && <p className="mb-2 text-sm text-rose-600">{erro}</p>}
      {ok && <p className="mb-2 text-sm text-primary-700">{ok}</p>}
      {!versoes ? <p className="text-sm text-foreground-500">Carregando...</p> : versoes.length === 0 ? (
        <EstadoVazio icone="ri-history-line" texto="Ainda não há versões antigas. Elas aparecem quando você mudar a ficha deste aluno." />
      ) : (
        <ul className="space-y-2" data-testid="versoes">
          {versoes.map((v) => (
            <li key={v.id} className="rounded-xl border border-background-200 bg-background-50 p-3">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-semibold text-foreground-950">{v.nome || 'Ficha'}</p><p className="text-xs text-foreground-500">Até {dataCurta(v.em)} · {v.por}</p></div>
                <button type="button" onClick={() => { if (confirm('Voltar a ficha do aluno para esta versão? A atual fica guardada.')) void voltarVersao(aluno, v.id).then(() => { setOk('Ficha voltou para essa versão. O aluno foi avisado.'); carregar(); }).catch((e) => setErro(msgErro(e))); }}
                  className="shrink-0 rounded-lg border border-primary-300 px-2.5 py-1 text-xs font-semibold text-primary-700">Voltar para esta</button>
              </div>
              {v.mudou.length > 0 && <details className="mt-1"><summary className="cursor-pointer text-xs font-semibold text-foreground-700">O que mudou depois ({v.mudou.length})</summary>
                <ul className="mt-1 space-y-0.5 text-xs text-foreground-700">{v.mudou.map((t) => <li key={t}>{t}</li>)}</ul></details>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function AlunoAcompanha() {
  const { uid = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const aba = (ABAS.find((a) => a.id === params.get('aba'))?.id ?? 'notas') as Aba;
  const nome = params.get('nome') || 'Aluno';
  return (
    <div className="tela">
      <div className="flex items-center gap-2">
        <Link to={`/coach/alunos/${uid}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-background-200 text-foreground-700" aria-label="Voltar"><i className="ri-arrow-left-line"></i></Link>
        <h1 className="truncate font-heading text-xl font-bold text-foreground-950">Acompanhamento · {nome}</h1>
      </div>
      <Abas abas={ABAS} atual={aba} onMudar={(a) => setParams({ aba: a, nome }, { replace: true })} rotulo="Partes do acompanhamento" />
      {aba === 'notas' && <Notas aluno={uid} />}
      {aba === 'trocas' && <Trocas aluno={uid} />}
      {aba === 'metas' && <Metas aluno={uid} />}
      {aba === 'versoes' && <Versoes aluno={uid} />}
      {aba === 'linha' && <LinhaDoTempo com={uid} />}
    </div>
  );
}
