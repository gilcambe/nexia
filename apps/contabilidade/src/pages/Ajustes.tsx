import { useRef, useState } from 'react';
import { exportarTudo, importarTudo } from '../lib/dados.js';
import { baixarArquivo } from '../lib/exportar.js';
import { useLoja } from '../lib/usar';

export default function Ajustes() {
  useLoja();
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
        <p className="text-slate-500 text-sm">Cópia de segurança dos seus dados.</p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800">
        Por enquanto os dados ficam guardados só neste aparelho/navegador. Baixe uma cópia de vez em quando
        e para levar os dados a outro aparelho.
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
