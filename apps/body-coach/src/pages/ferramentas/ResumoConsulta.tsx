import { useEffect, useMemo, useState } from 'react';
import Card from '@/components/base/Card';
import Duvidas from '@/components/feature/Duvidas';
import { useAuth } from '@/components/feature/AuthContext';
import { avaliacaoDoRegistro } from '@/lib/avaliacao/dados';
import { nomeDaDieta } from '@/lib/cicloDieta';
import { mandarNoWhatsApp } from '@/lib/exportar/planos';
import { gerarPdf } from '@/lib/exportar/pdfSimples';
import { linhasDaConsulta } from '@/lib/ferramentas/consulta';
import { carregarTreinos } from '@/lib/ferramentas/useHistorico';
import { listUserDocs, localDateKey } from '@/lib/userData';
import { useProgressData } from '@/hooks/useProgressData';

// Resumo de 30 dias para levar à consulta: medidas, o que registrou de comida, treinos e as dúvidas anotadas.
export default function ResumoConsulta() {
  const { user, profile } = useAuth();
  const { entries } = useProgressData(user?.id);
  const [refeicoes, setRefeicoes] = useState<{ created_at?: string; calories?: number; protein?: number }[] | null>(null);
  const [treinos, setTreinos] = useState<string[] | null>(null);
  const uid = user?.id;
  useEffect(() => {
    if (!uid) return;
    listUserDocs<{ created_at?: string; calories?: number; protein?: number }>(uid, 'meals', 'created_at', 'desc').then(setRefeicoes).catch(() => setRefeicoes([]));
    carregarTreinos(uid).then((l) => setTreinos(l.map((t) => t.done_at ?? '').filter(Boolean) as string[])).catch(() => setTreinos([]));
  }, [uid]);
  const linhas = useMemo(() => (refeicoes && treinos ? linhasDaConsulta({
    desde: localDateKey(30), medidas: entries.map((e) => { const a = avaliacaoDoRegistro(e); return { data: a.data, ...a.valores }; }), refeicoes, treinos,
    dieta: profile?.plano_nutri ? nomeDaDieta(profile.plano_nutri) : '', metaKcal: profile?.plano_nutri?.totais?.kcal, duvidas: (profile?.duvidas ?? []).map((d) => d.texto),
  }) : null), [refeicoes, treinos, entries, profile]);
  if (!linhas) return <p className="text-sm text-foreground-500">Juntando os seus dados...</p>;
  const nome = profile?.full_name || 'Aluno';
  const mandar = () => mandarNoWhatsApp(gerarPdf('Resumo para a consulta', `${nome}  ·  últimos 30 dias`, linhas.map((l) => ({ texto: l.texto, negrito: l.titulo, antes: l.titulo ? 12 : 2 }))), 'Resumo para a consulta', `*Resumo de ${nome}: últimos 30 dias*\n${linhas.map((l) => (l.titulo ? `\n*${l.texto}*` : l.texto)).join('\n')}`);
  return (
    <div className="space-y-3" data-testid="resumo-consulta">
      <Card padding="p-3">{linhas.map((l, i) => (l.titulo ? <h2 key={i} className="mt-2 text-sm font-semibold text-foreground-950 first:mt-0">{l.texto}</h2> : <p key={i} className="text-sm text-foreground-700">{l.texto}</p>))}</Card>
      <Duvidas />
      <button type="button" onClick={() => void mandar()} className="w-full rounded-xl bg-primary-500 py-3 text-sm font-semibold text-background-50"><i className="ri-share-line mr-1"></i>Mandar em PDF</button>
      <p className="text-xs text-foreground-600">As fotos não vão junto. Para mandar fotos e avaliação completa, use o link seguro em Progresso.</p>
    </div>
  );
}
