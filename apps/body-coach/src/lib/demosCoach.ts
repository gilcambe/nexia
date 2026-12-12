// Vídeos de demonstração do coach já baixados nesta sessão (id do exercício -> vídeo ou null).
export const demosCoach = new Map<string, string | null>();
// Link guardado pelo servidor quando o coach cola um vídeo do YouTube (endereço de incorporação sem cookies).
export const ehLinkYoutube = (v: string | null) => !!v && v.startsWith('https://www.youtube-nocookie.com/embed/');
// Busca do vídeo na internet: abre o YouTube já pesquisando a execução do exercício.
export const buscaNaWeb = (nome: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nome} execução correta`)}`;
