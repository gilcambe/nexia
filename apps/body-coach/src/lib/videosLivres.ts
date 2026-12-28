// Vídeos de exercício de domínio público (CC0 1.0): github.com/namnq/workout-free-videos, versão fixa v2.0.0.
// CC0 = livre para uso comercial, sem precisar de crédito. Servidos pelo CDN grátis jsDelivr.
// Só ligamos o vídeo quando é o MESMO movimento do exercício (nada de vídeo "parecido").
const BASE = 'https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@v2.0.0/media/video/';

const MAPA: Record<string, string> = {
  'supino-reto-com-halteres': 'dumbbell-bench-press',
  'supino-inclinado-com-barra': 'incline-bench-press',
  'paralelas-para-peito': 'chest-dip',
  'desenvolvimento-militar-com-barra': 'military-press',
  'elevacao-lateral': 'dumbbell-lateral-raise',
  'crucifixo-inverso-no-cabo': 'bent-over-low-pulley-rear-delt-fly',
  'supino-pegada-fechada': 'close-grip-bench-press',
  'supino-fechado-para-triceps': 'close-grip-bench-press',
  'triceps-testa-com-barra-w': 'ez-bar-skullcrusher',
  'paralelas-para-triceps': 'weighted-tricep-dips',
  'rosca-direta-com-barra': 'standing-barbell-curl',
  'rosca-inclinada-com-halteres': 'incline-dumbbell-curl',
  'rosca-de-punho-com-barra': 'seated-barbell-wrist-curl',
  'rosca-inversa-com-barra': 'reverse-grip-barbell-curl',
  'encolhimento-com-barra': 'barbell-shrug',
  'encolhimento-com-halteres': 'dumbbell-shrug',
  'remada-alta-com-barra': 'barbell-upright-row',
  'remada-baixa-no-cabo': 'seated-cable-row',
  'remada-cavalinho-na-maquina': 'machine-t-bar-row',
  'remada-cavalinho-t-bar': 'machine-t-bar-row',
  'remada-curvada-com-barra': 'bent-over-row',
  'puxada-frontal': 'lat-pull-down',
  'puxada-pegada-aberta': 'lat-pull-down',
  'barra-fixa': 'wide-grip-pull-up',
  'pulldown-com-bracos-estendidos': 'straight-arm-lat-pull-down',
  'superman': 'superman',
  'elevacao-de-pernas': 'lying-floor-leg-raise',
  'lenhador-no-cabo-woodchopper': 'tall-kneeling-cable-chop',
  'elevacao-pelvica-com-barra': 'barbell-hip-thrust',
  'hiperextensao-lombar': 'hyperextension',
  'banco-romano-extensao-de-quadril': 'hyperextension',
  'good-morning': 'good-mornings',
  'good-morning-com-barra': 'good-mornings',
  'agachamento-livre': 'barbell-back-squat',
  'leg-press-45': 'leg-press',
  'hack-machine': 'machine-hack-squat',
  'stiff-com-barra': 'stiff-leg-deadlift',
  'cadeira-flexora': 'seated-leg-curl',
  'flexao-de-joelho-com-bola-suica': 'exercise-ball-leg-curl',
  'nordic-curl-flexao-nordica': 'nordic-hamstring-curl',
  'panturrilha-em-pe-na-maquina': 'standing-machine-calf-raise',
  'panturrilha-sentado': 'seated-calf-raise',
  'panturrilha-no-leg-press': '45-degree-leg-press-calf-raise',
  'cadeira-adutora': 'hip-adduction-machine',
  'abducao-de-quadril-no-cabo': 'cable-hip-abduction',
};

/** Vídeo livre (CC0) do exercício, ou null se não tem. */
export const videoLivre = (id: string): string | null => (MAPA[id] ? `${BASE}${MAPA[id]}.mp4` : null);
export const totalVideosLivres = Object.keys(MAPA).length;
export const CREDITO_VIDEOS_LIVRES = 'Vídeo livre (domínio público) — workout-free-videos';
