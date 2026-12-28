import { useEffect, useState } from 'react';
import { mudarUsuario, situacaoPersonal } from '@/lib/turma';

// O @usuário do coach: é por ele que o aluno acha na busca, no convite e no link da página.
export default function MeuUsuario() {
  const [atual, setAtual] = useState('');
  const [novo, setNovo] = useState('');
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  useEffect(() => { situacaoPersonal().then((s) => { setAtual(s.usuario); setNovo(s.usuario); }).catch(() => undefined); }, []);
  const salvar = async () => {
    setMsg(''); setErro('');
    try { const s = await mudarUsuario(novo); setAtual(s.usuario); setNovo(s.usuario); setMsg('Usuário salvo.'); } catch (e) { setErro((e as Error).message); }
  };
  if (!atual) return null;
  return (
    <div className="mb-4" data-testid="campo-usuario">
      <label className="block text-sm font-medium text-foreground-800" htmlFor="marca-usuario">Seu usuário</label>
      <div className="mt-1 flex gap-2">
        <span className="flex min-w-0 flex-1 items-center rounded-lg border border-background-200 bg-background-50 px-3 text-sm text-foreground-500">@<input id="marca-usuario" value={novo} onChange={(e) => setNovo(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))} maxLength={20} autoCapitalize="none" autoCorrect="off" className="min-w-0 flex-1 bg-transparent py-2.5 text-foreground-900 outline-none" /></span>
        {novo !== atual && <button type="button" onClick={() => void salvar()} className="rounded-lg bg-primary-500 px-4 text-sm font-semibold text-white">Salvar</button>}
      </div>
      <p className="mt-1 text-xs text-foreground-500">O aluno acha você por ele. Sua página: {location.host}{import.meta.env.BASE_URL}loja/{atual}</p>
      {msg && <p role="status" className="mt-1 text-xs text-accent-700">{msg}</p>}
      {erro && <p role="alert" className="mt-1 text-xs text-red-600">{erro}</p>}
    </div>
  );
}
