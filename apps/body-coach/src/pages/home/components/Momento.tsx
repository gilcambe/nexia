import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/components/feature/AuthContext';
import { chatApi } from '@/lib/chat';
import { diasSemTreinar } from '@/lib/ferramentas/conquistas';
import { carregarTreinos } from '@/lib/ferramentas/useHistorico';
import { emPausa, faltamDias, voltaLeve } from '@/lib/pausa';
import { juntarDiasTreino } from '@/lib/semanaTreinos';
import { localDateKey } from '@/lib/userData';

const caixa = 'rounded-[20px] border border-background-200 bg-background-50 p-3';

// Contagem da data importante, pausa e volta leve (24/12/2026). Só aparece quando a pessoa está em um desses momentos.
export function Momento({ aoCarregar }: { aoCarregar?: () => void }) {
  const { user, profile } = useAuth();
  const [semTreino, setSemTreino] = useState<number | null>(null);
  const uid = user?.id;
  useEffect(() => { if (uid) carregarTreinos(uid).then((l) => {
    const datas = l.filter((t) => t.done_at).map((t) => new Date(t.done_at as string));
    setSemTreino(diasSemTreinar(datas));
    if (juntarDiasTreino(uid, datas)) aoCarregar?.();
  }).catch(() => undefined); }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!profile) return null;
  const hoje = localDateKey();
  const falta = profile.evento ? faltamDias(profile.evento.data, hoje) : -1;
  const parado = emPausa(profile.pausa, hoje);
  const volta = voltaLeve(profile, hoje, semTreino);
  if (falta < 0 && !parado && !volta) return null;
  return (
    <div className="space-y-2" data-testid="momento">
      {falta >= 0 && <Link to="/ferramentas/minha-semana" className={`flex items-center gap-3 ${caixa}`}><b className="font-heading text-2xl text-primary-600">{falta}</b><span className="text-sm text-foreground-900">{falta === 0 ? `É hoje: ${profile.evento?.nome}!` : `dia${falta > 1 ? 's' : ''} para ${profile.evento?.nome}`}</span></Link>}
      {parado && <Link to="/ferramentas/minha-semana" className={`block ${caixa} text-sm text-foreground-900`}>⏸️ Você está em pausa até <b>{profile.pausa?.ate.split('-').reverse().slice(0, 2).join('/')}</b>. Já voltou? Toque aqui.</Link>}
      {volta && <div className={caixa}><p className="text-sm font-semibold text-foreground-950">Volta leve</p><p className="text-sm text-foreground-700">Nesta semana use uns 70% do peso de antes e faça 1 série a menos. O corpo recupera rápido.</p><Link to="/ferramentas/treinos-prontos?cat=Recome%C3%A7o" className="mt-1 inline-block py-1 text-sm font-semibold text-primary-700">Ver treino de recomeço</Link></div>}
    </div>
  );
}

// Uma vez por mês, depois do dia 20: nota de 0 a 10 para o coach melhorar antes de o aluno desistir.
export function NotaDoMes() {
  const [ver, setVer] = useState(false);
  const [nota, setNota] = useState<number | null>(null);
  const [texto, setTexto] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { chatApi<{ perguntar: boolean }>({ acao: 'satisfacao_ver' }).then((r) => setVer(r.perguntar)).catch(() => undefined); }, []);
  if (!ver) return null;
  const enviar = async () => { try { await chatApi({ acao: 'satisfacao_responder', nota, texto }); setMsg('Obrigado! O seu coach já recebeu.'); setTimeout(() => setVer(false), 2500); } catch (e) { setMsg((e as Error).message); } };
  return (
    <div className={caixa} data-testid="nota-do-mes">
      <p className="text-sm font-semibold text-foreground-950">De 0 a 10, como está o acompanhamento do seu coach?</p>
      <div className="mt-2 grid grid-cols-11 gap-1">{Array.from({ length: 11 }, (_, i) => <button key={i} type="button" aria-pressed={nota === i} onClick={() => setNota(i)} className={`rounded-lg py-2 text-sm font-semibold ${nota === i ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-800'}`}>{i}</button>)}</div>
      {nota != null && !msg && <><input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={400} placeholder="O que pode melhorar? (opcional)" aria-label="Comentário" className="mt-2 w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm" /><button type="button" onClick={() => void enviar()} className="mt-2 w-full rounded-xl bg-primary-500 py-2.5 text-sm font-semibold text-white">Enviar</button></>}
      {msg && <p role="status" className="mt-2 text-sm text-foreground-700">{msg}</p>}
    </div>
  );
}

const PASSOS = [
  { nome: 'Faça o seu primeiro treino', to: '/workout' }, { nome: 'Registre uma refeição', to: '/nutrition' }, { nome: 'Ligue os lembretes', to: '/avisos' },
  { nome: 'Anote peso e medidas', to: '/evolution?aba=avaliacoes' }, { nome: 'Tire a primeira foto da evolução', to: '/evolution?aba=fotos' },
  { nome: 'Importe ou monte a sua dieta', to: '/nutrition?aba=cardapio' }, { nome: 'Veja a sua semana inteira', to: '/ferramentas/minha-semana' },
];
// Primeira semana no app: uma tarefa por dia, a partir do dia do cadastro.
export function PrimeiraSemana() {
  const { user, profile } = useAuth();
  const chave = `bc_primeira_semana_${user?.id}`;
  const [feitos, setFeitos] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem(chave) || '[]'); } catch { return []; } });
  const inicio = profile?.created_at;
  if (!inicio || !profile?.onboarding) return null;
  const d = faltamDias(localDateKey(), inicio.slice(0, 10));
  if (d < 0 || d >= PASSOS.length || feitos.includes(d)) return null;
  const fechar = () => { const l = [...feitos, d]; setFeitos(l); try { localStorage.setItem(chave, JSON.stringify(l)); } catch { /* ok */ } };
  return (
    <div className={`flex items-center gap-2 ${caixa}`} data-testid="primeira-semana">
      <Link to={PASSOS[d].to} onClick={fechar} className="min-w-0 flex-1"><span className="block text-xs text-foreground-600">Primeira semana · dia {d + 1} de 7</span><span className="text-sm font-semibold text-foreground-950">{PASSOS[d].nome}</span></Link>
      <button type="button" onClick={fechar} className="rounded-lg border border-background-200 px-3 py-2 text-xs font-semibold text-foreground-700">Já fiz</button>
    </div>
  );
}
