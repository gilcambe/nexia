import { useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import { APPS_TELA, IDEIAS } from '@/lib/entretenimento';
import { APPS_MUSICA, buscaTreino, ESTILOS } from '@/lib/musica';

const botao = 'flex flex-col items-center gap-1 rounded-2xl border border-background-200 bg-background-50 px-1 py-3 text-center active:opacity-70';
// Entretenimento (25/12/2026): TV, filmes, séries e música num lugar só. Cada serviço abre no app dele, com a conta da pessoa.
export default function Entretenimento() {
  const [q, setQ] = useState(''); const [estilo, setEstilo] = useState<string>('Academia');
  return (
    <div className="space-y-3" data-testid="entretenimento">
      <Link to="/ferramentas/tv" className="flex items-center gap-3 rounded-2xl bg-[#111318] p-4 text-white"><i className="ri-tv-2-line text-3xl text-[#fb923c]"></i><span className="flex-1"><b className="block text-base">TV e filmes grátis</b><span className="text-sm text-white/75">Assista aqui dentro, até em janela pequena durante o treino</span></span><i className="ri-arrow-right-s-line text-xl"></i></Link>
      <Card padding="p-4">
        <h2 className="font-heading text-base font-bold text-foreground-950">Filmes e séries</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="O que você quer ver? (opcional)" aria-label="Nome do filme ou série" className="mt-2 w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-sm text-foreground-900" />
        <div className="mt-3 grid grid-cols-3 gap-2">{APPS_TELA.filter((a) => a.id !== 'podcast').map((a) => <a key={a.id} href={q.trim() ? a.busca(q.trim()) : a.inicio} target="_blank" rel="noopener noreferrer" className={botao}><i className={`${a.icone} text-2xl`} style={{ color: a.cor }}></i><span className="text-xs font-semibold text-foreground-900">{a.nome}</span></a>)}</div>
      </Card>
      <Card padding="p-4">
        <h2 className="font-heading text-base font-bold text-foreground-950">Música e podcast</h2>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{ESTILOS.map((e) => <button key={e} type="button" aria-pressed={estilo === e} onClick={() => setEstilo(e)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${estilo === e ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-700'}`}>{e}</button>)}</div>
        <div className="mt-3 grid grid-cols-3 gap-2">{APPS_MUSICA.map((a) => <a key={a.id} href={buscaTreino(a.id, estilo)} target="_blank" rel="noopener noreferrer" className={botao}><i className={`${a.icone} text-2xl`} style={{ color: a.cor }}></i><span className="text-xs font-semibold text-foreground-900">{a.nome}</span></a>)}{APPS_TELA.filter((a) => a.id === 'podcast').map((a) => <a key={a.id} href={a.inicio} target="_blank" rel="noopener noreferrer" className={botao}><i className={`${a.icone} text-2xl`} style={{ color: a.cor }}></i><span className="text-xs font-semibold text-foreground-900">{a.nome}</span></a>)}</div>
      </Card>
      <Card padding="p-4"><h2 className="font-heading text-base font-bold text-foreground-950">Ideias para o cardio</h2><ul className="mt-1 divide-y divide-background-200">{IDEIAS.map((i) => <li key={i.id}><a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(i.busca)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-2.5"><i className={`${i.icone} text-lg text-primary-600`}></i><span className="flex-1 text-sm font-medium text-foreground-900">{i.titulo}<span className="block text-xs font-normal text-foreground-600">{i.sub}</span></span></a></li>)}</ul></Card>
      <p className="text-xs text-foreground-600">Netflix, Prime Video, Spotify e os outros abrem no app deles, com a sua conta. Por regra deles, não tocam dentro de outro aplicativo.</p>
    </div>
  );
}
