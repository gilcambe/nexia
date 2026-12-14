import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { avisar } from '@/lib/dialogo';
import { TESTADOR, abertoPelaPlay, diasPlay, fecharBannerTestador, lembrarAbrirPelaPlay, mostrarBannerTestador, registrarDiaPlay } from '@/lib/testador';

// Cartão do teste da Play Store (o Google só libera o app para todos com 12 testadores USANDO o app por 14 dias):
// - no app da Play: conta o dia e mostra "dia X de 14" + o bônus;
// - no Android, quem ainda não é testador: convite;
// - quem já é testador mas abriu pelo site: lembrete de abrir pelo app da Play.
export default function ConviteTestador() {
  const [ver, setVer] = useState(mostrarBannerTestador);
  const [dias, setDias] = useState(() => diasPlay().length);
  const play = abertoPelaPlay();

  useEffect(() => {
    if (!play) return;
    void registrarDiaPlay().then((r) => {
      if (!r) return;
      setDias(Math.max(diasPlay().length, r.dias));
      if (r.bonus) void avisar(`Obrigado por testar! Você abriu o app ${r.dias} dias e ganhou mais ${TESTADOR.diasPremium} dias de Premium.`);
    });
  }, [play]);

  if (play) {
    if (dias >= TESTADOR.diasInstalado) return null;
    const falta = Math.max(0, TESTADOR.diasBonus - dias);
    return (
      <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3" data-testid="progresso-testador">
        <div className="flex items-center gap-2">
          <i className="ri-google-play-line text-2xl text-emerald-700"></i>
          <span className="min-w-0 flex-1 text-sm font-semibold text-foreground-950">Teste da Play Store: dia {Math.max(1, dias)} de {TESTADOR.diasInstalado}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, (Math.max(1, dias) / TESTADOR.diasInstalado) * 100)}%` }}></div></div>
        <p className="mt-1.5 text-xs text-foreground-600">{falta > 0 ? `Abra o app todo dia. Faltam ${falta} dias para ganhar mais ${TESTADOR.diasPremium} dias de Premium.` : 'Bônus garantido! Continue abrindo o app até o dia 14.'}</p>
      </div>
    );
  }

  if (lembrarAbrirPelaPlay()) {
    return (
      <a href={TESTADOR.instalar} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-3" data-testid="lembrar-play">
        <i className="ri-google-play-line text-2xl text-emerald-700"></i>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-foreground-950">Abra pelo app da Play Store</span>
          <span className="block text-xs text-foreground-600">Só conta para o teste (e para o bônus de {TESTADOR.diasPremium} dias) quando você abre por lá.</span>
        </span>
        <i className="ri-external-link-line text-emerald-700"></i>
      </a>
    );
  }

  if (!ver) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-3" data-testid="convite-testador">
      <i className="ri-android-line text-2xl text-emerald-700"></i>
      <Link to="/testador" className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground-950">Teste o app Android e ganhe até {TESTADOR.diasPremium * 2} dias de Premium</span>
        <span className="block text-xs text-foreground-600">3 passos rápidos no Google Play.</span>
      </Link>
      <button type="button" onClick={() => { fecharBannerTestador(); setVer(false); }} aria-label="Agora não" className="p-1 text-foreground-400"><i className="ri-close-line text-lg"></i></button>
    </div>
  );
}
