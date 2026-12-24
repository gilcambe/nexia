import { Link, useParams } from 'react-router-dom';
import { carregar } from '@/router/carregar';
import Abas, { useAba } from '@/components/base/Abas';
import { useEffect, useState } from 'react';
import BuscaFerramentas from './BuscaFerramentas';
import { abriu, ATALHOS, ordenarPorUso, vezesAbertas, type Achavel } from '@/lib/ferramentas/busca';
import { useMostraSoMulher } from '@/lib/soMulher';
import RecuperacaoCard from '@/pages/home/components/RecuperacaoCard';
import NuncaFalhe from '@/pages/home/components/NuncaFalhe';
import LigarAvisos from '@/pages/home/components/LigarAvisos';
import ConviteTestador from '@/pages/home/components/ConviteTestador';
import ConvidarAmigo from '@/pages/home/components/ConvidarAmigo';
import PedirAvaliacao from '@/components/feature/PedirAvaliacao';
import { CATEGORIAS_PRONTOS, TREINOS_PRONTOS } from '@/lib/ferramentas/treinosProntos';

// Cada ferramenta só baixa quando o aluno abre (app mais leve).
const Conquistas = carregar(() => import('./Conquistas'));
const Calculadoras = carregar(() => import('./Calculadoras'));
const Corrida = carregar(() => import('./Corrida'));
const Jejum = carregar(() => import('./Jejum'));
const Suplementos = carregar(() => import('./Suplementos'));
const Ciclo = carregar(() => import('./Ciclo'));
const ListaCompras = carregar(() => import('./ListaCompras'));
const Indique = carregar(() => import('./Indique'));
const Planos = carregar(() => import('./Planos'));
const Relogio = carregar(() => import('./Relogio'));
const TreinosProntos = carregar(() => import('./TreinosProntos'));
const ExerciciosComunidade = carregar(() => import('./ExerciciosComunidade'));
const TesteFisico = carregar(() => import('./TesteFisico'));
const SemanaPico = carregar(() => import('./SemanaPico'));
const ContadorReps = carregar(() => import('./ContadorReps'));
const EvolucaoCarga = carregar(() => import('./EvolucaoCarga'));
const Periodizacao = carregar(() => import('./Periodizacao'));
const Retrospectiva = carregar(() => import('./Retrospectiva'));
const Dicas = carregar(() => import('./Dicas'));
const Saude = carregar(() => import('./Saude'));
const Loja = carregar(() => import('./Loja'));
const MeusDados = carregar(() => import('./MeusDados'));
const Dupla = carregar(() => import('./Dupla'));
const Ranking = carregar(() => import('./Ranking'));
const Mapa = carregar(() => import('./Mapa'));
const ModoViagem = carregar(() => import('./ModoViagem'));
const Mensalidade = carregar(() => import('./Mensalidade'));
const Resumo = carregar(() => import('./Resumo'));
const PostInstagram = carregar(() => import('./PostInstagram'));
const Desafio30 = carregar(() => import('./Desafio30'));
const Cardio = carregar(() => import('./Cardio'));
const AvaliarFoto = carregar(() => import('./AvaliarFoto'));
const Aparelho = carregar(() => import('./Aparelho'));
const RaioXPrato = carregar(() => import('./RaioXPrato'));
const CorpoVivo = carregar(() => import('./CorpoVivo'));
const Futuro = carregar(() => import('./Futuro'));
const Disputas = carregar(() => import('./Disputas'));
const DesafioCidade = carregar(() => import('./DesafioCidade'));
const Gemeo = carregar(() => import('./Gemeo'));
const AntesDepois = carregar(() => import('./AntesDepois'));
const AgenteLesao = carregar(() => import('./AgenteLesao'));
const Hyrox = carregar(() => import('./Hyrox'));
const IdadeCorpo = carregar(() => import('./IdadeCorpo'));
const Personais = carregar(() => import('./Personais'));
const MinhaSemana = carregar(() => import('./MinhaSemana'));
const ResumoConsulta = carregar(() => import('./ResumoConsulta'));
const Caneta = carregar(() => import('./Caneta'));
const Marmitas = carregar(() => import('./Marmitas'));
const Nutricionistas = carregar(() => import('./Nutricionistas'));
const AulaAoVivo = carregar(() => import('./AulaAoVivo'));
const Desafio7 = carregar(() => import('./Desafio7'));
const AudiosGuiados = carregar(() => import('./AudiosGuiados'));
const TvCardio = carregar(() => import('./TvCardio'));
const TrocarApp = carregar(() => import('./TrocarApp'));

