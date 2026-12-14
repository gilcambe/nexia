// Lista de áudios guiados (14/12/2026): a voz do próprio celular lê cada passo e espera o tempo certo.
// Grátis e sem internet. Cada passo: o que falar e quantos segundos esperar depois.
export interface PassoAudio { fala: string; seg: number }
export interface AudioGuiado { id: string; nome: string; categoria: 'Aquecimento' | 'Alongamento' | 'Respiração' | 'Relaxar e dormir' | 'Motivação' | 'Foco'; icone: string; passos: PassoAudio[] }

const p = (fala: string, seg = 0): PassoAudio => ({ fala, seg });

export const AUDIOS: AudioGuiado[] = [
  { id: 'aquec-geral', nome: 'Aquecimento geral 5 min', categoria: 'Aquecimento', icone: 'ri-fire-line', passos: [
    p('Vamos aquecer. Cinco minutos para preparar o corpo.', 2), p('Marcha no lugar, joelhos para cima.', 45), p('Agora rotação de ombros para trás.', 30),
    p('Rotação de quadril, devagar.', 30), p('Polichinelos leves.', 45), p('Agachamento sem peso, descendo devagar.', 45),
    p('Giro de tronco, braços soltos.', 30), p('Pronto. Corpo aquecido. Bom treino!') ] },
  { id: 'aquec-pernas', nome: 'Aquecimento para pernas 4 min', categoria: 'Aquecimento', icone: 'ri-fire-line', passos: [
    p('Aquecimento de pernas. Vamos lá.', 2), p('Agachamento sem peso.', 40), p('Afundo alternado, passo à frente.', 40), p('Ponte de glúteo no chão.', 40),
    p('Elevação de panturrilha.', 40), p('Balanço de perna para frente e para trás, segurando em algo.', 40), p('Pernas prontas!') ] },
  { id: 'aquec-superior', nome: 'Aquecimento para braços e peito 4 min', categoria: 'Aquecimento', icone: 'ri-fire-line', passos: [
    p('Aquecimento de tronco e braços.', 2), p('Círculos de braço para frente.', 30), p('Círculos de braço para trás.', 30), p('Flexão na parede.', 40),
    p('Abrir e fechar os braços, como um abraço.', 40), p('Rotação de punhos e cotovelos.', 30), p('Pronto para treinar!') ] },
  { id: 'along-pos', nome: 'Alongamento pós-treino 6 min', categoria: 'Alongamento', icone: 'ri-body-scan-line', passos: [
    p('Alongamento depois do treino. Respire devagar em cada posição.', 3), p('Posterior de coxa: incline o tronco à frente com as pernas esticadas.', 40),
    p('Quadríceps: segure o pé atrás. Perna direita.', 30), p('Agora a perna esquerda.', 30), p('Peito: mão na parede, gire o corpo para o lado oposto.', 40),
    p('Ombro: puxe o braço cruzado à frente do peito. Lado direito.', 25), p('Lado esquerdo.', 25), p('Costas: abrace os joelhos deitado.', 40),
    p('Terminamos. Beba água e descanse bem.') ] },
  { id: 'along-acordar', nome: 'Alongamento para acordar 4 min', categoria: 'Alongamento', icone: 'ri-sun-line', passos: [
    p('Bom dia. Vamos acordar o corpo.', 2), p('Espreguice com os braços para cima.', 30), p('Incline o tronco para a direita.', 20), p('Agora para a esquerda.', 20),
    p('Gire o pescoço devagar.', 30), p('Encoste o queixo no peito e depois olhe para o teto.', 30), p('Pronto. Um ótimo dia!') ] },
  { id: 'resp-478', nome: 'Respiração 4-7-8 (acalmar)', categoria: 'Respiração', icone: 'ri-lungs-line', passos: [
    p('Respiração quatro, sete, oito. Sente-se confortável.', 3),
    ...Array.from({ length: 4 }, () => [p('Inspire pelo nariz.', 4), p('Segure.', 7), p('Solte pela boca, devagar.', 8)]).flat(),
    p('Muito bem. Note como o corpo ficou mais calmo.') ] },
  { id: 'resp-caixa', nome: 'Respiração da caixa (foco)', categoria: 'Respiração', icone: 'ri-lungs-line', passos: [
    p('Respiração da caixa. Quatro tempos em cada lado.', 2),
    ...Array.from({ length: 5 }, () => [p('Inspire.', 4), p('Segure.', 4), p('Solte.', 4), p('Segure vazio.', 4)]).flat(),
    p('Pronto. Mente focada.') ] },
  { id: 'dormir', nome: 'Relaxar para dormir 6 min', categoria: 'Relaxar e dormir', icone: 'ri-moon-line', passos: [
    p('Deite-se e feche os olhos. Vamos relaxar o corpo todo.', 5), p('Solte os pés e as pernas. Deixe que fiquem pesados.', 30),
    p('Solte a barriga. Respire devagar.', 30), p('Solte os ombros e os braços.', 30), p('Solte o rosto, a testa e a mandíbula.', 30),
    p('Agora só respire. Inspire devagar, solte mais devagar ainda.', 60), p('Continue assim. Boa noite.') ] },
  { id: 'pos-treino-relax', nome: 'Desacelerar depois do treino 3 min', categoria: 'Relaxar e dormir', icone: 'ri-leaf-line', passos: [
    p('Treino feito. Vamos baixar os batimentos.', 2), p('Caminhe devagar e respire fundo.', 60), p('Pare, solte os braços e respire pelo nariz.', 45), p('Ótimo trabalho hoje.') ] },
  { id: 'motiva-comecar', nome: 'Coragem para começar', categoria: 'Motivação', icone: 'ri-flashlight-line', passos: [
    p('Sabe aquele treino que você está adiando? Ele dura menos que a vontade de desistir.', 3),
    p('Você não precisa estar motivado. Só precisa começar. A motivação vem depois.', 3),
    p('Coloque o tênis. Só isso. Depois, o primeiro exercício.', 3), p('Cada treino feito é um voto na pessoa que você quer ser. Bora!') ] },
  { id: 'motiva-ultima', nome: 'Última série, mais forte', categoria: 'Motivação', icone: 'ri-flashlight-line', passos: [
    p('Última série. É aqui que o corpo muda.', 2), p('Respira fundo. Postura firme.', 3), p('Cada repetição agora vale por duas.', 3), p('Vai! Até o fim!') ] },
  { id: 'foco-treino', nome: 'Foco antes do treino 2 min', categoria: 'Foco', icone: 'ri-focus-2-line', passos: [
    p('Feche os olhos por um minuto.', 3), p('Pense no treino de hoje: o primeiro exercício e a carga.', 20),
    p('Imagine cada repetição bem feita, com controle.', 30), p('Respire fundo três vezes.', 15), p('Abra os olhos. Hora de treinar.') ] },
];

export const CATEGORIAS_AUDIO = ['Aquecimento', 'Alongamento', 'Respiração', 'Relaxar e dormir', 'Motivação', 'Foco'] as const;
export const duracaoAudio = (a: AudioGuiado) => Math.max(1, Math.round(a.passos.reduce((s, x) => s + x.seg + Math.ceil(x.fala.length / 14), 0) / 60));
