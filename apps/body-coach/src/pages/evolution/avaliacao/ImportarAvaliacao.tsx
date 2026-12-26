import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { pegarRecebidos, veioCompartilhado } from '@/lib/recebido';
import { CAMPO_POR_KEY, CAMPOS } from '@/lib/avaliacao/campos';
import { calcular, dataBr, type Avaliacao } from '@/lib/avaliacao/calculos';
import { completar, salvarAvaliacao, avaliacaoDoRegistro, type PerfilAvaliacao } from '@/lib/avaliacao/dados';
import { lerArquivos } from '@/lib/avaliacao/lerArquivo';
import { setUserDoc } from '@/lib/userData';
import type { ProgressEntry } from '@/hooks/useProgressData';
import AvaliacaoForm from './AvaliacaoForm';

// Envia o PDF da balança, o relatório do nutricionista (página salva), uma planilha ou a foto
// de um laudo: o app lê, mostra o que achou em cada campo e salva no histórico certo (pela data).
export default function ImportarAvaliacao({
  uid,
  perfil,
  existentes,
  onSalvo,
}: {
  uid: string | undefined;
  perfil: PerfilAvaliacao;
  existentes: ProgressEntry[];
  onSalvo: (msg: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [lendo, setLendo] = useState<string | null>(null);
  const [lista, setLista] = useState<Avaliacao[]>([]);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [avisos, setAvisos] = useState<string[]>([]);
  const [formato, setFormato] = useState('');
  const [editando, setEditando] = useState<number | null>(null);
  const [corrigir, setCorrigir] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const datasExistentes = new Set(existentes.map((e) => avaliacaoDoRegistro(e).data));

  const escolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (arquivos.length) await importar(arquivos);
  };
  const importar = async (arquivos: File[]) => {
    setErro(null);
    setLista([]);
    setLendo('Lendo o arquivo...');
    try {
      const r = await lerArquivos(arquivos, setLendo);
      // Idade e sexo que vieram num dos laudos valem para as outras datas (a conta da gordura depende deles).
      const comIdade = r.avaliacoes.find((a) => a.valores.idade != null)?.valores.idade;
      const base = { ...perfil, idade: comIdade ?? perfil.idade, sexo: r.avaliacoes.find((a) => a.sexo)?.sexo ?? perfil.sexo };
      const avs = r.avaliacoes.map((a) => completar(a, base));
      setLista(avs);
      setMarcadas(new Set(avs.map((_, i) => i)));
      setAvisos(r.avisos);
      setFormato(r.formato);
      setEditando(avs.length === 1 ? 0 : null);
      setCorrigir(avs.length === 1 && !avs[0].sexo);
      if (!avs.length) setErro('Não encontrei medidas nesse arquivo. Tente o PDF original da balança, a página do relatório salva no celular (.mht) ou uma foto bem nítida do laudo.');
    } catch (err) {
      setErro(`Não consegui ler o arquivo: ${err instanceof Error ? err.message : 'erro'}`);
    } finally {
      setLendo(null);
    }
  };

  // Laudo que chegou por "Compartilhar" de outro app.
  useEffect(() => {
    if (uid && veioCompartilhado()) void pegarRecebidos().then((l) => { if (l.length) void importar(l); }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  const salvar = async (quais: Avaliacao[]) => {
    if (!uid) return;
    setSalvando(true);
    setErro(null);
    try {
      for (const av of quais) await salvarAvaliacao(uid, av, { existentes });
      const sexo = quais.find((a) => a.sexo)?.sexo;
      if (sexo && !perfil.sexo) void setUserDoc(uid, 'profile', 'main', { sexo }, true).catch(() => {});
      setLista([]);
      setEditando(null);
      onSalvo(quais.length === 1 ? `Avaliação de ${dataBr(quais[0].data)} salva.` : `${quais.length} avaliações salvas no seu histórico.`);
    } catch (err) {
      setErro(`Não consegui salvar: ${err instanceof Error ? err.message : 'erro'}`);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        disabled={!!lendo}
        className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-primary-300 bg-primary-50/50 px-3 py-2 text-left transition hover:bg-primary-50 disabled:opacity-60"
      >
        <i className={`${lendo ? 'ri-loader-4-line animate-spin' : 'ri-file-upload-line'} text-2xl text-primary-600`}></i>
        <span>
          <span className="block text-sm font-semibold text-foreground-950">{lendo ?? 'Importar avaliação'}</span>
          <span className="block text-xs text-foreground-600">
            PDF da balança, relatório do nutricionista, planilha ou foto do laudo.
          </span>
        </span>
      </button>
      <input ref={ref} type="file" multiple className="hidden" onChange={escolher} data-testid="importar-arquivo" />

      {erro && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      {avisos.map((a) => <p key={a} className="mt-2 rounded-lg bg-secondary-50 px-3 py-2 text-xs text-secondary-800">{a}</p>)}

      {lista.length === 1 && editando === 0 && !corrigir && (
        <div className="mt-4 rounded-xl border border-primary-200 p-3" data-testid="laudo-lido">
          <p className="text-sm font-semibold text-foreground-950">Li o seu laudo de {dataBr(lista[0].data)}</p>
          <dl className="mt-2 divide-y divide-background-200 text-sm">
            {CAMPOS.filter((c) => lista[0].valores[c.key] != null).map((c) => (
              <div key={c.key} className="flex justify-between gap-3 py-1.5"><dt className="text-foreground-700">{c.label}</dt><dd className="font-semibold text-foreground-950">{lista[0].valores[c.key].toLocaleString('pt-BR')} {c.unidade}</dd></div>
            ))}
          </dl>
          {!!lista[0].segmental && <p className="mt-1 text-xs text-foreground-600">Músculo e gordura de cada braço, perna e tronco também foram lidos.</p>}
          <div className="sticky bottom-24 mt-3 grid grid-cols-2 gap-2 rounded-lg bg-background-50 text-sm font-semibold">
            <button type="button" onClick={() => setCorrigir(true)} className="rounded-lg border border-background-300 py-2.5 text-foreground-700">Corrigir números</button>
            <button type="button" disabled={salvando} onClick={() => void salvar([lista[0]])} className="rounded-lg bg-primary-500 py-2.5 text-background-50 disabled:opacity-50 dark:text-foreground-950">{salvando ? 'Salvando...' : 'Salvar avaliação'}</button>
          </div>
        </div>
      )}

      {lista.length > 0 && editando != null && (lista.length > 1 || corrigir) && (
        <div className="mt-4 rounded-xl border border-primary-200 p-3">
          <p className="mb-3 text-xs text-foreground-600">
            Li <b>{formato}</b>. Confira os campos (dá para corrigir qualquer número) e salve.
          </p>
          <AvaliacaoForm
            key={editando}
            inicial={lista[editando]}
            salvando={salvando}
            onCancelar={() => (lista.length === 1 ? setLista([]) : setEditando(null))}
            onSalvar={(av) => {
              if (lista.length === 1) void salvar([av]);
              else {
                setLista((l) => l.map((x, i) => (i === editando ? av : x)));
                setEditando(null);
              }
            }}
          />
        </div>
      )}

      {lista.length > 1 && editando == null && (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-foreground-700">
            Encontrei <b>{lista.length} avaliações</b> em {formato}. Marque as que quer guardar:
          </p>
          {lista.map((av, i) => {
            const r = calcular(av);
            const qtd = Object.keys(av.valores).filter((k) => CAMPO_POR_KEY[k] && !k.endsWith('_laudo')).length;
            return (
              <div key={av.data} className="flex items-center gap-3 rounded-xl border border-background-200 p-3">
                <input
                  type="checkbox"
                  aria-label={`Guardar avaliação de ${dataBr(av.data)}`}
                  checked={marcadas.has(i)}
                  onChange={() => setMarcadas((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; })}
                  className="h-5 w-5 accent-primary-500"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground-950">
                    {dataBr(av.data)}
                    {datasExistentes.has(av.data) && <span className="ml-2 rounded-full bg-background-100 px-2 py-0.5 text-xs font-medium text-foreground-600">junta com a que já existe</span>}
                  </p>
                  <p className="truncate text-xs text-foreground-500">
                    {qtd} medidas · {av.valores.peso ? `${av.valores.peso} kg` : 'sem peso'}{r.gordura != null ? ` · ${r.gordura}% gordura` : ''}
                  </p>
                </div>
                <button type="button" onClick={() => setEditando(i)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary-600 hover:bg-primary-50">
                  Conferir
                </button>
              </div>
            );
          })}
          <button
            type="button"
            disabled={salvando || marcadas.size === 0}
            onClick={() => void salvar(lista.filter((_, i) => marcadas.has(i)))}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50 disabled:opacity-50 dark:text-foreground-950"
          >
            <i className={salvando ? 'ri-loader-4-line animate-spin' : 'ri-save-line'}></i>
            {salvando ? 'Salvando...' : `Salvar ${marcadas.size} avaliações`}
          </button>
        </div>
      )}
    </div>
  );
}
