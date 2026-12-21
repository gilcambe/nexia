// TV no cardio (21/12/2026): assistir TV grátis e legal enquanto faz esteira, bike ou elíptico.
// Ao vivo (canais oficiais no YouTube e emissoras públicas), filmes em domínio público e atalhos para Pluto TV etc.
// Mandar para a TV: botão de transmitir do próprio vídeo (Chromecast / AirPlay). Bluetooth não leva vídeo.
// O player fica no AppShell (components/feature/MiniTv): dividir a tela ou mini janela, e a TV segue pelo app.
import { ABERTOS, AO_VIVO, FILMES, SERVICOS, YOUTUBE, type ServicoGratis } from '@/lib/tvGratis';
import { tocarTv, useTv } from '@/lib/tvPlayer';

function Links({ lista }: { lista: ServicoGratis[] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {lista.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-background-200 bg-background-50 p-3">
          <i className={`${s.icone} text-lg text-primary-600`}></i>
          <span className="mt-1 block text-sm font-semibold text-foreground-950">{s.nome}</span>
          <span className="block text-xs text-foreground-500">{s.desc}</span>
        </a>
      ))}
    </div>
  );
}

export default function TvCardio() {
  const { tocando } = useTv();
  const atual = tocando ? (tocando.tipo === 'hls' ? tocando.canal.id : tocando.id) : '';
  const item = (id: string) => `flex w-full items-center gap-3 rounded-xl border p-3 text-left ${atual === id ? 'border-primary-400 bg-primary-50' : 'border-background-200 bg-background-50'}`;

  return (
    <div className="space-y-4" data-testid="tv-cardio">
      <div>
        <h2 className="font-heading text-lg font-bold text-foreground-950">TV no cardio</h2>
        <p className="text-sm text-foreground-600">Assista enquanto faz esteira, bike ou elíptico. Tudo grátis e liberado pelas emissoras.</p>
      </div>

      <div className="rounded-xl border border-background-200 bg-background-50 p-3 text-xs text-foreground-600" data-testid="tv-dicas">
        <p><i className="ri-layout-top-2-line mr-1 text-primary-600"></i><b>Dividir</b>: a TV fica no alto e o app embaixo. <b>Mini</b>: a TV vira uma janelinha no canto. Nos dois, você usa o treino, o timer e todo o app sem parar a TV.</p>
        <p className="mt-1"><i className="ri-cast-line mr-1 text-primary-600"></i>Na TV ou na tela da esteira: toque em transmitir no vídeo (Chromecast, Google TV ou AirPlay). Bluetooth não leva imagem.</p>
      </div>

      <section>
        <h3 className="mb-2 text-sm font-bold text-foreground-800"><i className="ri-broadcast-line mr-1 text-red-500"></i>Ao vivo</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {YOUTUBE.map((c) => (
            <button key={c.id} type="button" data-testid={`canal-${c.id}`} onClick={() => tocarTv({ tipo: 'youtube', id: c.id, nome: c.nome, canal: c.canal, site: c.site })} className={item(c.id)}>
              <i className="ri-youtube-line text-xl text-red-500"></i>
              <span><span className="block text-sm font-semibold text-foreground-950">{c.nome}</span><span className="block text-xs text-foreground-500">{c.desc}</span></span>
            </button>
          ))}
          {AO_VIVO.map((c) => (
            <button key={c.id} type="button" data-testid={`canal-${c.id}`} onClick={() => tocarTv({ tipo: 'hls', canal: c })} className={item(c.id)}>
              <i className="ri-live-line text-xl text-red-500"></i>
              <span><span className="block text-sm font-semibold text-foreground-950">{c.nome}</span><span className="block text-xs text-foreground-500">{c.desc}</span></span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-foreground-800"><i className="ri-tv-line mr-1 text-primary-600"></i>Globo, SBT, Record, Band e RedeTV!</h3>
        <p className="mb-2 text-xs text-foreground-500">O sinal completo dessas emissoras só pode passar no app ou site oficial delas (grátis). Abre fora do Body Coach.</p>
        <Links lista={ABERTOS} />
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-foreground-800"><i className="ri-film-line mr-1 text-primary-600"></i>Filmes clássicos grátis</h3>
        <p className="mb-2 text-xs text-foreground-500">Filmes antigos em domínio público. Os mudos são ótimos para a esteira: não precisa de som.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {FILMES.map((f) => (
            <button key={f.id} type="button" data-testid={`filme-${f.id}`} onClick={() => tocarTv({ tipo: 'iframe', id: f.id, nome: f.nome, src: `https://archive.org/embed/${f.arquivo}` })} className={item(f.id)}>
              <i className="ri-movie-line text-xl text-primary-600"></i>
              <span><span className="block text-sm font-semibold text-foreground-950">{f.nome} <span className="font-normal text-foreground-500">({f.ano})</span></span><span className="block text-xs text-foreground-500">{f.desc}</span></span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-foreground-800"><i className="ri-external-link-line mr-1"></i>Mais TV e filmes grátis</h3>
        <p className="mb-2 text-xs text-foreground-500">Abrem no site ou app de cada serviço (são grátis, com anúncios).</p>
        <Links lista={SERVICOS} />
      </section>
    </div>
  );
}
