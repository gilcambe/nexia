import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { exportarTudo, importarTudo } from '../lib/dados.js';
import { baixarArquivo } from '../lib/exportar.js';
import { useLoja } from '../lib/usar';
import { useConta } from '../lib/conta';

export default function Ajustes() {
  useLoja();
  const { usuario, papel, sair } = useConta();
  const arquivo = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState('');

  const baixar = () => {
    const dados = exportarTudo();
    const hoje = new Date().toISOString().slice(0, 10);
    baixarArquivo(`copia-contabilidade-${hoje}.json`, JSON.stringify(dados, null, 2), 'application/json;charset=utf-8');
    setAviso('Cópia baixada. Guarde o arquivo em lugar seguro.');
  };

  const restaurar = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      if (!confirm('Restaurar vai substituir TODOS os dados atuais deste aparelho pelos do arquivo. Continuar?')) return;
      importarTudo(obj);
      setAviso('Dados restaurados com sucesso.');
    } catch {
      setAviso('Não consegui ler o arquivo. Ele precisa ser uma cópia feita aqui (.json).');
    } finally {
      if (arquivo.current) arquivo.current.value = '';
    }
  };

  return (
    <div className="space-y-5 max-w-xl">
      <div>
        <h1 className="text-2xl font-extrabold text-tinta">Ajustes</h1>
        <p className="text-slate-500 text-sm">Sua conta, a nuvem e a cópia de segurança.</p>
      </div>

      {usuario ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-tinta">{usuario.nome || usuario.email}</div>
              <div className="text-xs text-slate-500">
                {usuario.email}{papel ? ` · ${papel === 'contador' ? 'Contador' : 'Cliente'}` : ''}
              </div>
            </div>
            <button onClick={() => { void sair(); }} className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 text-sm font-semibold">Sair</button>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-800">
            ✓ Salvando na nuvem. Seus dados aparecem em qualquer aparelho quando você entra com esta conta.
          </div>
        </div>
      ) : (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-800 flex items-center justify-between gap-3">
          <span>Entre para salvar na nuvem e abrir seus dados em qualquer aparelho.</span>
          <Link to="/entrar" className="shrink-0 px-4 py-2 rounded-full bg-kernexAzul text-white font-semibold">Entrar</Link>
        </div>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800">
        A cópia de segurança serve para guardar tudo num arquivo (e levar para outro lugar), mesmo sem conta.
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div>
          <div className="font-semibold text-tinta">Baixar cópia de segurança</div>
          <div className="text-xs text-slate-500">Salva um arquivo com todas as empresas, lançamentos e obrigações.</div>
        </div>
        <button onClick={baixar} className="px-4 py-2 rounded-full bg-kernexAzul text-white text-sm font-semibold">⬇ Baixar cópia</button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div>
          <div className="font-semibold text-tinta">Restaurar de um arquivo</div>
          <div className="text-xs text-slate-500">Carrega uma cópia baixada antes. Substitui os dados atuais.</div>
        </div>
        <input ref={arquivo} type="file" accept="application/json,.json" onChange={restaurar}
          className="block text-sm text-slate-600 file:mr-3 file:px-4 file:py-2 file:rounded-full file:border-0 file:bg-slate-100 file:text-slate-700 file:font-semibold" />
      </div>

      {aviso && <p className="text-sm font-semibold text-emerald-600">{aviso}</p>}
    </div>
  );
}
