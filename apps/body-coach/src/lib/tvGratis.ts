// TV no cardio (21/12/2026): só o que é grátis E legal de assistir aqui dentro.
// - Ao vivo: transmissões que a própria emissora pública/educativa publica (endereço oficial, HTTPS, aceita o app).
//   Conferido em 21/12/2026: TV Câmara, TVE RS, Rede Minas, TV UFOP tocaram; os da lista iptv-org servidos por
//   terceiros (TV Brasil, Senado, Justiça, Cultura, Futura) e os canais pagos (HBO, Telecine, SporTV, Globo...) ficaram de fora.
// - YouTube: canal oficial da emissora (o YouTube permite tocar dentro de outro app). Só aparece se estiver ao vivo.
// - Filmes: domínio público também no Brasil (lei 9.610, art. 44: audiovisual 70 anos após a divulgação → antes de 1955),
//   do acervo do Internet Archive.
// - Mais TV grátis: serviços com direitos (Pluto TV, Samsung TV Plus...) só abrem no site/app deles.

export interface CanalAoVivo { id: string; nome: string; desc: string; hls: string; site: string }
export interface CanalYoutube { id: string; nome: string; desc: string; canal: string; site: string }
export interface Filme { id: string; nome: string; ano: number; desc: string; arquivo: string }
export interface ServicoGratis { nome: string; desc: string; url: string; icone: string }

export const AO_VIVO: CanalAoVivo[] = [
  { id: 'tv-camara', nome: 'TV Câmara', desc: 'Câmara dos Deputados ao vivo', hls: 'https://stream3.camara.gov.br/tv1/manifest.m3u8', site: 'https://www.camara.leg.br/tv' },
  { id: 'tve-rs', nome: 'TVE RS', desc: 'TV pública do Rio Grande do Sul', hls: 'https://streaming.procergs.com.br:8443/tve/stve/playlist.m3u8', site: 'https://www.tve.com.br' },
  { id: 'rede-minas', nome: 'Rede Minas', desc: 'TV pública de Minas Gerais', hls: 'https://8hzcavccys.zoeweb.tv/redeminas/ngrp:redeminas_all/playlist.m3u8', site: 'https://redeminas.tv' },
  { id: 'tv-ufop', nome: 'TV UFOP', desc: 'TV da Universidade Federal de Ouro Preto', hls: 'https://app.tvufop.com.br/hls/tvufop.m3u8', site: 'https://tvufop.com.br' },
];

export const YOUTUBE: CanalYoutube[] = [
  { id: 'tv-senado', nome: 'TV Senado', desc: 'Senado Federal (quando estiver ao vivo)', canal: 'UCLgti7NuK0RuW9wty-fxPjQ', site: 'https://www12.senado.leg.br/tv' },
];

export const FILMES: Filme[] = [
  { id: 'the-general', nome: 'A General (The General)', ano: 1926, desc: 'Buster Keaton, comédia de ação muda: ótima para assistir sem som', arquivo: 'TheGeneral_201312' },
  { id: 'sherlock-jr', nome: 'Sherlock Jr.', ano: 1924, desc: 'Buster Keaton, comédia muda curta (45 min)', arquivo: 'MyMovie_20190318' },
  { id: 'safety-last', nome: 'O Homem Mosca (Safety Last!)', ano: 1923, desc: 'Harold Lloyd pendurado no relógio, comédia muda', arquivo: 'safety-last-1923-silent-film-noir-comedy-short' },
  { id: 'nosferatu', nome: 'Nosferatu', ano: 1922, desc: 'O clássico do terror, mudo', arquivo: 'nosferatu-1922_202504' },
  { id: 'chaplin-venice', nome: 'Corrida de Automóveis para Meninos (Carlitos)', ano: 1914, desc: 'Charlie Chaplin, curta de 11 minutos', arquivo: 'CC_1914_02_07_KidsAutoRaceAtVenice' },
  { id: 'his-girl-friday', nome: 'Jejum de Amor (His Girl Friday)', ano: 1940, desc: 'Comédia com Cary Grant (em inglês)', arquivo: 'his_girl_friday' },
  { id: 'scarlet-street', nome: 'Almas Perversas (Scarlet Street)', ano: 1945, desc: 'Filme noir de Fritz Lang (em inglês)', arquivo: 'ScarletStreet' },
];

export const SERVICOS: ServicoGratis[] = [
  { nome: 'Pluto TV', desc: 'Dezenas de canais e filmes grátis', url: 'https://pluto.tv/br/live-tv', icone: 'ri-tv-2-line' },
  { nome: 'Pluto TV Filmes', desc: 'Filmes grátis sob demanda', url: 'https://pluto.tv/br/on-demand', icone: 'ri-film-line' },
  { nome: 'Samsung TV Plus', desc: 'Canais grátis da Samsung', url: 'https://www.samsungtvplus.com', icone: 'ri-tv-line' },
  { nome: 'Mercado Play', desc: 'Filmes e séries grátis com anúncios', url: 'https://play.mercadolivre.com.br', icone: 'ri-movie-2-line' },
  { nome: 'Runtime', desc: 'Filmes grátis', url: 'https://www.runtime.tv', icone: 'ri-clapperboard-line' },
  { nome: 'TV Senado', desc: 'Site oficial', url: 'https://www12.senado.leg.br/tv', icone: 'ri-government-line' },
];
