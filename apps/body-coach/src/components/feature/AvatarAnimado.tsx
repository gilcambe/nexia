import { useEffect, useRef, useState } from 'react';
import type { CenaAtleta } from '@/lib/avatar/cena';
import { CORPOS, type Movimento } from '@/lib/avatar/movimentos';
import { usePersonagem } from '@/lib/avatar/usePersonagem';

const BASE = `${import.meta.env.BASE_URL}avatar3d/`;
/** Atleta 3D ao vivo, num lugar real em 360 graus. A pessoa gira com o dedo. Baixa só quando aparece; sem 3D no aparelho, fica a foto. */
export default function AvatarAnimado({ movimento, velocidade = 1, className = 'h-80', onTela, fixo, perto = false }: { perto?: boolean; movimento: Movimento; velocidade?: number; className?: string; onTela?: (c: HTMLCanvasElement | null) => void; fixo?: [number, number] }) {
  const { personagem: p } = usePersonagem(); const caixa = useRef<HTMLDivElement>(null); const cena = useRef<CenaAtleta | null>(null); const [estado, setEstado] = useState<'indo' | 'ok' | 'erro'>('indo'); const lugar = movimento === 'rua' && p.cena === 'academia' ? 'cidade' : p.cena; const agora = useRef({ movimento, lugar, velocidade }); agora.current = { movimento, lugar, velocidade };
  useEffect(() => {
    const el = caixa.current; if (!el) return undefined; let vivo = true; setEstado('indo'); const i = agora.current;
    void import('@/lib/avatar/cena').then(({ criarCena }) => (vivo ? criarCena(el, { base: BASE, sexo: p.sexo, movimento: i.movimento, cena: i.lugar, velocidade: i.velocidade, fixo }) : null)).then((c) => { if (!c) return; if (!vivo) { c.fechar(); return; } cena.current = c; const n = agora.current; c.velocidade(n.velocidade); void c.mudar(n.movimento).catch(() => undefined); void c.lugar(n.lugar).catch(() => undefined); setEstado('ok'); onTela?.(c.tela); }).catch(() => { if (vivo) setEstado('erro'); });
    return () => { vivo = false; cena.current?.fechar(); cena.current = null; onTela?.(null); };
  }, [p.sexo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void cena.current?.mudar(movimento).catch(() => undefined); }, [movimento]);
  useEffect(() => { void cena.current?.lugar(lugar).catch(() => undefined); }, [lugar]);
  useEffect(() => { cena.current?.velocidade(velocidade); }, [velocidade]);
  useEffect(() => { if (estado === 'ok') cena.current?.perto(perto); }, [perto]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#15171c] ${className}`} data-testid="avatar-animado" data-movimento={movimento} data-estado={estado}>
      <div ref={caixa} className="absolute inset-0" role="img" aria-label={`${p.nome} fazendo o exercício`} />
      {estado !== 'ok' && <img src={`${BASE}${CORPOS[p.sexo].foto}`} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      {estado === 'indo' && <span className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">Carregando o 3D…</span>}
      {estado === 'erro' && <span className="absolute right-2 top-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Foto: sem 3D aqui</span>}
    </div>
  );
}