// Ferramentas extras do Body Coach, todas grátis e feitas no próprio aparelho.
export const FERRAMENTAS = [
  // TV no cardio (21/12/2026): TV e filmes grátis e legais para assistir na esteira (para todos).
  { id: 'tv', grupo: 'Treino', nome: 'TV no cardio', desc: 'TV ao vivo e filmes grátis para assistir na esteira ou bike', icone: 'ri-tv-2-line', el: TvCardio },
  // Superpoderes (09/12/2026): o que só o Body Coach faz. Ficam no topo de cada aba e na tela Hoje.
  { id: 'disputas', grupo: 'Treino', nome: 'Disputas com amigos', desc: 'Quem treina mais em 30 dias: placar, feed com km e calorias e palmas', icone: 'ri-trophy-line', el: Disputas },
  { id: 'cidade', grupo: 'Treino', nome: 'Desafio da cidade', desc: 'Quem treina mais na sua cidade neste mês', icone: 'ri-building-4-line', el: DesafioCidade },
  { id: 'gemeo', grupo: 'Evolução', nome: 'Simulador: e se eu…', desc: 'E se eu dormir mais, cortar o açúcar, treinar 4x? Veja o efeito no seu corpo', icone: 'ri-user-shared-line', el: Gemeo },
  { id: 'antes-depois', grupo: 'Evolução', nome: 'Antes e depois', desc: 'Duas fotos viram um post pronto, com o que a IA viu mudar', icone: 'ri-contrast-2-line', el: AntesDepois },
  { id: 'dor', grupo: 'Treino', nome: 'Doeu? Fala comigo', desc: 'Conte onde dói: a IA troca os exercícios de hoje e avisa o seu coach', icone: 'ri-first-aid-kit-line', el: AgenteLesao },
  { id: 'hyrox', grupo: 'Treino', nome: 'Simulado Hyrox', desc: 'Simulado cronometrado, a prova explicada e plano de 8 semanas', icone: 'ri-fire-line', el: Hyrox },
  { id: 'idade-corpo', grupo: 'Evolução', nome: 'Idade do corpo', desc: 'Quantos anos tem o seu corpo e como rejuvenescer', icone: 'ri-hourglass-2-line', el: IdadeCorpo },
  { id: 'personais', grupo: 'Loja e comunidade', nome: 'Encontre um personal', desc: 'Escolha um profissional e peça para treinar com ele', icone: 'ri-user-search-line', el: Personais },
  { id: 'minha-semana', grupo: 'Treino', nome: 'Minha semana', desc: 'Treino, dieta e aulas de cada dia; remarcar, pausar e contagem para uma data', icone: 'ri-calendar-2-line', el: MinhaSemana },
  { id: 'consulta', grupo: 'Nutrição', nome: 'Resumo para a consulta', desc: '30 dias em PDF para nutricionista ou médico, com as suas dúvidas', icone: 'ri-file-text-line', el: ResumoConsulta },
  { id: 'caneta', grupo: 'Saúde', nome: 'Uso caneta emagrecedora', desc: 'Como não perder músculo: proteína, força e água', icone: 'ri-shield-cross-line', el: Caneta },
  { id: 'marmitas', grupo: 'Nutrição', nome: 'Marmitas da semana', desc: 'Quanto cozinhar e quanto vai em cada pote, pela sua dieta', icone: 'ri-restaurant-2-line', el: Marmitas },
  { id: 'nutricionistas', grupo: 'Nutrição', nome: 'Encontre um nutricionista', desc: 'Escolha um profissional com CRN para montar a sua dieta', icone: 'ri-user-heart-line', el: Nutricionistas },
  { id: 'aula', grupo: 'Loja e comunidade', nome: 'Aula ao vivo', desc: 'O coach dá aula em vídeo para todos os alunos', icone: 'ri-live-line', el: AulaAoVivo },
  { id: 'contador', grupo: 'Treino', nome: 'Personal pela câmera', desc: 'Conta as repetições, corrige a postura em voz alta e dá nota à execução', icone: 'ri-user-voice-line', el: ContadorReps },
  { id: 'aparelho', grupo: 'Treino', nome: 'Como usar o aparelho', desc: 'Foto da máquina: qual é, como usar, erros comuns e a sua carga', icone: 'ri-camera-lens-line', el: Aparelho },
  { id: 'corpo-vivo', grupo: 'Treino', nome: 'Mapa dos músculos', desc: 'Seu corpo com cada músculo brilhando: cansado ou pronto para treinar', icone: 'ri-body-scan-line', el: CorpoVivo },
  { id: 'futuro', grupo: 'Evolução', nome: 'Você em 12 semanas', desc: 'Seu corpo projetado pela sua balança de verdade', icone: 'ri-time-line', el: Futuro },
  { id: 'raio-x', grupo: 'Nutrição', nome: 'Raio-X do prato', desc: 'Aponte para o prato: gramas e calorias de cada comida e o ajuste para a meta', icone: 'ri-scan-2-line', el: RaioXPrato },
  { id: 'treinos-prontos', grupo: 'Treino', nome: 'Treinos prontos', desc: 'HIIT, abdômen, yoga, alongamento, casa e corrida, guiados por voz', icone: 'ri-play-circle-line', el: TreinosProntos },
  { id: 'exercicios', grupo: 'Treino', nome: 'Exercícios da comunidade', desc: 'Exercícios criados pelos usuários: veja, crie, edite e apague os seus', icone: 'ri-group-line', el: ExerciciosComunidade },
  { id: 'teste-fisico', grupo: 'Treino', nome: 'Teste físico do mês', desc: 'Flexões, agachamentos, abdominais, prancha e 1 km: compare mês a mês', icone: 'ri-medal-line', el: TesteFisico },
  { id: 'semana-pico', grupo: 'Treino', nome: '7 dias antes do evento', desc: 'Foto, campeonato ou praia: o que fazer em cada um dos 7 dias antes', icone: 'ri-calendar-event-line', el: SemanaPico },
  { id: 'relogio', grupo: 'Treino', nome: 'Relógio e batimentos', desc: 'Cinta/relógio ao vivo e importar treino (GPX/TCX)', icone: 'ri-heart-pulse-line', el: Relogio },
  { id: 'cardio', grupo: 'Treino', nome: 'Cardio por foto', desc: 'Foto do painel da esteira, bike ou escada: lê tempo, km e calorias e soma na semana', icone: 'ri-camera-lens-line', el: Cardio },
  { id: 'corrida', grupo: 'Treino', nome: 'Corrida com GPS', desc: 'Distância, ritmo e percurso pelo celular', icone: 'ri-run-line', el: Corrida },
  { id: 'periodizacao', grupo: 'Treino', nome: 'Periodização', desc: 'Seu ciclo de 4 a 16 semanas com descarga', icone: 'ri-stack-line', el: Periodizacao },
  { id: 'dupla', grupo: 'Treino', nome: 'Treino em dupla ao vivo', desc: 'Treine com um amigo e veja a série e os batimentos dele', icone: 'ri-team-line', el: Dupla },
  { id: 'viagem', grupo: 'Treino', nome: 'Modo viagem', desc: 'Treino no hotel com o tempo e o que tiver, guiado por voz', icone: 'ri-suitcase-3-line', el: ModoViagem },
  { id: 'mapa', grupo: 'Treino', nome: 'Onde treinar perto', desc: 'Academias, parques, pistas e aparelhos ao ar livre', icone: 'ri-map-2-line', el: Mapa },
  { id: 'calculadoras', grupo: 'Treino', nome: 'Calculadoras', desc: '1RM, anilhas, zonas cardíacas, ritmo, gasto e água', icone: 'ri-calculator-line', el: Calculadoras },
  { id: 'audios', grupo: 'Treino', nome: 'Áudios guiados', desc: 'Aquecimento, alongamento, respiração, dormir e motivação, com a voz do coach que você escolher', icone: 'ri-headphone-line', el: AudiosGuiados },
  { id: 'desafio7', grupo: 'Treino', nome: 'Desafio 7 dias', desc: 'Abdômen, passos, água ou cardio: 1 tarefa por dia e cartão para os Stories (grátis)', icone: 'ri-calendar-check-line', el: Desafio7 },
  { id: 'desafio30', grupo: 'Treino', nome: 'Desafio 30 dias', desc: 'Uma tarefa por dia, sequência e certificado para postar (Premium)', icone: 'ri-fire-line', el: Desafio30 },
  { id: 'resumo', grupo: 'Evolução', nome: 'Resumo da semana', desc: 'Sequência, prontidão, último treino, peso e relatório semanal', icone: 'ri-dashboard-line', el: Resumo },
  { id: 'evolucao-carga', grupo: 'Evolução', nome: 'Evolução de carga', desc: 'Gráfico e recordes de cada exercício', icone: 'ri-line-chart-line', el: EvolucaoCarga },
  { id: 'conquistas', grupo: 'Evolução', nome: 'Conquistas e nível', desc: 'Medalhas, XP e sequência de treinos', icone: 'ri-trophy-line', el: Conquistas },
  { id: 'ranking', grupo: 'Evolução', nome: 'Ranking e desafios', desc: 'Pontos da semana na equipe do seu coach', icone: 'ri-medal-line', el: Ranking },
  { id: 'retrospectiva', grupo: 'Evolução', nome: 'Retrospectiva do mês', desc: 'Seus números do mês, prontos para postar', icone: 'ri-movie-2-line', el: Retrospectiva },
  { id: 'avaliar', grupo: 'Nutrição', nome: 'Foto de rótulo ou exame', desc: 'Foto de suplemento, rótulo, prato ou exame: a IA avalia e recomenda', icone: 'ri-scan-2-line', el: AvaliarFoto },
  { id: 'lista-compras', grupo: 'Nutrição', nome: 'Lista de compras', desc: 'Tudo da sua dieta para a semana', icone: 'ri-shopping-cart-2-line', el: ListaCompras },
  { id: 'jejum', grupo: 'Nutrição', nome: 'Jejum intermitente', desc: 'Cronômetro 12:12 até 20:4 (opcional)', icone: 'ri-hourglass-line', el: Jejum },
  { id: 'suplementos', grupo: 'Nutrição', nome: 'Suplementos', desc: 'Lista, horários, lembrete e check do dia', icone: 'ri-capsule-line', el: Suplementos },
  { id: 'saude', grupo: 'Saúde', nome: 'Pressão, glicemia e check-up', desc: 'Registro com gráfico e lembretes de exames', icone: 'ri-heart-add-line', el: Saude },
  { id: 'dicas', grupo: 'Saúde', nome: 'Dicas de saúde', desc: 'Sono, água, comida, treino, mente e postura', icone: 'ri-lightbulb-flash-line', el: Dicas },
  { id: 'ciclo', grupo: 'Saúde', nome: 'Ciclo menstrual', desc: 'Treino e dieta ajustados à fase (opcional)', icone: 'ri-drop-line', el: Ciclo },
  { id: 'post', grupo: 'Loja e comunidade', nome: 'Post para o Instagram', desc: 'Fotos e vídeos do treino viram post ou vídeo com a sua marca', icone: 'ri-instagram-line', el: PostInstagram },
  { id: 'loja', grupo: 'Loja e comunidade', nome: 'Loja', desc: 'Suplementos, acessórios e tênis recomendados para você', icone: 'ri-store-2-line', el: Loja },
  { id: 'mensalidade', grupo: 'Loja e comunidade', nome: 'Mensalidade por Pix', desc: 'Aluno paga o personal direto, sem taxa; o coach marca quem pagou', icone: 'ri-qr-code-line', el: Mensalidade },
  { id: 'indique', grupo: 'Loja e comunidade', nome: 'Indique e compartilhe', desc: 'Seu link, cartão do treino e embaixador', icone: 'ri-gift-line', el: Indique },
  { id: 'planos', grupo: 'Loja e comunidade', nome: 'Planos', desc: 'Grátis, Premium e para personais', icone: 'ri-vip-crown-line', el: Planos },
  { id: 'trocar-app', grupo: 'Conta', nome: 'Vim de outro app', desc: 'Traga treino, histórico de cargas, dieta e avaliações do MFIT, Hevy, Strong e outros', icone: 'ri-swap-box-line', el: TrocarApp },
  { id: 'meus-dados', grupo: 'Conta', nome: 'Meus dados', desc: 'Baixar uma cópia de tudo (LGPD)', icone: 'ri-download-cloud-line', el: MeusDados },
] as const;

