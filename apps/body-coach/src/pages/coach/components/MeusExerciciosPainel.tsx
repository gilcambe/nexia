import { useEffect, useState } from 'react';
import { chatApi } from '@/lib/chat';
import { confirmar } from '@/lib/dialogo';
import { demosCoach } from '@/lib/demosCoach';
import { apagarMeu, fotoReduzida, listarMeus, salvarMeu, type MeuExercicio } from '@/lib/meusExercicios';

// "Meus exercícios": o coach cria um exercício que não existe no app (ex.: "Supino inclinado pronado"),
// com grupo e dica, e manda vídeo ou foto. Tudo aparece para os alunos dele. Pode editar e apagar.
const GRUPOS: [string, string][] = [
  ['peito', 'Peito'], ['costas', 'Costas'], ['ombros', 'Ombros'], ['biceps', 'Bíceps'], ['triceps', 'Tríceps'],
  ['quadriceps', 'Quadríceps'], ['posterior', 'Posterior'], ['gluteos', 'Glúteos'], ['panturrilha', 'Panturrilha'],
  ['abdomen', 'Abdômen'], ['outro', 'Outro'],
];
const nomeGrupo = (g: string) => GRUPOS.find(([id]) => id === g)?.[1] ?? 'Outro';
const nomeDoLivre = (id: string) => { const t = id.replace(/^livre-/, '').replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
const campo = 'w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2 text-sm';

interface Props {
  feitas: string[];
  sugestao: string;
  onGravar: (x: { id: string; nome: string }) => void;
  onVer: (id: string, nome: string) => void;
  onFeito: (id: string) => void;
  onApagado: (id: string) => void;
}

export default function MeusExerciciosPainel({ feitas, sugestao, onGravar, onVer, onFeito, onApagado }: Props) {
  const [itens, setItens] = useState<MeuExercicio[]>([]);
  const [form, setForm] = useState<{ id?: string; nome: string; grupo: string; dica: string } | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [fotoDe, setFotoDe] = useState('');

  useEffect(() => { void listarMeus(true).then(setItens); }, []);
  // Exercícios próprios antigos (gravados antes desta lista existir) continuam aparecendo.
  const antigos = feitas.filter((f) => f.startsWith('livre-') && !itens.some((e) => e.id === f))
    .map((id): MeuExercicio => ({ id, nome: nomeDoLivre(id), grupo: 'outro', dica: '' }));
  const todos = [...itens, ...antigos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const salvar = async () => {
    if (!form) return;
    setSalvando(true); setErro('');
    try {
      const novo = !form.id;
      const item = await salvarMeu(form);
      setItens((l) => [...l.filter((e) => e.id !== item.id), item]);
      setForm(null);
      if (novo) onGravar({ id: item.id, nome: item.nome }); // já abre para gravar ou mandar da galeria
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não consegui salvar.'); }
    finally { setSalvando(false); }
  };
  const apagar = async (e: MeuExercicio) => {
    if (!(await confirmar(`Apagar o exercício "${e.nome}" e o vídeo/foto dele? Ele some da lista dos seus alunos.`, 'Apagar'))) return;
    setErro('');
    try {
      if (itens.some((x) => x.id === e.id)) await apagarMeu(e.id);
      else await chatApi({ acao: 'demo_apagar', exercicio: e.id });
      demosCoach.set(e.id, null);
      setItens((l) => l.filter((x) => x.id !== e.id));
      onApagado(e.id);
    } catch (err) { setErro(err instanceof Error ? err.message : 'Não consegui apagar.'); }
  };
  const mandarFoto = async (e: MeuExercicio, f?: File) => {
    if (!f) return;
    setFotoDe(e.id); setErro('');
    try {
      const foto = await fotoReduzida(f);
      await chatApi({ acao: 'demo_salvar', exercicio: e.id, video: foto });
      demosCoach.set(e.id, foto);
      onFeito(e.id);
    } catch (err) { setErro(err instanceof Error ? err.message : 'Não consegui enviar a foto.'); }
    finally { setFotoDe(''); }
  };

  return (
    <div className="rounded-2xl border border-background-200 bg-background-50 p-3" data-testid="meus-exercicios">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground-800">Meus exercícios <span className="font-normal text-foreground-500">({todos.length})</span></p>
        <button type="button" onClick={() => setForm({ nome: sugestao.trim(), grupo: 'peito', dica: '' })} className="rounded-lg bg-primary-500 px-3 py-1.5 text-xs font-semibold text-white" data-testid="meus-criar">
          <i className="ri-add-line mr-1"></i>Criar exercício
        </button>
      </div>
      <p className="mt-1 text-xs text-foreground-500">Não achou na lista? Crie o seu (ex.: “Supino inclinado pronado”) e mande vídeo ou foto. Seus alunos veem tudo.</p>

      {form && (
        <div className="mt-2 space-y-2 rounded-xl bg-background-100 p-3" data-testid="meus-form">
          <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Nome do exercício" aria-label="Nome do exercício" className={campo} maxLength={60} autoFocus data-testid="meus-nome" />
          <select value={form.grupo} onChange={(e) => setForm({ ...form, grupo: e.target.value })} aria-label="Grupo muscular" className={campo} data-testid="meus-grupo">
            {GRUPOS.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
          <textarea value={form.dica} onChange={(e) => setForm({ ...form, dica: e.target.value })} placeholder="Dica de execução (opcional): pegada pronada, cotovelos a 45°..." aria-label="Dica de execução" rows={2} maxLength={300} className={campo} data-testid="meus-dica" />
          <div className="flex gap-2">
            <button type="button" onClick={() => setForm(null)} className="rounded-lg border border-background-200 px-3 py-2 text-xs font-semibold text-foreground-700">Cancelar</button>
            <button type="button" disabled={salvando || form.nome.trim().length < 3} onClick={() => void salvar()} className="flex-1 rounded-lg bg-primary-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50" data-testid="meus-salvar">
              {salvando ? 'Salvando…' : form.id ? 'Salvar' : 'Criar e mandar vídeo ou foto'}
            </button>
          </div>
        </div>
      )}
      {erro && <p role="alert" className="mt-2 text-xs text-red-600">{erro}</p>}

      {todos.length > 0 && (
        <ul className="mt-2 divide-y divide-background-200">
          {todos.map((e) => {
            const tem = feitas.includes(e.id);
            return (
              <li key={e.id} className="py-2" data-testid="meus-item">
                <div className="flex items-center gap-2">
                  <i className={`${tem ? 'ri-checkbox-circle-fill text-green-600' : 'ri-checkbox-blank-circle-line text-foreground-300'} text-xl`}></i>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground-900">{e.nome}</p>
                    <p className="truncate text-xs text-foreground-500">{nomeGrupo(e.grupo)}{tem ? ' · com vídeo/foto' : ' · sem vídeo/foto'}{e.dica ? ` · ${e.dica}` : ''}</p>
                  </div>
                  {tem && <button type="button" onClick={() => onVer(e.id, e.nome)} className="rounded-lg px-1.5 py-1 text-primary-600" aria-label={`Ver ${e.nome}`}><i className="ri-play-circle-line text-xl"></i></button>}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5 pl-7">
                  <button type="button" onClick={() => onGravar({ id: e.id, nome: e.nome })} className="rounded-lg border border-background-200 px-2.5 py-1 text-xs font-semibold text-foreground-700" data-testid="meus-video"><i className="ri-video-add-line mr-1"></i>Vídeo</button>
                  <label className="cursor-pointer rounded-lg border border-background-200 px-2.5 py-1 text-xs font-semibold text-foreground-700" data-testid="meus-foto">
                    <i className="ri-image-add-line mr-1"></i>{fotoDe === e.id ? 'Enviando…' : 'Foto'}
                    <input type="file" accept="image/*" className="hidden" onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; void mandarFoto(e, f); }} data-testid="meus-foto-entrada" />
                  </label>
                  {itens.some((x) => x.id === e.id) && <button type="button" onClick={() => setForm({ id: e.id, nome: e.nome, grupo: e.grupo, dica: e.dica })} className="rounded-lg border border-background-200 px-2.5 py-1 text-xs font-semibold text-foreground-700" data-testid="meus-editar"><i className="ri-edit-line mr-1"></i>Editar</button>}
                  <button type="button" onClick={() => void apagar(e)} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600" data-testid="meus-apagar"><i className="ri-delete-bin-line mr-1"></i>Apagar</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
