import { Link } from 'react-router-dom';
import { usePersonagem } from '@/lib/avatar/usePersonagem';

/** Entrada para o atleta real, igual para todos: coach, aluno e quem treina sozinho (dono, 26/12/2026). */
export default function CartaoPersonagem({ texto = 'Seu atleta que treina junto com você' }: { texto?: string }) {
  const { personagem: p } = usePersonagem();
  const arq = p.sexo === 'f' ? 'kernex-f' : 'nexia-m';
  return (
    <Link to="/ferramentas/personagem" data-testid="home-personagem" className="relative flex h-28 items-center overflow-hidden rounded-[20px] bg-[#15171c] active:opacity-80">
      <video key={arq} src={`${import.meta.env.BASE_URL}avatar-real/${arq}.mp4`} autoPlay loop muted playsInline aria-hidden className="absolute inset-y-0 right-0 h-full w-3/5 object-cover object-[50%_12%]" />
      <span className="absolute inset-0 bg-gradient-to-r from-[#15171c] from-40% to-transparent"></span>
      <span className="relative max-w-[58%] px-4 text-[#ffffff]"><b className="block font-heading text-lg leading-tight">Treine com {p.nome}</b><span className="text-sm leading-snug opacity-90">{texto}</span></span>
    </Link>
  );
}
