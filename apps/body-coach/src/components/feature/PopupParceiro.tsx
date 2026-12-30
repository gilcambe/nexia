import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { listarParceiros, parceiroDoDia, desligarPopupParceiros, popupDesligado, linkWhatsapp, type Parceiro } from '@/lib/parcerias/parceiros';

// Telas onde o pop-up atrapalharia (no meio do treino, conversando, nas perguntas iniciais).
const SEM_POPUP = [/^\/workout/, /^\/chat/, /^\/onboarding/, /^\/auth/, /^\/anamnese/, /^\/ferramentas\/(contador|corrida|hyrox|dupla|personagem|avatar|treinos-prontos)/];
// Só aparece nas telas tranquilas (início e navegação principal).
const COM_POPUP = [/^\/$/, /^\/nutrition/, /^\/evolution/, /^\/ferramentas$/, /^\/plan/];

// Pop-up periódico de parceria: uma vez por dia, mostra um parceiro (rodízio) com logo, cupom e botões.
export default function PopupParceiro() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [p, setP] = useState<Parceiro | null>(null);

  useEffect(() => {
    if (!user || popupDesligado()) return undefined;
    const ok = COM_POPUP.some((r) => r.test(location.pathname)) && !SEM_POPUP.some((r) => r.test(location.pathname));
    if (!ok) return undefined;
    let vivo = true;
    const id = setTimeout(() => {
      listarParceiros().then((lista) => {
        if (!vivo) return;
        const doDia = parceiroDoDia(lista);
        if (doDia) setP(doDia);
      }).catch(() => undefined);
    }, 9000);
    return () => { vivo = false; clearTimeout(id); };
  }, [user, location.pathname]);

  if (!p) return null;
  const fechar = () => setP(null);
  const desligar = () => { desligarPopupParceiros(); fechar(); };
  const verTodas = () => { fechar(); navigate('/ferramentas/parcerias'); };

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/50 p-3 pb-28 backdrop-blur-[2px] sm:items-center sm:pb-3" role="dialog" aria-modal="true" aria-label="Parceria" data-testid="popup-parceiro" onClick={fechar}>
      <div className="bc-surgir w-full max-w-md overflow-hidden rounded-[28px] border border-white/10 bg-background-50 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="relative flex items-center gap-4 p-5" style={{ background: p.cor || '#1b1e26' }}>
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/95">
            <img src={p.logo} alt={p.nome} className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80"><i className="ri-shake-hands-line mr-1"></i>Parceria Body Coach</p>
            <h2 className="font-heading text-xl font-extrabold leading-tight">{p.nome}</h2>
            {p.categoria && <p className="text-xs text-white/85">{p.categoria}</p>}
          </div>
          <button type="button" onClick={fechar} aria-label="Fechar" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-white/90"><i className="ri-close-line"></i></button>
        </div>
        <div className="p-5 pt-4">
          <p className="text-sm leading-relaxed text-foreground-800">{p.descricao}</p>
          {p.cupom && (
            <div className="mt-3 rounded-2xl border border-dashed border-emerald-400 bg-emerald-50 p-3 dark:bg-emerald-500/10">
              <p className="flex items-center gap-1.5 font-heading text-base font-extrabold text-emerald-700 dark:text-emerald-400"><i className="ri-coupon-3-line"></i>{p.cupom.desconto}</p>
              {p.cupom.regra && <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">{p.cupom.regra}</p>}
            </div>
          )}
          <div className="mt-4 space-y-2">
            {p.whatsapp && (
              <a href={linkWhatsapp(p)} target="_blank" rel="noopener noreferrer" onClick={fechar} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3 text-center text-sm font-bold text-white">
                <i className="ri-whatsapp-line text-lg"></i><span>Marcar no WhatsApp</span>
              </a>
            )}
            {p.instagram && (
              <a href={p.instagram} target="_blank" rel="noopener noreferrer" onClick={fechar} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] py-3 text-center text-sm font-bold text-white">
                <i className="ri-instagram-line text-lg"></i><span>Instagram</span>
              </a>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between text-sm text-foreground-500">
            <button type="button" onClick={verTodas} className="py-1 font-semibold text-primary-600">Ver todas as parcerias</button>
            <button type="button" onClick={desligar} className="py-1">Não mostrar</button>
          </div>
        </div>
      </div>
    </div>
  );
}
