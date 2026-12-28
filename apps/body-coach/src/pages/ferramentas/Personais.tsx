import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import EscolherHorario from '@/components/feature/EscolherHorario';
import { useAuth } from '@/components/feature/AuthContext';
import { nomeCompleto } from '@/lib/nome';
import { reais } from '@/lib/ferramentas/pix';
import { buscarPersonais, cancelarPedido, pedirPersonal, type MeuPedido, type Personal } from '@/lib/turma';

const ESPS = ['Emagrecimento', 'Hipertrofia', 'Hyrox', 'Corrida', '60+', 'Gestante', 'Reabilitação', 'Luta', 'Funcional'];
const ESPS_NUTRI = ['Emagrecimento', 'Hipertrofia', 'Corrida', '60+', 'Gestante'];

// Encontre um personal: a lista já abre pronta; a pessoa busca por nome, @usuário ou cidade, pede para treinar
// e o coach aceita. Só aparece quem escolheu aparecer.
export default function Personais({ nutri = false }: { nutri?: boolean }) {
  const { user, profile } = useAuth();
  const [texto, setTexto] = useState('');
  const [esp, setEsp] = useState('');
  const [lista, setLista] = useState<Personal[] | null>(null);
  const [tem, setTem] = useState(false);
  const [pedido, setPedido] = useState<MeuPedido | null>(null);
  const [pedindo, setPedindo] = useState('');
  const [experimental, setExperimental] = useState('');
  const [recado, setRecado] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const buscar = useCallback(async (t: string, e: string) => {
    setOcupado(true); setErro('');
    try { const r = await buscarPersonais(t.trim(), e, nutri); setLista(r.personais); setTem(r.temPersonal); setPedido(r.pedido); } catch (x) { setErro((x as Error).message); } finally { setOcupado(false); }
  }, [nutri]);
  useEffect(() => { void buscar('', ''); }, [buscar]);
  const pedir = async (p: Personal) => {
    setOcupado(true); setErro('');
    try { setPedido((await pedirPersonal(p.codigo, recado, nomeCompleto(profile, user, 'Aluno'), nutri)).pedido); setPedindo(''); setRecado(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (x) { setErro((x as Error).message); } finally { setOcupado(false); }
  };
  const cancelar = async () => { setErro(''); try { await cancelarPedido(nutri); setPedido(null); } catch (x) { setErro((x as Error).message); } };
  return (
    <div className="space-y-3" data-testid="personais">
      <div className="rounded-[24px] bg-gradient-to-br from-[#0ea5e9] to-[#1e3a8a] p-5 text-white">
        <p className="font-heading text-2xl font-extrabold leading-tight">{nutri ? 'Escolha o seu nutricionista' : 'Escolha o seu personal'}</p>
        <p className="mt-1 text-sm text-white/85">{nutri ? 'Ele monta a sua dieta e acompanha a sua alimentação aqui no app. Se você já tem personal, continua com ele.' : 'Ele monta o seu treino e acompanha a sua evolução aqui no app.'}</p>
      </div>
      {pedido && (
        <div className="rounded-2xl border border-primary-300 bg-primary-50 p-3 text-sm text-foreground-900" data-testid="pedido-enviado">
          <p>⏳ Pedido enviado para <b>{pedido.nome}</b>. Você recebe um aviso quando houver resposta.</p>
          <button type="button" onClick={() => void cancelar()} className="mt-2 text-sm font-semibold text-primary-700">Cancelar pedido</button>
        </div>
      )}
      <Card>
        <form onSubmit={(e) => { e.preventDefault(); void buscar(texto, esp); }} className="flex gap-2">
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nome, @usuário ou cidade" aria-label={nutri ? 'Buscar nutricionista' : 'Buscar personal'} autoCapitalize="none" className="min-w-0 flex-1 rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm" />
          <button type="submit" className="rounded-xl bg-primary-500 px-4 text-sm font-bold text-background-50" disabled={ocupado}>{ocupado ? '…' : 'Buscar'}</button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">{(nutri ? ESPS_NUTRI : ESPS).map((e) => <button key={e} type="button" onClick={() => { const n = esp === e ? '' : e; setEsp(n); void buscar(texto, n); }} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${esp === e ? 'bg-primary-500 text-background-50' : 'border border-background-200 text-foreground-700'}`}>{e}</button>)}</div>
      </Card>
      {erro && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
      {lista && lista.length === 0 && <p className="py-4 text-center text-sm text-foreground-500">{texto || esp ? 'Ninguém nessa busca. Tente só o primeiro nome ou limpe os filtros.' : nutri ? 'Ainda não há nutricionista na busca. O seu usa o app? Peça o código dele e coloque em Equipe.' : 'Nenhum personal disponível ainda.'}</p>}
      {lista?.map((p) => (
        <Card key={p.codigo}>
          <div data-testid="personal">
            <div className="flex items-start gap-3">
              {p.foto ? <img src={p.foto} alt={p.nome} className="h-14 w-14 rounded-2xl object-cover" /> : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-500/15 text-xl font-bold text-primary-500">{p.nome.slice(0, 1)}</span>}
              <div className="min-w-0 flex-1">
                <p className="font-heading text-base font-bold text-foreground-950">{p.nome}</p>
                <p className="text-xs text-foreground-500">{[p.usuario && `@${p.usuario}`, p.cidade, p.online && 'atende online'].filter(Boolean).join(' · ')}</p>
                {p.crn && <p className="text-xs font-semibold text-foreground-700">{p.crn} <span className="font-normal text-foreground-500">(informado pelo profissional)</span></p>}
                <div className="mt-1 flex flex-wrap gap-1">{p.especialidades.map((e) => <span key={e} className="rounded-full bg-background-100 px-2 py-0.5 text-[11px] font-semibold text-foreground-700">{e}</span>)}</div>
              </div>
              {p.mensalidade ? <p className="shrink-0 text-right text-sm font-bold text-foreground-950">{reais(p.mensalidade)}<span className="block text-[11px] font-medium text-foreground-500">por mês</span></p> : null}
            </div>
            {p.bio && <p className="mt-2 text-sm text-foreground-700">{p.bio}</p>}
            {p.experimental && !tem && (experimental === p.codigo
              ? <div className="mt-3"><p className="mb-1 text-sm font-semibold text-foreground-900">Escolha o horário da aula experimental</p><EscolherHorario codigo={p.codigo} nome={nomeCompleto(profile, user, 'Aluno')} /></div>
              : <button type="button" onClick={() => setExperimental(p.codigo)} className="mt-3 w-full rounded-xl border border-primary-300 py-2.5 text-sm font-bold text-primary-700">Marcar aula experimental</button>)}
            {pedindo === p.codigo ? (
              <div className="mt-3 space-y-2">
                <textarea value={recado} onChange={(e) => setRecado(e.target.value)} maxLength={200} rows={2} placeholder="Conte o seu objetivo (opcional)" className="w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm" />
                <div className="grid grid-cols-2 gap-2 text-sm font-bold">
                  <button type="button" disabled={ocupado} onClick={() => void pedir(p)} className="rounded-xl bg-primary-500 py-2.5 text-background-50 disabled:opacity-50">Enviar pedido</button>
                  <button type="button" onClick={() => setPedindo('')} className="rounded-xl border border-background-200 py-2.5 text-foreground-700">Cancelar</button>
                </div>
              </div>
            ) : (
              <div className={`mt-3 grid gap-2 text-center text-sm font-bold ${tem || pedido ? '' : 'grid-cols-2'}`}>
                {!tem && !pedido && <button type="button" onClick={() => setPedindo(p.codigo)} className="rounded-xl bg-primary-500 py-2.5 text-background-50">{nutri ? 'Quero me consultar' : 'Quero treinar'}</button>}
                <Link to={`/loja/${p.codigo}?de=busca`} className="rounded-xl border border-background-200 py-2.5 text-foreground-800">Ver página</Link>
              </div>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
