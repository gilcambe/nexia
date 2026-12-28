// Compra feita na Hotmart/Kiwify (21/12/2026): ao abrir o app, entrega o que a pessoa comprou com este e-mail.
// Só entrega com e-mail confirmado (Google já vem confirmado); senão mostra o botão para confirmar.
import { useEffect, useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import { getFirebase } from '@/lib/firebaseClient';
import { resgatarVendas } from '@/lib/coach/negocio';
import { avisar as avisarJanela } from '../../lib/dialogo';

export default function ResgateVendas({ logado }: { logado: boolean }) {
  const [confirmar, setConfirmar] = useState(false);
  const [msg, setMsg] = useState('');

  const tentar = async (forcar = false) => {
    if (forcar) { const fb = await getFirebase(); await fb?.auth.currentUser?.reload(); await fb?.auth.currentUser?.getIdToken(true); }
    const r = await resgatarVendas();
    setConfirmar(r.precisaConfirmar);
    if (r.liberadas.length) void avisarJanela(`🎉 Sua compra chegou: ${r.liberadas.map((t) => `“${t}”`).join(', ')}. Já está no seu app.`);
    else if (forcar && r.precisaConfirmar) setMsg('Ainda não confirmado. Abra o e-mail e toque no link.');
    return r.precisaConfirmar;
  };

  // Confere 1 vez por sessão; se a compra espera o e-mail confirmado, confere de novo a cada abertura da tela
  // (a pessoa pode passar pelo questionário antes e a faixa não pode sumir).
  useEffect(() => {
    if (!logado || sessionStorage.getItem('bc-resgate') === 'nada') return;
    void tentar().then((pendente) => { if (!pendente) sessionStorage.setItem('bc-resgate', 'nada'); }).catch(() => undefined);
  }, [logado]);

  if (!confirmar) return null;
  return (
    <div role="status" data-testid="resgate-confirmar" className="mb-3 rounded-2xl border border-primary-200 bg-primary-50 p-3 text-sm text-foreground-800">
      <p className="font-semibold text-foreground-950">Você tem uma compra esperando 🎁</p>
      <p className="mt-1">Para receber, confirme que este e-mail é seu.</p>
      {msg && <p className="mt-1 text-xs">{msg}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-semibold">
        <button type="button" onClick={async () => { const fb = await getFirebase(); const u = fb?.auth.currentUser; if (u) await sendEmailVerification(u).then(() => setMsg('Mandamos o link para o seu e-mail.')).catch(() => setMsg('Não deu para mandar agora. Tente de novo em 1 minuto.')); }} className="rounded-lg bg-primary-500 px-2 py-2 text-white">Mandar link de confirmação</button>
        <button type="button" onClick={() => void tentar(true).catch(() => setMsg('Sem internet agora.'))} className="rounded-lg border border-background-200 bg-background-50 px-2 py-2 text-foreground-700">Já confirmei</button>
      </div>
    </div>
  );
}
