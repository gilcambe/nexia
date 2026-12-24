import { useEffect, useRef, useState } from 'react';
import Card from '@/components/base/Card';
import FichaEditor from './FichaEditor';
import type { FichaCoach } from '@/lib/coach/fichaCoach';
import { painelAlunos, salvarFicha } from '@/lib/coach/alunos';
import { salvarModelo } from '@/lib/coach/equipe';
import { fichaNoConvite, type Convite } from '@/lib/coach/profissionais';
import { alunoDoArquivo, juntarFichas } from '@/lib/migrar/fichas';
import { comIds, fichaDosTextos, temTexto, textosDe } from '@/lib/migrar/lerFicha';

// Fichas de outro app (24/12/2026): o coach escolhe todos os arquivos de uma vez; o app lê, descobre de quem é cada um
// e o coach confere. Quem já está na equipe recebe na hora; quem ainda não entrou recebe quando aceitar o convite.
interface Lida { id: number; arquivos: string[]; ficha: FichaCoach | null; para: string; estado: 'lendo' | 'pronta' | 'enviada' | 'erro'; recado: string }
const MAX = 20;

export default function FichasDeOutroApp({ convites, aoMudar }: { convites: Convite[]; aoMudar: () => void }) {
  const [alunos, setAlunos] = useState<{ id: string; nome: string; temFicha: boolean }[]>([]);
  const [lidas, setLidas] = useState<Lida[]>([]);
  const [abrindo, setAbrindo] = useState<number | null>(null);
  const [passo, setPasso] = useState('');
  const [erro, setErro] = useState('');
  const entrada = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  useEffect(() => { painelAlunos().then((p) => setAlunos(p.alunos.map((a) => ({ id: `a:${a.uid}`, nome: a.nome, temFicha: a.temFicha })))).catch(() => undefined); }, []);
  const esperando = convites.filter((c) => !c.entrou);
  const pessoas = [...alunos, ...esperando.map((c) => ({ id: `c:${c.id}`, nome: c.nome, temFicha: !!c.ficha }))];
  const mudar = (id: number, m: Partial<Lida>) => setLidas((l) => l.map((x) => (x.id === id ? { ...x, ...m } : x)));

  const ler = async (arquivos: File[]) => {
    if (entrada.current) entrada.current.value = '';
    if (!arquivos.length) return;
    setErro(arquivos.length > MAX ? `Leio ${MAX} arquivos por vez. Depois mande o resto.` : '');
    for (const f of arquivos.slice(0, MAX)) {
      const id = (seq.current += 1);
      setLidas((l) => [...l, { id, arquivos: [f.name], ficha: null, para: '', estado: 'lendo', recado: 'Lendo…' }]);
      try {
        const [t] = await textosDe([f], (r) => mudar(id, { recado: r }));
        if (!temTexto(t)) { mudar(id, { estado: 'erro', recado: 'Não consegui ler. Tente um print mais nítido ou o PDF.' }); continue; }
        const lida = await fichaDosTextos([t], (r) => mudar(id, { recado: r }));
        if (!lida) { mudar(id, { estado: 'erro', recado: 'Não achei exercícios neste arquivo.' }); continue; }
        const ficha = comIds(lida);
        const dono = alunoDoArquivo(f.name, t, pessoas);
        // Outro print do mesmo aluno: junta na mesma ficha.
        setLidas((l) => {
          const mesma = dono && l.find((x) => x.id !== id && x.para === dono.id && x.estado === 'pronta' && x.ficha);
          if (!mesma) return l.map((x) => (x.id === id ? { ...x, ficha, para: dono?.id ?? '', estado: 'pronta', recado: '' } : x));
          return l.filter((x) => x.id !== id).map((x) => (x.id === mesma.id ? { ...x, arquivos: [...x.arquivos, f.name], ficha: juntarFichas([mesma.ficha!, ficha]) } : x));
        });
      } catch (e) { mudar(id, { estado: 'erro', recado: e instanceof Error ? e.message : 'Não consegui ler agora.' }); }
    }
  };

  const mandar = async (x: Lida) => {
    if (!x.ficha || !x.para) return;
    const quem = pessoas.find((p) => p.id === x.para)?.nome ?? '';
    if (x.para === 'modelo') await salvarModelo('ficha', x.ficha.nome || 'Ficha importada', x.ficha);
    else if (x.para.startsWith('a:')) await salvarFicha(x.para.slice(2), x.ficha);
    else await fichaNoConvite(x.para.slice(2), x.ficha);
    mudar(x.id, { estado: 'enviada', recado: x.para === 'modelo' ? 'Guardada em Modelos.' : x.para.startsWith('a:') ? `${quem} já recebeu no app.` : `Esperando ${quem} aceitar o convite.` });
  };
  const prontas = lidas.filter((x) => x.estado === 'pronta' && x.para);
  // Dois arquivos separados para a mesma pessoa: um apagaria o outro.
  const repetida = prontas.find((x) => x.para !== 'modelo' && prontas.some((y) => y !== x && y.para === x.para));
  const mandarTodas = async () => {
    setErro('');
    if (repetida) { setErro(`Há duas fichas para ${pessoas.find((p) => p.id === repetida.para)?.nome}. Toque em "Juntar" ou escolha outra pessoa.`); return; }
    let feitas = 0;
    for (const x of prontas) { setPasso(`Enviando ${feitas + 1} de ${prontas.length}…`); try { await mandar(x); feitas += 1; } catch (e) { mudar(x.id, { recado: (e as Error).message }); setErro(`Uma ficha não foi: ${(e as Error).message}`); } }
    setPasso(''); aoMudar();
  };
  const juntar = (para: string) => setLidas((l) => {
    const m = l.filter((x) => x.para === para && x.estado === 'pronta' && x.ficha);
    const f = juntarFichas(m.map((x) => x.ficha!));
    return l.filter((x) => !m.includes(x) || x === m[0]).map((x) => (x === m[0] ? { ...x, ficha: f, arquivos: m.flatMap((y) => y.arquivos) } : x));
  });

  const aberta = lidas.find((x) => x.id === abrindo);
  if (aberta?.ficha) return (
    <Card padding="p-4">
      <p className="mb-2 text-sm text-foreground-700">Confira a ficha e corrija o que precisar.</p>
      <FichaEditor nomeAluno={pessoas.find((p) => p.id === aberta.para)?.nome ?? 'o aluno'} respostas={{}} inicial={aberta.ficha} salvando={false} rotuloEnviar="Está certo" podeRemover={false} onSalvar={(f) => { mudar(aberta.id, { ficha: f }); setAbrindo(null); }} onRemover={() => setAbrindo(null)} />
      <button type="button" onClick={() => setAbrindo(null)} className="mt-2 w-full rounded-xl border border-background-200 py-2 text-sm font-semibold text-foreground-600">Voltar sem mudar</button>
    </Card>
  );

  return (
    <Card padding="p-5">
      <div data-testid="fichas-outro-app">
        <h2 className="font-heading text-base font-semibold text-foreground-950">2. Trazer as fichas</h2>
        <p className="mt-1 text-sm text-foreground-600">Mande os prints ou PDFs de todos de uma vez. O app lê e acha o dono pelo nome do arquivo ou pelo nome escrito na ficha. Quem ainda não entrou recebe a ficha ao aceitar o convite.</p>
        <input ref={entrada} type="file" multiple className="hidden" data-testid="fichas-arquivos" onChange={(e) => void ler(Array.from(e.target.files ?? []))} />
        <button type="button" disabled={lidas.some((x) => x.estado === 'lendo') || !!passo} onClick={() => entrada.current?.click()} className="mt-3 w-full rounded-xl border border-dashed border-primary-300 px-4 py-3 text-sm font-semibold text-primary-600 disabled:opacity-60"><i className="ri-file-upload-line mr-1"></i>Escolher prints ou PDFs</button>
        {erro && <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
        <ul className="mt-3 space-y-2">
          {lidas.map((x) => (
            <li key={x.id} className="rounded-xl border border-background-200 p-3" data-testid="ficha-lida">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-foreground-500">{x.arquivos.join(', ')}</p>
                  {x.ficha && <p className="text-sm font-semibold text-foreground-950">{x.ficha.dias.length} {x.ficha.dias.length === 1 ? 'treino' : 'treinos'} · {x.ficha.dias.reduce((t, d) => t + d.exercicios.length, 0)} exercícios</p>}
                  {x.recado && <p className={`text-xs ${x.estado === 'erro' ? 'text-red-600' : 'text-foreground-600'}`}>{x.estado === 'lendo' && <i className="ri-loader-4-line mr-1 inline-block animate-spin"></i>}{x.estado === 'enviada' && '✅ '}{x.recado}</p>}
                </div>
                {x.estado !== 'lendo' && <button type="button" onClick={() => setLidas((l) => l.filter((y) => y.id !== x.id))} aria-label="Tirar da lista" className="flex h-9 w-9 items-center justify-center text-foreground-500"><i className="ri-close-line text-lg"></i></button>}
              </div>
              {x.estado === 'pronta' && (
                <div className="mt-2 flex gap-2">
                  <select value={x.para} onChange={(e) => mudar(x.id, { para: e.target.value })} aria-label="De quem é esta ficha" className={`min-w-0 flex-1 rounded-lg border bg-background-50 px-2 py-2 text-sm ${x.para ? 'border-background-200' : 'border-primary-400'}`}>
                    <option value="">De quem é?</option>
                    {alunos.length > 0 && <optgroup label="Já na equipe">{alunos.map((p) => <option key={p.id} value={p.id}>{p.nome}{p.temFicha ? ' (troca a ficha atual)' : ''}</option>)}</optgroup>}
                    {esperando.length > 0 && <optgroup label="Convidados">{esperando.map((p) => <option key={p.id} value={`c:${p.id}`}>{p.nome}{p.ficha ? ' (troca a que espera)' : ''}</option>)}</optgroup>}
                    <option value="modelo">Guardar como modelo</option>
                  </select>
                  <button type="button" onClick={() => setAbrindo(x.id)} className="rounded-lg border border-background-200 px-3 text-sm font-semibold text-foreground-700">Conferir</button>
                </div>
              )}
              {repetida?.para === x.para && x.estado === 'pronta' && <button type="button" onClick={() => juntar(x.para)} className="mt-2 text-xs font-bold text-primary-700 underline">Juntar as fichas desta pessoa numa só</button>}
            </li>
          ))}
        </ul>
        {prontas.length > 0 && <button type="button" disabled={!!passo} onClick={() => void mandarTodas()} data-testid="mandar-fichas" className="mt-3 w-full rounded-xl bg-primary-500 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{passo || `Enviar ${prontas.length} ${prontas.length === 1 ? 'ficha' : 'fichas'}`}</button>}
      </div>
    </Card>
  );
}