// Telas que saíram do menu principal (para ele ficar simples) e continuam a um toque daqui.
export const MAIS_TELAS = [
  { to: '/plan', nome: 'Ficha de treino', desc: 'Divisão da semana, dias e lembretes', icone: 'ri-calendar-line' },
  { to: '/respirar', nome: 'Respirar', desc: 'Respiração guiada para relaxar ou focar', icone: 'ri-lungs-line' },
  { to: '/team', nome: 'Equipe', desc: 'Seu coach, nutricionista e equipe', icone: 'ri-group-line' },
  { to: '/exams', nome: 'Exames', desc: 'Exames de sangue e marcadores', icone: 'ri-stethoscope-line' },
  { to: '/antidoping', nome: 'Anti-Doping', desc: 'Confira remédios e suplementos', icone: 'ri-shield-check-line' },
  { to: '/feedback', nome: 'Enviar feedback', desc: 'Conte o que não funcionou ou uma ideia', icone: 'ri-feedback-line' },
] as const;

// Sessão Treinos (dono, 14/12/2026): treinos guiados por categoria, cada uma com um toque.
const ICONE_CATEGORIA: Record<string, string> = {
  HIIT: 'ri-flashlight-line', Abdômen: 'ri-focus-3-line', Alongamento: 'ri-body-scan-line', Yoga: 'ri-mental-health-line',
  Mobilidade: 'ri-refresh-line', 'Em casa': 'ri-home-heart-line', Cardio: 'ri-riding-line', Corrida: 'ri-run-line', Meus: 'ri-edit-box-line',
  Hyrox: 'ri-fire-line', '60+': 'ri-walk-line', Gestante: 'ri-parent-line', Recomeço: 'ri-seedling-line', Sentado: 'ri-wheelchair-line', Luta: 'ri-boxing-line',
};
// Ferramentas que são treinos completos ficam na sessão Treinos, junto das categorias.
const TREINOS_EXTRAS = ['audios', 'hyrox', 'desafio7', 'desafio30', 'viagem', 'periodizacao', 'dupla'];

