import { useEffect, useState } from 'react';
import Card from '@/components/base/Card';
import { dataCurta } from '@/lib/acesso';
import { avisar } from '@/lib/dialogo';
import { listarTestadores, type Testador } from '@/lib/testador';

const META = 12; // testadores no teste fechado
const META_DIAS = 14; // dias seguidos

// Dias desde a 1ª abertura pelo app da Play (o teste do Google conta a partir daí).
const diasDesde = (dia?: string) => (dia ? Math.max(0, Math.floor((Date.now() - Date.parse(`${dia}T12:00:00-03:00`)) / 86400000) + 1) : 0);

// Quem virou testador do app Android (o Google Play pede 12 por 14 dias). #4649: mostra também quem já
// tocou em "Entrar no grupo" e "Aceitar o teste", e copia os e-mails para colar na Play Console.
export default function TestadoresAcesso() {
  const [lista, setLista] = useState<Testador[] | null>(null);
  useEffect(() => { void listarTestadores().then((r) => setLista(r.testadores)).catch(() => setLista([])); }, []);
  if (!lista) return null;
  const noGrupo = lista.filter((t) => t.passos?.grupo).length;
  const noTeste = lista.filter((t) => t.passos?.teste).length;
  const doCadastro = lista.filter((t) => t.passos?.cadastro && !t.passos?.teste && !(t.dias || 0)).length;
  const usando = lista.filter((t) => (t.dias || 0) > 0);
  // Inscritos = aceitou o teste, terminou os 3 passos ou já abriu pelo app da Play (só tocar no grupo não conta).
  const inscritos = lista.filter((t) => t.premio || (t.dias || 0) > 0 || t.passos?.teste);
  const maisAntigo = usando.map((t) => t.primeiroDia || '').filter(Boolean).sort()[0];
  const dias = diasDesde(maisAntigo);
  const copiar = async () => {
    const emails = [...new Set(lista.map((t) => t.email).filter(Boolean))].join(', ');
    if (!emails) { await avisar('Ainda não há e-mails.'); return; }
    try { await navigator.clipboard.writeText(emails); await avisar('E-mails copiados. Cole na Play Console: Teste fechado → Testadores → Lista de e-mails.'); }
    catch { await avisar(`Copie estes e-mails:\n\n${emails}`); }
  };
  return (
    <Card>
      <h2 className="font-semibold text-foreground-950"><i className="ri-android-line mr-1"></i>Testadores do Android: {inscritos.length} de {META}</h2>
      <p className="text-xs text-foreground-500" data-testid="testadores-meta">Abrem pelo app da Play: <b>{usando.length}</b> · há <b>{dias}</b> de {META_DIAS} dias · entraram no grupo: <b>{noGrupo}</b> · aceitaram o teste: <b>{noTeste}</b>.</p>
      <p className="text-xs text-foreground-500" data-testid="testadores-ativos">Ativos (abriram o app da Play nos últimos 3 dias): <b>{lista.filter((t) => (t.ultimo || 0) > Date.now() - 3 * 86400000).length}</b>. O Google olha o uso, não só a quantidade.</p>
      {doCadastro > 0 && <p className="mt-1 text-xs text-foreground-700">Contas novas do Android esperando entrar na lista do Google: <b>{doCadastro}</b>. Copie os e-mails e cole na Play Console.</p>}
      {lista.length > 0 && <button type="button" onClick={() => void copiar()} className="mt-2 rounded-lg border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700" data-testid="copiar-emails-testadores"><i className="ri-file-copy-line mr-1"></i>Copiar e-mails ({lista.filter((t) => t.email).length})</button>}
      {lista.length === 0 ? <p className="mt-1 text-sm text-foreground-500">Ninguém ainda. O convite fica em /testador e em /instalar no Android.</p> : (
        <ul className="mt-2 divide-y divide-background-200 text-sm">
          {lista.map((t) => (
            <li key={t.uid} className="flex justify-between gap-2 py-1.5">
              <span className="min-w-0 truncate">{t.email || t.nome || t.uid}</span>
              <span className="shrink-0 text-foreground-500">{t.dias ? `${t.dias} dias no app · ` : t.passos?.teste ? 'aceitou o teste · ' : t.passos?.grupo ? 'entrou no grupo · ' : ''}{dataCurta(t.em)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
