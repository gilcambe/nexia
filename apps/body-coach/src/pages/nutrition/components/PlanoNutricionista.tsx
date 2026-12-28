import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { pegarRecebidos, veioCompartilhado } from '@/lib/recebido';
import { Link } from 'react-router-dom';
import { useAuth } from '@/components/feature/AuthContext';
import { useNutrition } from '@/components/feature/NutritionContext';
import { useSearchParams } from 'react-router-dom';
import { setUserDoc } from '@/lib/userData';
import { planoConfiavel, type PlanoAlimentar, type RefeicaoPlano } from '@/lib/planoAlimentar';
import { cicloVale, comecarHoje, hojeNoCiclo, MAX_DIETAS, nomeDaDieta, novaDieta, type CicloDieta } from '@/lib/cicloDieta';
import { identificar, quantidadeDoTexto, trocasDoNutri, equivalentes } from '@/lib/trocas';
import { useTrocasDoDia, type Troca } from '@/lib/useTrocasDoDia';
import type { TrocaFixa } from '@/components/feature/AuthContext';
import ExportarPlano from '@/components/feature/ExportarPlano';
import { perguntar } from '@/lib/coachAI';
import { planoDoJson } from '@/lib/dietaDoJson';
import { hojeDaDieta } from '@/lib/diaDieta';
import { doseEstranha } from '@/lib/doses';
import { soSuplementos, suplementosDaDieta } from '@/lib/suplementosDaDieta';
import SuplementosDoDia from './SuplementosDoDia';
import TrocaAlimento from './TrocaAlimento';
import RodizioDietas from './RodizioDietas';
import { confirmar } from '../../../lib/dialogo';

const minutos = (h: string | null) => (h ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5)) : null);
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

// Próxima refeição com horário a partir de agora (dá a volta no fim do dia).
function proxima(refeicoes: RefeicaoPlano[], agora = new Date()): number {
  const m = agora.getHours() * 60 + agora.getMinutes();
  const comHora = refeicoes.map((r, i) => ({ i, t: minutos(r.horario) })).filter((x) => x.t != null) as { i: number; t: number }[];
  if (!comHora.length) return -1;
  const depois = comHora.filter((x) => x.t >= m).sort((a, b) => a.t - b.t);
  return (depois[0] ?? comHora.sort((a, b) => a.t - b.t)[0]).i;
}

const refeicaoFeita = (r: RefeicaoPlano) => ({
  id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  name: `${r.nome} (plano)`,
  time: new Date().toTimeString().slice(0, 5),
  calories: Math.round(r.macros!.kcal), protein: r.macros!.proteina, carbs: r.macros!.carbo, fat: r.macros!.gordura, fiber: 0,
});
const comCalorias = (r: RefeicaoPlano) => !!r.macros && r.macros.kcal > 0;

type Trocas = {
  hoje: Record<string, Troca>;
  fixas: TrocaFixa[];
  definirHoje: (chave: string, t: Troca | null) => void;
  definirFixa: (chave: string, t: Troca | null) => void;
};

