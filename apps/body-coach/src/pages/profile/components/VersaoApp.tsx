// Versão do app e "Procurar atualização" (21/12/2026): o app já se atualiza sozinho, mas aqui a pessoa vê
// qual versão está usando e pode pegar a nova na hora. Se mesmo assim não vier, "Forçar" limpa a cópia guardada.
import { useState } from 'react';
import { abrirVersaoNova, haVersaoNova, VERSAO_APP } from '@/lib/atualizar';
import { recuperarApp } from '@/lib/recuperar';

export default function VersaoApp() {
  const [estado, setEstado] = useState<'' | 'procurando' | 'atual'>('');
  const procurar = async () => {
    setEstado('procurando');
    if (await haVersaoNova()) { await abrirVersaoNova(); return; }
    setEstado('atual');
  };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground-500" data-testid="versao-app">
      <span>Versão do app: <b className="text-foreground-700">{VERSAO_APP}</b></span>
      <button type="button" disabled={estado === 'procurando'} onClick={() => void procurar()} className="font-semibold text-primary-600 disabled:opacity-60">
        <i className="ri-refresh-line mr-0.5"></i>{estado === 'procurando' ? 'Procurando...' : 'Procurar atualização'}
      </button>
      {estado === 'atual' && (
        <span>Você já está na versão mais nova. Não apareceu o que esperava?{' '}
          <button type="button" onClick={() => void recuperarApp()} className="font-semibold text-primary-600 underline">Forçar atualização</button>
        </span>
      )}
    </div>
  );
}
