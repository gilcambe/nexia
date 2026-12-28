import { useNavigate } from 'react-router-dom';
import { resumoPainel } from '../lib/dados.js';
import { dinheiro, MESES } from '../lib/formato.js';
import { useLoja } from '../lib/usar';

export default function Painel() {
  useLoja();
  const nav = useNavigate();
  const linhas = resumoPainel();
  const mes = MESES[new Date().getMonth()];
  const totalImposto = linhas.reduce((s, l) => s + l.rel.impostoEstimado, 0);
  const pendentes = linhas.length; // demo: "documentos a revisar"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-tinta">Início</h1>
        <p className="text-slate-500">Suas empresas em {mes}. A IA já organizou o que dava.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Cartao titulo="Empresas" valor={String(linhas.length)} />
        <Cartao titulo="Documentos a revisar" valor={String(pendentes)} destaque />
        <Cartao titulo="Imposto estimado (mês)" valor={dinheiro(totalImposto)} />
      </div>

      <section>
        <h2 className="text-sm font-semibold text-slate-500 mb-2">Empresas-clientes</h2>
        <div className="space-y-2">
          {linhas.length === 0 && (
            <p className="text-slate-500 text-sm">Nenhuma empresa ainda. Cadastre em “Empresas”.</p>
          )}
          {linhas.map(({ empresa, rel }) => (
            <button
              key={empresa.id}
              onClick={() => nav(`/empresa/${empresa.id}`)}
              className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-kernexAzul transition flex items-center justify-between"
            >
              <div>
                <div className="font-semibold text-tinta">{empresa.nome}</div>
                <div className="text-xs text-slate-500">
                  {empresa.regime === 'presumido' ? 'Lucro Presumido' : 'Simples Nacional'} · {empresa.responsavel || 'sem responsável'}
                </div>
              </div>
              <div className="text-right">
                <div className={'font-bold ' + (rel.resultado >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                  {dinheiro(rel.resultado)}
                </div>
                <div className="text-xs text-slate-400">resultado do mês</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Cartao({ titulo, valor, destaque }: { titulo: string; valor: string; destaque?: boolean }) {
  return (
    <div className={'rounded-2xl border p-4 ' + (destaque ? 'border-kernexAzul bg-blue-50' : 'border-slate-200 bg-white')}>
      <div className="text-xs text-slate-500">{titulo}</div>
      <div className="text-xl font-extrabold text-tinta mt-1">{valor}</div>
    </div>
  );
}
