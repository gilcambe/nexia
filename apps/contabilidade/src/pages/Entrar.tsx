import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Marca from '../components/Marca';
import { useConta, type Papel } from '../lib/conta';

export default function Entrar() {
  const { entrar, criar, ocupado } = useConta();
  const navegar = useNavigate();
  const [modo, setModo] = useState<'entrar' | 'criar'>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [papel, setPapel] = useState<Papel>('contador');
  const [erro, setErro] = useState('');

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setErro('');
    const r = modo === 'entrar'
      ? await entrar(email, senha)
      : await criar(nome.trim() || email.split('@')[0], email, senha, papel);
    if (r.erro) { setErro(r.erro); return; }
    navegar('/');
  };

  return (
    <div className="max-w-sm mx-auto">
      <div className="flex justify-center mb-6"><Marca alt={40} /></div>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex gap-2">
          <button type="button" onClick={() => { setModo('entrar'); setErro(''); }}
            className={'flex-1 py-2 rounded-full text-sm font-semibold ' + (modo === 'entrar' ? 'bg-kernexAzul text-white' : 'bg-slate-100 text-slate-600')}>
            Entrar
          </button>
          <button type="button" onClick={() => { setModo('criar'); setErro(''); }}
            className={'flex-1 py-2 rounded-full text-sm font-semibold ' + (modo === 'criar' ? 'bg-kernexAzul text-white' : 'bg-slate-100 text-slate-600')}>
            Criar conta
          </button>
        </div>

        <form onSubmit={enviar} className="space-y-3">
          {modo === 'criar' && (
            <>
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome"
                className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm" autoComplete="name" />
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1">Eu sou</div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setPapel('contador')}
                    className={'flex-1 py-2 rounded-xl text-sm font-semibold border ' + (papel === 'contador' ? 'border-kernexAzul bg-blue-50 text-kernexAzul' : 'border-slate-200 text-slate-600')}>
                    Contador
                  </button>
                  <button type="button" onClick={() => setPapel('cliente')}
                    className={'flex-1 py-2 rounded-xl text-sm font-semibold border ' + (papel === 'cliente' ? 'border-kernexAzul bg-blue-50 text-kernexAzul' : 'border-slate-200 text-slate-600')}>
                    Cliente
                  </button>
                </div>
              </div>
            </>
          )}
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="E-mail"
            className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm" autoComplete="email" />
          <input value={senha} onChange={(e) => setSenha(e.target.value)} type="password" required placeholder="Senha (mínimo 6 letras)"
            className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} />

          {erro && <p className="text-sm font-semibold text-rose-600">{erro}</p>}

          <button type="submit" disabled={ocupado}
            className="w-full py-2.5 rounded-full bg-kernexAzul text-white text-sm font-bold disabled:opacity-60">
            {ocupado ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : 'Criar minha conta'}
          </button>
        </form>
      </div>
      <p className="text-center text-xs text-slate-400 mt-4">
        Ao entrar, seus dados ficam salvos na nuvem e aparecem em qualquer aparelho.
      </p>
    </div>
  );
}
