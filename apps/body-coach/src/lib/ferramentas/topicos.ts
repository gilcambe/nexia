// Ferramentas por assunto (25/12/2026): cada uma mora em um tópico só. O que não estiver aqui cai em "Mais".
export interface Topico { id: string; nome: string; desc: string; icone: string; cor: string; itens: string[] }
export const TOPICOS: Topico[] = [
  { id: 'treino', nome: 'Treino', desc: 'Prontos, câmera, aparelhos', icone: 'ri-boxing-line', cor: '#ea580c', itens: ['treinos-prontos', 'espelho', 'contador', 'conta-braco', 'video-erro', 'filmar-academia', 'aparelho', 'etiquetas', 'corpo-vivo', 'exercicios', 'periodizacao', 'viagem', 'teste-fisico', 'semana-pico', 'calculadoras', 'voz', 'audios', 'hyrox', 'desafio7', 'desafio30'] },
  { id: 'cardio', nome: 'Cardio', desc: 'Personagem, corrida, relógio', icone: 'ri-run-line', cor: '#dc2626', itens: ['avatar', 'corrida', 'cardio', 'relogio', 'batimento', 'mapa'] },
  { id: 'corpo', nome: 'Meu corpo', desc: 'Fotos, futuro, evolução', icone: 'ri-body-scan-line', cor: '#7c3aed', itens: ['antes-depois', 'futuro', 'gemeo', 'idade-corpo', 'evolucao-carga', 'resumo', 'retrospectiva', 'descobertas', 'capsula'] },
  { id: 'alimentacao', nome: 'Alimentação', desc: 'Prato, marmitas, compras', icone: 'ri-restaurant-line', cor: '#16a34a', itens: ['raio-x', 'marmitas', 'lista-compras', 'jejum', 'suplementos', 'avaliar'] },
  { id: 'saude', nome: 'Saúde', desc: 'Dor, pressão, consulta', icone: 'ri-heart-pulse-line', cor: '#e11d48', itens: ['dor', 'saude', 'consulta', 'ciclo', 'caneta', 'dicas'] },
  { id: 'entretenimento', nome: 'Entretenimento', desc: 'TV, filmes, música', icone: 'ri-tv-2-line', cor: '#2563eb', itens: ['tv', 'entretenimento'] },
  { id: 'jogos', nome: 'Jogos e desafios', desc: 'Personagem, missões, chefão', icone: 'ri-gamepad-line', cor: '#d97706', itens: ['personagem', 'jogos', 'disputas', 'cidade', 'dupla', 'ranking', 'conquistas'] },
  { id: 'publicar', nome: 'Redes sociais', desc: 'Poste treino e evolução', icone: 'ri-share-forward-line', cor: '#db2777', itens: ['convidar', 'publicar', 'post', 'indique'] },
  { id: 'profissionais', nome: 'Profissionais e loja', desc: 'Personal, nutri, loja', icone: 'ri-user-star-line', cor: '#0891b2', itens: ['personais', 'nutricionistas', 'aula', 'loja', 'parcerias', 'mensalidade', 'planos'] },
  { id: 'conexoes', nome: 'Conexões', desc: 'Agenda, planilha, IA', icone: 'ri-links-line', cor: '#4f46e5', itens: ['conexoes', 'radio', 'minha-semana', 'trocar-app', 'meus-dados'] },
];
export const topicoDe = (id: string) => TOPICOS.find((t) => t.itens.includes(id)) ?? null;
