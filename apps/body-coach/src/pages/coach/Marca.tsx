import MeuUsuario from './components/MeuUsuario';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import { aplicarMarca, CORES, corCss, marcaGuardada, reduzirLogo, salvarMarca, verMarca, type Cor, type Profissao } from '@/lib/coach/profissionais';

// Marca do coach: nome, cor e logo aparecem no app de todos os alunos dele (e no dele). Grátis: é só o tema do app.
export const ESPECIALIDADES = ['Emagrecimento', 'Hipertrofia', 'Hyrox', 'Corrida', '60+', 'Gestante', 'Reabilitação', 'Luta', 'Funcional', 'Nutrição'];

export default function Marca() {
  const atual = marcaGuardada();
  const [nome, setNome] = useState(atual?.nome ?? '');
  const [cor, setCor] = useState<Cor>(atual?.cor ?? 'laranja');
  const [logo, setLogo] = useState(atual?.logo ?? '');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [bio, setBio] = useState('');
  const [whats, setWhats] = useState('');
  const [site, setSite] = useState('');
  // Encontre um personal: aparecer na busca do app (cidade e especialidades).
  const [cidade, setCidade] = useState('');
  const [esps, setEsps] = useState<string[]>([]);
  const [buscavel, setBuscavel] = useState(false);
  const [online, setOnline] = useState(false);
  const [profissao, setProfissao] = useState<Profissao>('personal');
  const [crn, setCrn] = useState('');
  const [codigo, setCodigo] = useState('');
  // Página de vendas: depoimentos escolhidos e o preço do acompanhamento mensal.
  const [depoimentos, setDepoimentos] = useState<{ nome: string; texto: string }[]>([]);
  const [mensalidade, setMensalidade] = useState('');
  useEffect(() => { verMarca().then((r) => { setBio(r.bio); setWhats(r.whats); setSite(r.site || ''); setCodigo(r.codigo); setCidade(r.cidade || ''); setEsps(r.especialidades || []); setBuscavel(!!r.buscavel); setOnline(!!r.atendeOnline); setProfissao(r.profissao ?? 'personal'); setCrn(r.crn ?? ''); setDepoimentos(r.depoimentos || []); setMensalidade(r.mensalidade ? String(r.mensalidade).replace('.', ',') : ''); }).catch(() => undefined); }, []);

  const escolherLogo = async (f: File | undefined) => {
    if (!f) return;
    setErro('');
    try { setLogo(await reduzirLogo(f)); } catch (e) { setErro((e as Error).message); }
  };
  const salvar = async () => {
    setOcupado(true); setErro(''); setOk('');
    try {
      const r = await salvarMarca({ nome: nome.trim(), cor, logo, bio: bio.trim(), whats, site: site.trim(), cidade: cidade.trim(), especialidades: esps, buscavel, atendeOnline: online, profissao, crn: crn.trim(), depoimentos: depoimentos.filter((d) => d.nome.trim() && d.texto.trim()), mensalidade: mensalidade ? Number(mensalidade.replace(',', '.')) : null });
      if (r.codigo) setCodigo(r.codigo);
      if (r.site !== undefined) setSite(r.site);
      aplicarMarca(r.marca);
      setOk('Marca salva! Os seus alunos veem na próxima vez que abrirem o app.');
    } catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };
  const voltarPadrao = async () => {
    setNome(''); setCor('laranja'); setLogo('');
    setOcupado(true); setErro(''); setOk('');
    try { await salvarMarca({ nome: '', cor: 'laranja', logo: '' }); aplicarMarca(null); setOk('Voltou para a marca NEXIA.'); }
    catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Link to="/coach/alunos" className="text-sm font-semibold text-primary-600"><i className="ri-arrow-left-line mr-1"></i>Meus alunos</Link>
      <header>
        <h1 className="font-heading text-2xl font-bold text-foreground-950">Minha marca</h1>
        <p className="mt-1 text-sm text-foreground-600">O app dos seus alunos fica com o seu nome, a sua cor e o seu logo.</p>
      </header>
      {ok && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm font-medium text-accent-800"><i className="ri-check-line mr-1"></i>{ok}</p>}
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}

      {/* Prévia do topo do app do aluno */}
      <div className="rounded-2xl border border-background-200 bg-background-50 p-4" data-testid="marca-previa">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-foreground-400">Como o aluno vê</p>
        <div className="flex items-center gap-2.5">
          {logo ? <img src={logo} alt="Logo escolhido" className="h-10 w-10 rounded-xl object-contain" /> : <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-10 w-10 rounded-xl" />}
          <div className="leading-none">
            <p className="font-heading font-bold text-foreground-950">{nome.trim() || 'Body Coach'}</p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.18em] text-foreground-400">{nome.trim() ? 'com Body Coach' : 'Seu treino, do seu jeito'}</p>
          </div>
        </div>
        <span className="mt-3 block rounded-xl px-4 py-2.5 text-center text-sm font-semibold text-white" style={{ background: corCss(cor) }}>Iniciar treino</span>
      </div>

      <Card padding="p-5">
        <MeuUsuario />
        <label className="block text-sm font-medium text-foreground-800" htmlFor="marca-nome">Nome da sua marca</label>
        <input id="marca-nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} placeholder="Ex.: Studio Lima" className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm outline-none focus:border-primary-300" />

        <p className="mt-4 text-sm font-medium text-foreground-800">Cor</p>
        <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Cor da marca">
          {CORES.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={cor === c.id} aria-label={c.nome} onClick={() => setCor(c.id)} className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-xs font-semibold ${cor === c.id ? 'border-foreground-900 text-foreground-950' : 'border-background-200 text-foreground-600'}`}>
              <span className="h-7 w-7 rounded-full" style={{ background: corCss(c.id) }}></span>{c.nome}
            </button>
          ))}
        </div>

        <p className="mt-4 text-sm font-medium text-foreground-800">Logo</p>
        <div className="mt-2 flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-background-200 px-3 py-2 text-sm font-semibold text-foreground-700">
            <i className="ri-image-add-line"></i>{logo ? 'Trocar logo' : 'Escolher logo'}
            <input type="file" accept="image/*" className="sr-only" data-testid="marca-logo" onChange={(e) => void escolherLogo(e.target.files?.[0])} />
          </label>
          {logo && <button type="button" onClick={() => setLogo('')} className="text-sm font-semibold text-red-600">Tirar logo</button>}
        </div>
        <p className="mt-1 text-xs text-foreground-500">Quadrado e com fundo transparente fica melhor. O app reduz sozinho.</p>

        <label className="mt-4 block text-sm font-medium text-foreground-800" htmlFor="marca-bio">Sua bio (aparece na sua página)</label>
        <textarea id="marca-bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} rows={3} placeholder="Ex.: Personal há 8 anos, especialista em emagrecimento." className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm outline-none focus:border-primary-300" />
        <label className="mt-4 block text-sm font-medium text-foreground-800" htmlFor="marca-whats">Seu WhatsApp</label>
        <input id="marca-whats" value={whats} onChange={(e) => setWhats(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={13} placeholder="DDD + número, ex.: 81999998888" className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm outline-none focus:border-primary-300" />
        <label className="mt-4 block text-sm font-medium text-foreground-800" htmlFor="marca-site">Seu site ou página pessoal</label>
        <input id="marca-site" value={site} onChange={(e) => setSite(e.target.value)} inputMode="url" autoCapitalize="none" maxLength={200} placeholder="https://seusite.com.br" className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm outline-none focus:border-primary-300" />
        <p className="mt-1 text-xs text-foreground-500">Aparece como botão na sua página do Body Coach e no app dos seus alunos.</p>
        {/^https:\/\/\S+\.\S+/.test(site.trim()) && <a href={`https://wa.me/?text=${encodeURIComponent(`Conheça o meu trabalho: ${site.trim()}`)}`} target="_blank" rel="noopener noreferrer" data-testid="divulgar-site" className="mt-2 block rounded-lg border border-background-200 px-3 py-2.5 text-center text-sm font-semibold text-foreground-800"><i className="ri-whatsapp-line mr-1"></i>Divulgar meu site no WhatsApp</a>}
        <div className="mt-4 rounded-xl border border-primary-500/30 bg-primary-500/10 p-3" data-testid="marca-busca">
          <label className="flex items-center justify-between gap-3 text-sm font-semibold text-foreground-900">Aparecer na busca do app
            <input type="checkbox" checked={buscavel} onChange={(e) => setBuscavel(e.target.checked)} className="h-5 w-5 accent-[#f97316]" />
          </label>
          <p className="text-xs text-foreground-600">Quem treina sozinho acha você pela cidade e pela especialidade. Aparecem nome, foto, bio e a sua página.</p>
          <label className="mt-2 block text-xs font-medium text-foreground-800" htmlFor="marca-profissao">Você é</label>
          <select id="marca-profissao" value={profissao} onChange={(e) => setProfissao(e.target.value as Profissao)} className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm">
            <option value="personal">Personal</option><option value="nutricionista">Nutricionista</option><option value="ambos">Personal e nutricionista</option>
          </select>
          {profissao !== 'personal' && <input value={crn} onChange={(e) => setCrn(e.target.value)} maxLength={20} placeholder="Seu CRN (ex.: CRN-3 12345)" aria-label="Seu CRN" className="mt-2 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm" />}
          <input value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Sua cidade (ex.: Recife)" className="mt-2 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm" />
          <div className="mt-2 flex flex-wrap gap-1.5">{ESPECIALIDADES.map((e) => <button key={e} type="button" onClick={() => setEsps((l) => (l.includes(e) ? l.filter((x) => x !== e) : [...l, e].slice(0, 6)))} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${esps.includes(e) ? 'bg-primary-500 text-background-50' : 'border border-background-200 text-foreground-600'}`}>{e}</button>)}</div>
          <label className="mt-2 flex items-center gap-2 text-xs text-foreground-700"><input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} className="accent-[#f97316]" />Atendo online (qualquer cidade)</label>
        </div>

        <div className="mt-4 rounded-xl border border-background-200 p-3" data-testid="marca-vitrine">
          <p className="text-sm font-semibold text-foreground-900">Sua página de vendas</p>
          <p className="text-xs text-foreground-600">Aparece na sua página pública (link da loja), junto com a bio e os programas.</p>
          <label className="mt-2 block text-xs font-medium text-foreground-800" htmlFor="marca-mensal">Acompanhamento mensal (R$, opcional)</label>
          <input id="marca-mensal" value={mensalidade} onChange={(e) => setMensalidade(e.target.value.replace(/[^\d,]/g, ''))} inputMode="decimal" placeholder="Ex.: 199,90" className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2.5 text-sm" />
          <p className="mt-3 text-xs font-medium text-foreground-800">Depoimentos de alunos (até 6, só com autorização deles)</p>
          {depoimentos.map((d, i) => (
            <div key={i} className="mt-2 rounded-lg bg-background-100 p-2">
              <div className="flex gap-2">
                <input value={d.nome} onChange={(e) => setDepoimentos((l) => l.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} maxLength={40} placeholder="Nome (ex.: Ana, 32 anos)" className="min-w-0 flex-1 rounded-lg border border-background-200 bg-background-50 px-2 py-1.5 text-sm" />
                <button type="button" onClick={() => setDepoimentos((l) => l.filter((_, j) => j !== i))} aria-label="Apagar depoimento" className="text-rose-600"><i className="ri-delete-bin-line"></i></button>
              </div>
              <textarea value={d.texto} onChange={(e) => setDepoimentos((l) => l.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))} maxLength={280} rows={2} placeholder="O que o aluno disse" className="mt-1 w-full rounded-lg border border-background-200 bg-background-50 px-2 py-1.5 text-sm" />
            </div>
          ))}
          {depoimentos.length < 6 && <button type="button" onClick={() => setDepoimentos((l) => [...l, { nome: '', texto: '' }])} className="mt-2 text-sm font-semibold text-primary-600"><i className="ri-add-line"></i> Adicionar depoimento</button>}
        </div>

        <button type="button" onClick={() => void salvar()} disabled={ocupado} className="mt-5 w-full rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-40" style={{ background: corCss(cor) }}>Salvar minha marca</button>
        {(atual || nome || logo || cor !== 'laranja') && <button type="button" onClick={() => void voltarPadrao()} disabled={ocupado} className="mt-2 w-full text-sm font-semibold text-foreground-500">Voltar para a marca padrão</button>}
      </Card>
      {codigo && <Link to={`/loja/${codigo}`} className="block text-center text-sm font-semibold text-primary-600"><i className="ri-external-link-line mr-1"></i>Ver minha página</Link>}
    </div>
  );
}