const ABAS_FERRAMENTAS = [
  { id: 'treinos', label: 'Treinos' },
  // Nomes das abas = o que tem dentro (22/12/2026: "Academia" tinha TV e desafios; "Saúde" tinha comida).
  { id: 'treino', label: 'No treino' },
  { id: 'evolucao', label: 'Evolução' },
  { id: 'saude', label: 'Comida e saúde' },
  { id: 'mais', label: 'Loja e mais' },
] as const;
const GRUPOS_DA_ABA = { treinos: [], treino: ['Treino'], evolucao: ['Evolução'], saude: ['Nutrição', 'Saúde'], mais: ['Loja e comunidade', 'Conta'] } as const;

export default function Ferramentas() {
  const { id } = useParams();
  const [aba, setAba] = useAba(ABAS_FERRAMENTAS.map((a) => a.id), 'treinos');
  const atual = FERRAMENTAS.find((f) => f.id === id);
  const [convidando, setConvidando] = useState(false);
  const mulher = useMostraSoMulher();
  const [procura, setProcura] = useState('');
  const [todas, setTodas] = useState('');
  const aberta = atual?.id;
  useEffect(() => { if (aberta) { abriu(`/ferramentas/${aberta}`); setProcura(''); } }, [aberta]);
  if (atual) {
    const El = atual.el;
    return (
      <div className="tela tela-fim">
        <Link to="/ferramentas" className="inline-flex items-center gap-1 text-sm font-medium text-primary-700">
          <i className="ri-arrow-left-line"></i>Ferramentas
        </Link>
        <header className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-lg text-primary-700"><i className={atual.icone}></i></span>
          <div className="min-w-0">
            <h1 className="font-heading text-lg font-bold leading-tight text-foreground-950">{atual.nome}</h1>
            <p className="text-xs leading-snug text-foreground-500">{atual.desc}</p>
          </div>
        </header>
        <El />
      </div>
    );
  }
  // Lista em abas: ícone pequeno e nome em linhas, como uma lista de ajustes do celular.
  const lista = [
    ...FERRAMENTAS.filter((f) => (f.id !== 'ciclo' || mulher) && (aba === 'treinos' ? TREINOS_EXTRAS.includes(f.id) : (GRUPOS_DA_ABA[aba] as readonly string[]).includes(f.grupo) && !TREINOS_EXTRAS.includes(f.id) && f.id !== 'treinos-prontos')).map((f) => ({ chave: f.id, to: `/ferramentas/${f.id}`, nome: f.nome, desc: f.desc, icone: f.icone })),
    ...(aba === 'mais' ? MAIS_TELAS.map((f) => ({ chave: f.to, to: f.to, nome: f.nome, desc: f.desc, icone: f.icone })) : []),
  ];
  // As que a pessoa usa sobem; as que nunca abriu ficam em "Ver todas" (24/12/2026).
  const { primeiras, resto } = ordenarPorUso(lista, vezesAbertas());
  const tudo: Achavel[] = [...ATALHOS, ...FERRAMENTAS.filter((f) => f.id !== 'ciclo' || mulher).map((f) => ({ to: `/ferramentas/${f.id}`, nome: f.nome, desc: f.desc, icone: f.icone })), ...MAIS_TELAS];
  return (
    <div className="tela">
      <header>
        <h1 className="font-heading text-xl font-bold text-foreground-950">Ferramentas</h1>
        <p className="text-xs text-foreground-600">Grátis e no seu celular. Toque para abrir.</p>
      </header>
      <BuscaFerramentas itens={tudo} texto={procura} onTexto={setProcura} />
      {!procura.trim() && <>
      <Abas abas={ABAS_FERRAMENTAS} atual={aba} onMudar={setAba} rotulo="Grupos de ferramentas" />
      {/* Vieram da tela Hoje no redesign (blueprint A1): nada some, só muda de endereço. */}
      {aba === 'treino' && <div className="space-y-2"><RecuperacaoCard /><NuncaFalhe /></div>}
      {aba === 'treinos' && (
        <ul className="grid grid-cols-3 gap-2" data-testid="categorias-treinos">
          {['Meus', ...CATEGORIAS_PRONTOS, 'Corrida'].filter((c) => c !== 'Gestante' || mulher).map((c) => {
            const n = c === 'Corrida' || c === 'Meus' ? 0 : TREINOS_PRONTOS.filter((t) => t.categoria === c).length;
            return (
              <li key={c}>
                <Link to={`/ferramentas/treinos-prontos?cat=${encodeURIComponent(c)}`} className="flex h-full flex-col items-center gap-0.5 rounded-xl border border-background-200 bg-background-50 px-1 py-2 text-center active:opacity-70">
                  <i className={`${ICONE_CATEGORIA[c] ?? 'ri-play-circle-line'} text-xl text-primary-600`}></i>
                  <span className="text-[12px] font-semibold leading-tight text-foreground-900">{c === 'Meus' ? 'Meus treinos' : c}</span>
                  <span className="text-[11px] text-foreground-500">{c === 'Meus' ? 'monte o seu' : n ? `${n} treino${n > 1 ? 's' : ''}` : 'planos'}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {/* 2 colunas (13/12/2026: telas sem barra de rolagem), ainda lista simples: ícone pequeno e nome, sem cartões. */}
      <ul className="grid grid-cols-2 gap-x-3 sm:gap-x-6" data-testid="grade-ferramentas">
        {(todas === aba ? [...primeiras, ...resto] : primeiras).map((f) => (
          <li key={f.chave} className="border-b border-background-200">
            <Link to={f.to} title={f.desc} className="flex items-center gap-2 py-2 active:opacity-70">
              <i className={`${f.icone} w-5 shrink-0 text-center text-base text-primary-600`}></i>
              <span className="min-w-0 flex-1 text-[13px] font-medium leading-tight text-foreground-900">{f.nome}</span>
            </Link>
          </li>
        ))}
      </ul>
      {resto.length > 0 && <button type="button" onClick={() => setTodas(todas === aba ? '' : aba)} data-testid="ver-todas" className="w-full py-2 text-sm font-semibold text-primary-700">{todas === aba ? 'Mostrar menos' : `Ver todas (mais ${resto.length})`}</button>}
      {aba === 'mais' && (
        <div className="space-y-4 pt-2">
          <button type="button" onClick={() => setConvidando((v) => !v)} className="inline-flex items-center gap-1 rounded-full border border-primary-300 px-3 py-2 text-sm font-semibold text-primary-700"><i className="ri-user-add-line"></i>Convidar</button>
          {convidando && <ConvidarAmigo onFechar={() => setConvidando(false)} />}
          <LigarAvisos />
          <PedirAvaliacao />
          <ConviteTestador />
        </div>
      )}
      </>}
    </div>
  );
}
