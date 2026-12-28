import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { chatApi, falhaPassageira } from '@/lib/chat';
import { esquecerPapel, virarCoach } from '@/lib/papelCoach';

// Primeira pergunta do cadastro: o tipo de conta decide quais telas a pessoa vê.
export default function EscolherPapel({ nome, onAluno }: { nome: string; onAluno: () => void }) {
  const navigate = useNavigate();
  // Veio por um link de convite de personal: o código já aparece em "Tenho um personal".
  const [codigo, setCodigo] = useState(() => { try { return localStorage.getItem('bc_convite') ?? ''; } catch { return ''; } });
  const [comCoach, setComCoach] = useState(() => !!codigo);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const escolher = async (tipo: 'coach' | 'aluno' | 'sozinho') => {
    setErro(''); setSalvando(true);
    try {
      // coach: só vai para as telas de coach se o servidor confirmou (antes ia mesmo sem virar e voltava como aluno)
      if (tipo === 'coach') { try { localStorage.removeItem('bc_convite'); localStorage.removeItem('bc_convite_extra'); } catch { /* sem armazenamento */ } if (await virarCoach(nome)) navigate('/coach/alunos', { replace: true }); setSalvando(false); return; }
      await chatApi({ acao: 'perfil', papel: 'aluno', nome, ...(tipo === 'sozinho' ? { sozinho: true } : {}) });
      esquecerPapel();
      try {
        if (tipo === 'aluno') {
          const c = codigo.trim().toUpperCase();
          localStorage.setItem('bc_convite', c);
          // Entra na equipe já aqui: antes só depois do questionário, e quem parava no meio ficava sem coach.
          let extra: Record<string, string> = {};
          try { extra = JSON.parse(localStorage.getItem('bc_convite_extra') ?? '{}') as Record<string, string>; } catch { /* extra ilegível */ }
          try {
            await chatApi({ acao: 'vincular', codigo: c, ...extra });
            localStorage.removeItem('bc_convite'); localStorage.removeItem('bc_convite_extra');
            const parc = localStorage.getItem('bc_parceiro');
            if (parc) { await chatApi({ acao: 'parceiro_registrar', codigo: parc }).catch(() => undefined); localStorage.removeItem('bc_parceiro'); }
          } catch (e) {
            const m = (e as Error).message;
            if (/não achei esse código|digite o código/i.test(m)) { localStorage.removeItem('bc_convite'); setErro(m); setSalvando(false); return; }
            if (!falhaPassageira(m)) localStorage.removeItem('bc_convite');
          }
        }
        // Treinar sozinho é escolha da pessoa: o convite guardado de um link não a põe na equipe de ninguém.
        else { localStorage.removeItem('bc_convite'); localStorage.removeItem('bc_convite_extra'); }
      } catch { /* sem armazenamento */ }
      onAluno();
    } catch (e) { setErro((e as Error).message); }
    setSalvando(false);
  };

  const opcao = 'w-full rounded-xl border border-background-200 bg-background-50 p-4 text-left';
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col gap-3 px-4 py-8">
      <h1 className="text-2xl font-bold text-foreground-900">Como você vai usar o Body Coach?</h1>
      <p className="text-sm text-foreground-500">Escolha uma vez. O app mostra só o que é seu.</p>
      <button data-testid="papel-coach" disabled={salvando} onClick={() => void escolher('coach')} className={opcao}>
        <p className="font-semibold text-foreground-900">Sou personal / coach</p>
        <p className="text-sm text-foreground-500">Sou personal ou nutricionista e acompanho alunos.</p>
      </button>
      <button data-testid="papel-aluno" disabled={salvando} onClick={() => setComCoach(true)} className={opcao}>
        <p className="font-semibold text-foreground-900">Tenho um personal</p>
        <p className="text-sm text-foreground-500">Meu coach me passou um código de convite.</p>
      </button>
      {comCoach && (
        <div className="flex gap-2">
          <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Código ou @usuário" className="flex-1 rounded-lg border border-background-200 bg-background-50 px-3 py-3 text-base uppercase" />
          <button disabled={salvando || codigo.trim().length < 4} onClick={() => void escolher('aluno')} className="rounded-lg bg-primary-500 px-4 font-semibold text-white disabled:opacity-50">Entrar</button>
        </div>
      )}
      <button data-testid="papel-sozinho" disabled={salvando} onClick={() => void escolher('sozinho')} className={opcao}>
        <p className="font-semibold text-foreground-900">Vou treinar sozinho</p>
        <p className="text-sm text-foreground-500">Quero o app completo, sem coach.</p>
      </button>
      {erro && <p className="text-sm text-red-600">{erro}</p>}
    </div>
  );
}