function Refeicao({ r, idx, prefixo, destaque, trocas }: { r: RefeicaoPlano; idx: number; prefixo: string; destaque: boolean; trocas: Trocas }) {
  const [aberta, setAberta] = useState(destaque);
  const [trocando, setTrocando] = useState<{ chave: string; nome: string; qtd: string } | null>(null);
  const [sempre, setSempre] = useState(false);
  const trocaDe = (chave: string): Troca | null => trocas.hoje[chave] ?? trocas.fixas.find((f) => f.chave === chave) ?? null;
  const base = trocando ? identificar(trocando.nome) : null;
  const qtdBase = trocando && base ? quantidadeDoTexto(trocando.qtd, base) : null;
  const { meals, addMeal } = useNutrition();
  const feita = meals.some((m) => m.name === `${r.nome} (plano)`);
  const registrar = () => r.macros && addMeal(refeicaoFeita(r));
  const extras = r.trocas.length + r.obs.length;
  return (
    <div className={`rounded-xl border p-3 ${destaque ? 'border-primary-300 bg-primary-50/60' : 'border-background-200'}`} data-testid="plano-refeicao">
      <div className="flex items-baseline gap-2">
        {r.horario && <span className="font-heading text-sm font-bold text-primary-600">{r.horario}</span>}
        <p className="text-sm font-semibold text-foreground-900">{r.nome}</p>
        {destaque && <span className="rounded-full bg-primary-500 px-2 py-0.5 text-xs font-semibold text-white">próxima</span>}
        {r.macros && r.macros.kcal > 0 && <span className="ml-auto shrink-0 text-xs text-foreground-500">{fmt(r.macros.kcal)} kcal</span>}
      </div>
      <ul className="mt-1.5 space-y-0.5 text-sm text-foreground-700">
        {r.itens.map((i, k) => {
          const chave = `${prefixo}${idx}|${k}|${i.nome}`;
          const t = trocaDe(chave);
          return (
            <li key={chave}>
              <button type="button" onClick={() => { setSempre(!!trocas.fixas.find((f) => f.chave === chave)); setTrocando({ chave, nome: i.nome, qtd: i.qtd }); }} className="flex w-full items-center justify-between gap-3 rounded-lg py-1 text-left active:bg-primary-50" data-testid="plano-item">
                <span>
                  {t ? t.nome : i.nome}
                  {t && <span className="ml-1 rounded-full bg-primary-100 px-1.5 py-0.5 text-xs font-semibold text-primary-700">trocado</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-right text-foreground-500">
                  {t ? t.porcao : i.qtd}
                  <i className="ri-arrow-left-right-line text-primary-500" aria-hidden="true"></i>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {trocando && (
        <TrocaAlimento
          item={{ nome: trocando.nome, porcao: trocando.qtd }}
          doNutri={trocasDoNutri(trocando.nome, r.trocas)}
          doApp={base && qtdBase ? equivalentes(base.id, qtdBase, { limite: 6 }) : []}
          trocado={!!trocaDe(trocando.chave)}
          onFechar={() => setTrocando(null)}
          onDesfazer={() => { trocas.definirHoje(trocando.chave, null); trocas.definirFixa(trocando.chave, null); setTrocando(null); }}
          onEscolher={(o) => {
            if (sempre) { trocas.definirFixa(trocando.chave, o); trocas.definirHoje(trocando.chave, null); }
            else { trocas.definirFixa(trocando.chave, null); trocas.definirHoje(trocando.chave, o); }
            setTrocando(null);
          }}
          extra={{ label: 'Usar esta troca todos os dias', marcado: sempre, onMudar: setSempre }}
        />
      )}
      {r.macros && r.macros.kcal > 0 && (
        <p className="mt-1 text-xs text-foreground-500">Proteína {fmt(r.macros.proteina)} g · Carbo {fmt(r.macros.carbo)} g · Gordura {fmt(r.macros.gordura)} g</p>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        {r.macros && r.macros.kcal > 0 && (
          <button type="button" onClick={registrar} disabled={feita} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${feita ? 'bg-green-100 text-green-700' : 'bg-primary-500 text-white'}`}>
            {feita ? '✓ Registrada hoje' : 'Comi esta refeição'}
          </button>
        )}
        {extras > 0 && (
          <button type="button" onClick={() => setAberta((a) => !a)} className="text-xs font-semibold text-primary-600">
            {aberta ? 'Esconder trocas e observações' : `Ver trocas e observações (${extras})`}
          </button>
        )}
      </div>
      {aberta && extras > 0 && (
        <div className="mt-1.5 space-y-1.5 text-xs text-foreground-600">
          {r.trocas.map((t) => (
            <p key={t.de}><span className="font-semibold text-foreground-800">Trocar {t.de} por:</span> {t.por.join(' ou ')}</p>
          ))}
          {r.obs.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-4">
              {r.obs.map((o) => <li key={o}>{o}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// Plano alimentar do nutricionista: o aluno importa o PDF e o app mostra as refeições do dia,
// destaca a próxima e usa as metas do plano no resumo de calorias e macros.
export default function PlanoNutricionista() {
  const { user, profile, refreshProfile } = useAuth();
  const plano = profile?.plano_nutri ?? null;
  const ref = useRef<HTMLInputElement>(null);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [verExtras, setVerExtras] = useState(false);
  const hojeDieta = hojeDaDieta(profile);
  const { trocas: hoje, definir: definirHoje } = useTrocasDoDia(user?.id, 'plano', hojeDieta);
  const fixas = profile?.trocas_plano ?? [];
  const definirFixa = (chave: string, t: Troca | null) => {
    if (!user) return;
    const atual = fixas.filter((f) => f.chave !== chave);
    if (!t && atual.length === fixas.length) return;
    const nova = t ? [...atual, { chave, nome: t.nome, porcao: t.porcao }] : atual;
    void setUserDoc(user.id, 'profile', 'main', { trocas_plano: nova }, true).then(refreshProfile);
  };

  const ciclo = cicloVale(plano, profile?.ciclo_dieta) ? profile?.ciclo_dieta ?? null : null;
  const somar = useRef(false); // importar mais uma dieta (rodízio) em vez de trocar tudo
  // Uma dieta: vale todo dia. Duas ou mais: viram rodízio, começando hoje pela primeira.
  const salvar = async (novos: PlanoAlimentar[]) => {
    if (!user) return;
    const ja = somar.current && plano ? (ciclo?.dietas ?? [novaDieta(plano)]) : [];
    // Mesma dieta importada de novo (mesmo título do nutricionista): atualiza no lugar, não repete.
    const trocada = new Map<string, PlanoAlimentar>();
    const dietas = ja.map((d) => {
      const n = d.plano.titulo ? novos.find((x) => x.titulo === d.plano.titulo) : undefined;
      if (!n) return d;
      trocada.set(d.plano.importado_em, n);
      return { ...d, plano: n };
    });
    dietas.push(...novos.filter((x) => ![...trocada.values()].includes(x)).map(novaDieta));
    dietas.splice(MAX_DIETAS);
    // O dia vale pela dieta nova: de madrugada, quem tem lanche às 5h ainda está no dia anterior.
    const dia = hojeDaDieta({ ciclo_dieta: { inicio: '', dietas } });
    const c: CicloDieta | null = dietas.length > 1 ? { inicio: (ja.length && ciclo?.inicio) || dia, dietas } : null;
    // Somando uma dieta, a de hoje não muda: quem quiser toca em "Começar hoje" na outra.
    const ativo = somar.current && plano ? trocada.get(plano.importado_em) ?? plano : c ? dietas[hojeNoCiclo(c, dia).indice].plano : dietas[0]?.plano ?? null;
    if (c && ativo) { const i = dietas.findIndex((d) => d.plano.importado_em === ativo.importado_em); if (i !== hojeNoCiclo(c, dia).indice) c.inicio = comecarHoje(c, i, dia).inicio; }
    await setUserDoc(user.id, 'profile', 'main', { plano_nutri: ativo, ciclo_dieta: c }, true);
    refreshProfile();
  };
  // Dose que parece digitada errada (ex.: melatonina em g): corrige em todas as dietas quando a pessoa confirma.
  const estranhas = plano ? [...new Map(plano.refeicoes.flatMap((r) => r.itens).map((i) => [i.nome, doseEstranha(i.nome)?.corrigido] as const).filter((x): x is readonly [string, string] => !!x[1]))] : [];
  const corrigirDose = async (de: string, para: string) => {
    if (!user || !plano) return;
    const troca = (p: PlanoAlimentar): PlanoAlimentar => ({ ...p, refeicoes: p.refeicoes.map((r) => ({ ...r, itens: r.itens.map((i) => (i.nome === de ? { ...i, nome: para } : i)) })) });
    await setUserDoc(user.id, 'profile', 'main', { plano_nutri: troca(plano), ...(ciclo ? { ciclo_dieta: { ...ciclo, dietas: ciclo.dietas.map((d) => ({ ...d, plano: troca(d.plano) })) } } : {}) }, true);
    refreshProfile();
  };
  // "Comi tudo hoje" e o botão "Comi" da notificação: registram as refeições que ainda faltam.
  const { meals, addMeal, loading: lendoRefeicoes } = useNutrition();
  const [params, setParams] = useSearchParams();
  const [aviso, setAviso] = useState('');
  const faltam = (plano?.refeicoes ?? []).filter((r) => comCalorias(r) && !meals.some((m) => m.name === `${r.nome} (plano)`));
  const comerTudo = async (l: RefeicaoPlano[]) => { for (const r of l) await addMeal(refeicaoFeita(r)); setAviso(l.length === 1 ? `${l[0].nome}: registrado.` : `${l.length} refeições registradas. Para corrigir, veja a aba Hoje.`); };
  const comi = params.get('comi');
  useEffect(() => {
    if (!comi || !plano || lendoRefeicoes) return;
    const horas = profile?.horarios_refeicoes ?? {};
    const l = faltam.filter((r) => (horas[r.nome] ?? r.horario) === comi);
    setParams((p) => { p.delete('comi'); return p; }, { replace: true });
    if (l.length) void comerTudo(l); else setAviso('Essa refeição já estava registrada.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comi, plano, lendoRefeicoes]);
  const remover = async () => {
    if (!user || !(await confirmar(ciclo ? 'Remover todas as dietas do rodízio?' : 'Remover o plano do nutricionista?'))) return;
    await setUserDoc(user.id, 'profile', 'main', { plano_nutri: null, ciclo_dieta: null }, true);
    refreshProfile();
  };
  const abrir = (mais: boolean) => { somar.current = mais; ref.current?.click(); };

  const escolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(e.target.files ?? []).slice(0, MAX_DIETAS);
    e.target.value = '';
    if (arquivos.length) await importar(arquivos);
  };
  const importar = async (arquivos: File[]) => {
    setErro(null);
    setLendo(true);
    try {
      const lidas: PlanoAlimentar[] = [];
      for (const f of arquivos) lidas.push(await ler(f));
      // Cada dieta precisa de uma marca só dela (a hora em que foi importada).
      const base = Date.now();
      await salvar(lidas.map((p, i) => ({ ...p, importado_em: new Date(base + i).toISOString() })));
    } catch {
      setErro('Não consegui ler a dieta deste arquivo. Tente uma foto mais nítida, o PDF original ou cole o texto.');
    } finally {
      setLendo(false);
    }
  };

  // Dieta que chegou por "Compartilhar" de outro app: importa sozinha. Quem já tem uma ganha o rodízio.
  const pronto = !!user && !!profile;
  useEffect(() => {
    if (!pronto || !veioCompartilhado()) return;
    void pegarRecebidos().then((l) => { if (l.length) { somar.current = !!plano && !plano.do_coach; void importar(l.slice(0, MAX_DIETAS)); } }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto]);

  // 1º: PDF dos sistemas de nutrição (leitura exata, sem IA). 2º: qualquer PDF ou foto, lida pela IA.
  const ler = async (f: File): Promise<PlanoAlimentar> => {
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
      const { lerPlanoPdf } = await import('@/lib/planoAlimentarPdf');
      const p = await lerPlanoPdf(f).catch(() => null);
      if (planoConfiavel(p)) return p;
    }
    const { textoDoArquivo } = await import('@/lib/avaliacao/lerArquivo');
    return pelaIA(await textoDoArquivo(f, () => undefined), f.name.replace(/\.[a-z0-9]+$/i, ''));
  };

  // Texto (do arquivo ou colado do WhatsApp) → IA monta as refeições, trocas e calorias.
  const pelaIA = async (texto: string, nome = 'Plano do nutricionista') => {
    if (texto.replace(/[^a-zA-ZÀ-ÿ]/g, '').length < 20) throw new Error('curto');
    const resposta = await perguntar('nutrologo', texto.slice(0, 12000), {}, undefined, undefined, 'dieta');
    const p = planoDoJson(resposta, nome);
    if (!p) throw new Error('vazio');
    return p;
  };
  const [colando, setColando] = useState(false);
  const [colado, setColado] = useState('');
  const usarColado = async () => {
    setErro(null); setLendo(true);
    try { somar.current = false; await salvar([await pelaIA(colado)]); setColando(false); setColado(''); }
    catch { setErro('Não encontrei refeições nesse texto. Confira se colou a dieta inteira.'); }
    finally { setLendo(false); }
  };
  const caixaColar = colando && (
    <div className="mt-2 space-y-2">
      <textarea value={colado} onChange={(e) => setColado(e.target.value)} rows={6} maxLength={12000} placeholder="Cole aqui a dieta (do WhatsApp, e-mail ou PDF)" aria-label="Texto da dieta"
        className="w-full rounded-xl border-2 border-background-200 bg-background-50 px-3 py-2 text-sm outline-none focus:border-primary-400" data-testid="dieta-colada" />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { setColando(false); setColado(''); }} className="rounded-lg border border-background-200 py-2 text-sm font-semibold text-foreground-700">Cancelar</button>
        <button type="button" onClick={() => void usarColado()} disabled={lendo || colado.trim().length < 20} className="rounded-lg bg-primary-500 py-2 text-sm font-semibold text-background-50 disabled:opacity-50" data-testid="usar-dieta-colada">{lendo ? 'Lendo…' : 'Montar meu plano'}</button>
      </div>
    </div>
  );

  const entrada = <input ref={ref} type="file" multiple className="hidden" onChange={escolher} data-testid="plano-arquivo" />;

  if (!plano) {
    return (
      <div className="rounded-2xl border border-dashed border-primary-300 bg-primary-50/40 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <i className="ri-file-list-3-line text-lg text-primary-500"></i>
          <h2 className="min-w-0 flex-1 font-heading text-sm font-bold text-foreground-950">Importe a sua dieta</h2>
          <button type="button" onClick={() => abrir(false)} disabled={lendo} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60" aria-label="Importar plano alimentar">
            <i className={lendo ? 'ri-loader-4-line animate-spin' : 'ri-upload-2-line'}></i>
            {lendo ? 'Lendo...' : 'Importar'}
          </button>
        </div>
        <p className="mt-1 text-xs text-foreground-600">PDF, foto do papel ou <button type="button" onClick={() => setColando(true)} className="font-semibold text-primary-600 underline" data-testid="colar-dieta">cole o texto</button>. Tem duas dietas em rodízio? Escolha os dois arquivos juntos.</p>
        {caixaColar}
        {erro && <p className="mt-1 text-xs text-red-600">{erro}</p>}
        {entrada}
      </div>
    );
  }

  const horarios = profile?.horarios_refeicoes ?? {};
  const prox = proxima(plano.refeicoes.map((r) => (soSuplementos(r) ? { ...r, horario: null } : horarios[r.nome] ? { ...r, horario: horarios[r.nome] } : r)));
  const t = plano.totais;
  return (
    <div className="rounded-2xl border border-background-200 bg-background-50 p-4" data-testid="plano-nutri">
      <div className="flex items-center gap-2">
        <i className="ri-file-list-3-line text-lg text-primary-500"></i>
        <h2 className="font-heading text-lg font-bold text-foreground-950">{plano.do_coach ? plano.arquivo : plano.titulo || ciclo ? nomeDaDieta(plano) : 'Plano do nutricionista'}</h2>
      </div>
      <p className="mt-0.5 text-xs text-foreground-500">{ciclo ? 'Dieta de hoje' : 'Todos os dias'} · {plano.do_coach ? 'enviado' : 'importado'} em {new Date(plano.importado_em).toLocaleDateString('pt-BR')} · toque em um alimento para trocar</p>
      <RodizioDietas />
      {estranhas.map(([de, para]) => (
        <div key={de} className="mt-3 rounded-xl border border-amber-400/60 bg-amber-400/10 p-3 text-sm text-foreground-900" data-testid="dose-estranha">
          <p><b>Confira a dose:</b> a dieta diz “{de}”. Em gramas parece erro de digitação; o comum é mg.</p>
          <button type="button" onClick={() => void corrigirDose(de, para)} className="mt-2 rounded-lg bg-primary-500 px-3 py-2 text-sm font-semibold text-white">Corrigir para “{para}”</button>
          <p className="mt-1 text-xs text-foreground-600">Na dúvida, pergunte a quem montou a dieta.</p>
        </div>
      ))}
      {t && t.kcal > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          {([['kcal', fmt(t.kcal)], ['Proteína', `${fmt(t.proteina)} g`], ['Carbo', `${fmt(t.carbo)} g`], ['Gordura', `${fmt(t.gordura)} g`]] as const).map(([l, v]) => (
            <div key={l} className="rounded-lg bg-background-100 px-1 py-2">
              <p className="font-heading text-sm font-bold text-foreground-950">{v}</p>
              <p className="text-xs text-foreground-500">{l}</p>
            </div>
          ))}
        </div>
      )}
      {aviso && <p role="status" className="mt-3 rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{aviso}</p>}
      {faltam.length > 1 && <button type="button" onClick={async () => { if (await confirmar(`Registrar as ${faltam.length} refeições que faltam hoje?`)) void comerTudo(faltam); }} data-testid="comi-tudo" className="mt-3 w-full rounded-xl bg-primary-500 py-2.5 text-sm font-semibold text-white">Comi tudo certo hoje</button>}
      {user && <SuplementosDoDia uid={user.id} dia={hojeDieta} lista={suplementosDaDieta(plano)} />}
      <div className="mt-3 space-y-2">
        {plano.refeicoes.map((r, i) => !soSuplementos(r) && <Refeicao key={`${r.nome}-${i}`} r={horarios[r.nome] ? { ...r, horario: horarios[r.nome] } : r} idx={i} prefixo={ciclo ? `${plano.importado_em}|` : ''} destaque={i === prox} trocas={{ hoje, fixas, definirHoje, definirFixa }} />)}
      </div>
      {plano.extras.length > 0 && (
        <div className="mt-3">
          <button type="button" onClick={() => setVerExtras((v) => !v)} className="text-xs font-semibold text-primary-600">
            {verExtras ? 'Esconder' : 'Ver'} {plano.extras.map((e) => e.titulo.toLowerCase()).join(', ')}
          </button>
          {verExtras && plano.extras.map((e) => (
            <div key={e.titulo} className="mt-2">
              <p className="text-sm font-semibold text-foreground-900">{e.titulo}</p>
              <p className="whitespace-pre-line text-xs text-foreground-600">{e.texto.join('\n')}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2 border-t border-background-200 pt-3">
        {!plano.do_coach && (ciclo?.dietas.length ?? 1) < MAX_DIETAS && (
          <button type="button" onClick={() => abrir(true)} disabled={lendo} className="rounded-lg bg-primary-100 px-3 py-1.5 text-xs font-semibold text-primary-700" data-testid="mais-uma-dieta">+ Outra dieta (rodízio)</button>
        )}
        <button type="button" onClick={() => abrir(false)} disabled={lendo} className="rounded-lg bg-background-100 px-3 py-1.5 text-xs font-semibold text-foreground-700">
          {lendo ? 'Lendo...' : 'Trocar plano'}
        </button>
        <button type="button" onClick={() => setColando(true)} disabled={lendo} className="rounded-lg bg-background-100 px-3 py-1.5 text-xs font-semibold text-foreground-700">Colar texto</button>
        <button type="button" onClick={() => void remover()} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-foreground-500">
          Remover
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm font-semibold text-foreground-800">
        <Link to="/ferramentas/lista-compras" className="rounded-xl border border-background-200 px-2 py-2.5"><i className="ri-shopping-basket-line mr-1"></i>Compras</Link>
        <Link to="/ferramentas/marmitas" className="rounded-xl border border-background-200 px-2 py-2.5"><i className="ri-restaurant-2-line mr-1"></i>Marmitas</Link>
      </div>
      <div className="mt-3"><ExportarPlano plano={plano} aluno={profile?.full_name || undefined} coach={plano.do_coach ? plano.arquivo.replace(/^Plano de /, '') : undefined} /></div>
      {caixaColar}
      {erro && <p className="mt-2 text-sm text-red-600">{erro}</p>}
      {entrada}
    </div>
  );
}
