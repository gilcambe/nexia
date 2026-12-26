import { Link } from 'react-router-dom';

// O que não está na barra de baixo, por assunto e todos do mesmo jeito (antes eram botões soltos no fim da tela).
const ITENS = [
  { to: '/ferramentas/treinos-prontos', nome: 'Treinos prontos', icone: 'ri-boxing-line', fundo: 'bg-[#ea580c]' },
  { to: '/ferramentas?aba=cardio', nome: 'Cardio', icone: 'ri-run-line', fundo: 'bg-[#dc2626]' },
  { to: '/ferramentas?aba=saude', nome: 'Saúde', icone: 'ri-heart-pulse-line', fundo: 'bg-[#e11d48]' },
  { to: '/ferramentas?aba=jogos', nome: 'Jogos', icone: 'ri-gamepad-line', fundo: 'bg-[#b45309]' },
  { to: '/ferramentas/entretenimento', nome: 'TV e música', icone: 'ri-tv-2-line', fundo: 'bg-[#2563eb]', id: 'home-tv' },
  { to: '/ferramentas/loja', nome: 'Loja', icone: 'ri-shopping-bag-3-fill', fundo: 'bg-gradient-to-r from-[#ff8a00] to-[#e5246b]', id: 'home-loja' },
  { to: '/ferramentas/convidar', nome: 'Convidar', icone: 'ri-user-add-line', fundo: 'bg-[#0f766e]', id: 'home-convidar' },
  { to: '/ferramentas', nome: 'Ver tudo', icone: 'ri-apps-2-line', fundo: 'bg-[#475569]', id: 'home-tudo' },
];

export default function Explorar() {
  return (
    <nav className="grid grid-cols-4 gap-y-2.5 rounded-[20px] border border-background-200/70 bg-background-50 px-1 py-3" aria-label="Explorar o app" data-testid="explorar">
      {ITENS.map((i) => (
        <Link key={i.to} to={i.to} data-testid={i.id} className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
          <span className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl text-[#ffffff] ${i.fundo}`}><i className={i.icone}></i></span>
          <span className="text-[11px] font-semibold leading-tight text-foreground-800">{i.nome}</span>
        </Link>
      ))}
    </nav>
  );
}
