import { useEffect, useState } from 'react';
import Card from '@/components/base/Card';
import RefazSemana from './RefazSemana';
import EscolherHorario from '@/components/feature/EscolherHorario';
import { useAuth } from '@/components/feature/AuthContext';
import { desmarcar, mudarEspera, quandoHorario, verLivres, type Horario, type MinhaAgenda } from '@/lib/agendaAluno';
import { chatApi } from '@/lib/chat';
import { verAvisos } from '@/lib/avisos';
import { confirmar } from '@/lib/dialogo';
import { dietasDosDias, nomeDaDieta } from '@/lib/cicloDieta';
import { emPausa, faltamDias } from '@/lib/pausa';
import { localDateKey, setUserDoc } from '@/lib/userData';

const campo = 'w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-900';
const botao = 'rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50 disabled:opacity-50';

// Minha semana (24/12/2026): treino, dieta e aulas de cada dia num lugar só; daqui remarca, pausa e põe uma data importante.
export default function MinhaSemana() {
  const { user, profile, refreshProfile } = useAuth();
  const [agenda, setAgenda] = useState<MinhaAgenda | null>(null);
  const [treino, setTreino] = useState<{ dias: number[]; hora: string } | null>(null);
  const [trocando, setTrocando] = useState<Horario | null>(null);
  const [vendoLivres, setVendoLivres] = useState(false);
  const [evento, setEvento] = useState({ nome: '', data: '' });
  const [pausa, setPausa] = useState({ ate: '', motivo: '' });
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  useEffect(() => {
    verLivres().then(setAgenda).catch(() => undefined);
    verAvisos().then(({ prefs }) => { if (prefs.treino.ativo) setTreino({ dias: prefs.treino.dias ?? [0, 1, 2, 3, 4, 5, 6], hora: prefs.treino.hora }); }).catch(() => undefined);
  }, []);
  if (!user || !profile) return null;
  const hoje = localDateKey();
  const dias = Array.from({ length: 7 }, (_, i) => localDateKey(-i));
  const dietas = profile.plano_nutri ? dietasDosDias(profile.plano_nutri, profile.ciclo_dieta, hoje, 7) : null;
  const parado = emPausa(profile.pausa, hoje);
  const gravar = async (d: Record<string, unknown>, ok: string) => { setErro(''); try { await setUserDoc(user.id, 'profile', 'main', d, true); refreshProfile(); setMsg(ok); } catch { setErro('Não consegui salvar agora. Tente de novo.'); } };
  const pausar = async (ate: string) => {
    setErro('');
    try { await chatApi({ acao: 'pausa_salvar', ate, motivo: pausa.motivo }); } catch (e) { setErro((e as Error).message); return; }
    await gravar({ pausa: ate ? { ate, motivo: pausa.motivo } : null, ...(ate ? {} : { voltou_em: hoje }) }, ate ? 'Pausa salva. Os lembretes de treino ficam quietos até lá.' : 'Bem-vindo de volta! Comece leve nos primeiros 7 dias.');
  };
  const soltar = async (h: Horario) => {
    if (!(await confirmar(`Desmarcar a aula de ${quandoHorario(h)}? O coach recebe um aviso.`))) return;
    try { setAgenda(await desmarcar(h)); setMsg('Aula desmarcada.'); } catch (e) { setErro((e as Error).message); }
  };
  const temCoach = !!agenda && (agenda.minhas.length > 0 || agenda.livres.length > 0 || !!agenda.pacote || agenda.espera);
  return (
    <div className="space-y-3" data-testid="minha-semana">
      {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      <Card padding="p-3">
        <ul className="divide-y divide-background-200">
          {dias.map((d, i) => {
            const wd = new Date(`${d}T12:00:00Z`).getUTCDay();
            const aulas = (agenda?.minhas ?? []).filter((h) => h.data === d);
            const ehEvento = profile.evento?.data === d;
            const linhas = [ehEvento && `⭐ ${profile.evento?.nome}`, ...aulas.map((h) => `Aula às ${h.hora}`), !parado && treino?.dias.includes(wd) && `Treino às ${treino.hora}`, dietas && nomeDaDieta(dietas[i])].filter(Boolean);
            return (
              <li key={d} className="flex gap-3 py-2.5 text-sm">
                <b className={`w-14 shrink-0 ${i === 0 ? 'text-primary-600' : 'text-foreground-900'}`}>{i === 0 ? 'Hoje' : `${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][wd]} ${d.slice(8)}`}</b>
                <span className="min-w-0 flex-1 text-foreground-700">{linhas.length ? linhas.join(' · ') : 'Livre'}</span>
              </li>
            );
          })}
        </ul>
        {!treino && <p className="mt-1 text-xs text-foreground-600">Para o treino aparecer aqui, escolha os dias em Lembretes.</p>}
      </Card>

      {!parado && treino && <RefazSemana hoje={hoje} dias={treino.dias} evento={profile.evento?.data} />}

      {temCoach && agenda && (
        <Card padding="p-3">
          <h2 className="font-heading text-base font-semibold text-foreground-950">Minhas aulas</h2>
          {agenda.pacote && <p className="text-sm text-foreground-700" data-testid="meu-pacote">Pacote: restam <b>{agenda.pacote.restam}</b> de {agenda.pacote.total} aulas.</p>}
          <ul className="mt-1 space-y-2">
            {agenda.minhas.map((h) => (
              <li key={h.id + h.data} className="rounded-xl border border-background-200 p-2.5 text-sm" data-testid="minha-aula">
                <p className="font-semibold text-foreground-900">{quandoHorario(h)}{h.local ? ` · ${h.local}` : ''}</p>
                <div className="mt-1.5 flex gap-2 text-xs font-semibold">
                  <button type="button" onClick={() => setTrocando(trocando === h ? null : h)} className="rounded-lg border border-primary-300 px-3 py-2 text-primary-700">Remarcar</button>
                  <button type="button" onClick={() => void soltar(h)} className="rounded-lg border border-background-200 px-3 py-2 text-foreground-700">Desmarcar</button>
                </div>
                {trocando === h && <div className="mt-2"><EscolherHorario trocar={h} aoMudar={(n) => { setAgenda(n); setTrocando(null); setMsg('Aula remarcada. O coach já foi avisado.'); }} /></div>}
              </li>
            ))}
          </ul>
          {agenda.livres.length > 0 && !vendoLivres && <button type="button" onClick={() => setVendoLivres(true)} className={`mt-2 w-full ${botao}`}>Ver horários livres ({agenda.livres.length})</button>}
          {vendoLivres && <div className="mt-2"><EscolherHorario aoMudar={setAgenda} /></div>}
          <label className="mt-3 flex items-center gap-2 text-sm text-foreground-800"><input type="checkbox" checked={agenda.espera} onChange={(e) => mudarEspera(e.target.checked).then(setAgenda).catch((x: Error) => setErro(x.message))} className="h-5 w-5 accent-primary-500" />Me avise quando abrir um horário</label>
        </Card>
      )}

      <Card padding="p-3">
        <h2 className="font-heading text-base font-semibold text-foreground-950">Data importante</h2>
        {profile.evento ? (
          <div className="mt-1 flex items-center gap-2 text-sm text-foreground-800"><span className="flex-1"><b>{profile.evento.nome}</b>: {faltamDias(profile.evento.data, hoje) >= 0 ? `faltam ${faltamDias(profile.evento.data, hoje)} dias` : 'já passou'}</span><button type="button" onClick={() => void gravar({ evento: null }, 'Data apagada.')} className="text-xs font-semibold text-rose-600">Apagar</button></div>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input value={evento.nome} onChange={(e) => setEvento({ ...evento, nome: e.target.value })} maxLength={40} placeholder="Ex.: casamento, praia" aria-label="Nome da data" className={campo} />
            <input type="date" min={hoje} value={evento.data} onChange={(e) => setEvento({ ...evento, data: e.target.value })} aria-label="Dia" className={campo} />
            <button type="button" disabled={!evento.nome.trim() || !evento.data} onClick={() => void gravar({ evento: { nome: evento.nome.trim(), data: evento.data } }, 'Pronto! A contagem aparece na tela Hoje.')} className={`col-span-2 ${botao}`}>Começar a contagem</button>
          </div>
        )}
      </Card>

      <Card padding="p-3">
        <h2 className="font-heading text-base font-semibold text-foreground-950">Vou parar uns dias</h2>
        {parado ? (
          <><p className="mt-1 text-sm text-foreground-700">Em pausa até {profile.pausa?.ate.split('-').reverse().slice(0, 2).join('/')}.</p><button type="button" onClick={() => void pausar('')} className={`mt-2 w-full ${botao}`}>Já voltei</button></>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input type="date" min={hoje} value={pausa.ate} onChange={(e) => setPausa({ ...pausa, ate: e.target.value })} aria-label="Volto em" className={campo} />
            <input value={pausa.motivo} onChange={(e) => setPausa({ ...pausa, motivo: e.target.value })} maxLength={80} placeholder="Motivo (opcional)" aria-label="Motivo da pausa" className={campo} />
            <button type="button" disabled={!pausa.ate} onClick={() => void pausar(pausa.ate)} className={`col-span-2 ${botao}`}>Pausar até essa data</button>
          </div>
        )}
      </Card>
    </div>
  );
}
