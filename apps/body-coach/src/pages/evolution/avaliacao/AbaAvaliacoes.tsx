import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '@/components/base/Card';
import EstadoVazio from '@/components/base/EstadoVazio';
import { dataBr, type Avaliacao } from '@/lib/avaliacao/calculos';
import { apagarAvaliacao, salvarAvaliacao, type PerfilAvaliacao } from '@/lib/avaliacao/dados';
import { hojeIso } from '@/lib/avaliacao/importar';
import type { ItemSerie } from '@/lib/avaliacao/serie';
import type { ProgressEntry } from '@/hooks/useProgressData';
import AvaliacaoForm from './AvaliacaoForm';
import ImportarAvaliacao from './ImportarAvaliacao';
import { confirmar } from '../../../lib/dialogo';

export default function AbaAvaliacoes({
  uid,
  perfil,
  entries,
  serie,
  onMudou,
}: {
  uid: string | undefined;
  perfil: PerfilAvaliacao;
  entries: ProgressEntry[];
  serie: ItemSerie[];
  onMudou: () => void;
}) {
  const navigate = useNavigate();
  const [nova, setNova] = useState(false);
  const [editar, setEditar] = useState<ItemSerie | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const ultima = serie[serie.length - 1];
  const novaBase: Avaliacao = {
    data: hojeIso(),
    sexo: perfil.sexo,
    valores: {
      ...(perfil.altura ? { altura: perfil.altura } : {}),
      ...(perfil.idade ? { idade: perfil.idade } : {}),
    },
    fonte: 'Manual',
    protocolo: ultima?.av.protocolo ?? 'auto',
  };

  const salvar = async (av: Avaliacao, id?: number) => {
    if (!uid) return;
    setSalvando(true);
    setErro(null);
    try {
      const novoId = await salvarAvaliacao(uid, av, { existentes: entries, id });
      setNova(false);
      setEditar(null);
      setMsg(`Avaliação de ${dataBr(av.data)} salva.`);
      onMudou();
      if (id == null) navigate(`/evolution/relatorio/${novoId}`);
    } catch (e) {
      setErro(`Não consegui salvar: ${e instanceof Error ? e.message : 'erro'}`);
    } finally {
      setSalvando(false);
    }
  };

  const apagar = async (item: ItemSerie) => {
    if (!uid || !await confirmar(`Apagar a avaliação de ${dataBr(item.data)}? Não dá para desfazer.`)) return;
    try {
      await apagarAvaliacao(uid, item.id);
      setMsg('Avaliação apagada.');
      onMudou();
    } catch (e) {
      setErro(`Não consegui apagar: ${e instanceof Error ? e.message : 'erro'}`);
    }
  };

  return (
    <div className="tela tela-fim">
      <Card padding="p-3">
        <h2 className="font-heading text-base font-semibold text-foreground-950">Nova avaliação</h2>
        <p className="mb-2 text-xs text-foreground-600">Envie o arquivo e o app põe cada número no lugar, ou preencha à mão.</p>
        <ImportarAvaliacao uid={uid} perfil={perfil} existentes={entries} onSalvo={(m) => { setMsg(m); onMudou(); }} />
        {!nova ? (
          <button
            type="button"
            onClick={() => { setNova(true); setEditar(null); }}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-background-300 px-3 py-2 text-sm font-semibold text-foreground-800 hover:bg-background-100"
          >
            <i className="ri-edit-2-line"></i> Preencher à mão
          </button>
        ) : (
          <div className="mt-4 rounded-xl border border-background-200 p-3">
            <AvaliacaoForm inicial={novaBase} titulo="Avaliação manual" salvando={salvando} onCancelar={() => setNova(false)} onSalvar={(av) => void salvar(av)} />
          </div>
        )}
        {msg && (
          <div className="mt-3 rounded-lg bg-primary-100 px-3 py-2 text-sm text-primary-700" role="status">
            {msg}
            {!msg.includes('apagada') && <button type="button" data-testid="ver-graficos" onClick={() => navigate('/evolution?aba=graficos')} className="mt-2 block w-full rounded-lg bg-primary-500 py-2.5 font-semibold text-white">Ver meus gráficos</button>}
          </div>
        )}
        {erro && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      </Card>

      <Card padding="p-3" className="flex flex-col">
        <h2 className="mb-1.5 font-heading text-base font-semibold text-foreground-950">Histórico de avaliações</h2>
        {serie.length === 0 && <EstadoVazio icone="ri-file-list-3-line" texto="Nenhuma avaliação ainda. Importe o laudo ou preencha à mão aqui em cima." testId="avaliacoes-vazio" />}
        <ul className="space-y-2">
          {[...serie].reverse().map((item) => (
            <li key={item.id} className="rounded-xl border border-background-200 p-3">
              {editar?.id === item.id ? (
                <AvaliacaoForm inicial={item.av} titulo={`Editar ${dataBr(item.data)}`} salvando={salvando} onCancelar={() => setEditar(null)} onSalvar={(av) => void salvar(av, item.id)} />
              ) : (
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground-950">{dataBr(item.data)}</p>
                    <p className="truncate text-xs text-foreground-500">
                      {[item.m.peso != null && `${item.m.peso} kg`, item.res.gordura != null && `${item.res.gordura}% gordura`, item.av.fonte].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <button type="button" aria-label={`Relatório de ${dataBr(item.data)}`} onClick={() => navigate(`/evolution/relatorio/${item.id}`)} className="rounded-lg p-2 text-primary-600 hover:bg-primary-50">
                    <i className="ri-file-chart-line text-lg"></i>
                  </button>
                  <button type="button" aria-label={`Editar ${dataBr(item.data)}`} onClick={() => { setEditar(item); setNova(false); }} className="rounded-lg p-2 text-foreground-600 hover:bg-background-100">
                    <i className="ri-pencil-line text-lg"></i>
                  </button>
                  <button type="button" aria-label={`Apagar ${dataBr(item.data)}`} onClick={() => void apagar(item)} className="rounded-lg p-2 text-red-500 hover:bg-red-50">
                    <i className="ri-delete-bin-line text-lg"></i>
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
