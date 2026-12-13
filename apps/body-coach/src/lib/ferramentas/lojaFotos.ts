// Foto e link Shopee de cada produto do catálogo (o robô "Fotos da loja" busca na API de afiliados da Shopee).
// Uma busca por sessão; sem foto, o cartão mostra o ícone como antes.
import { useEffect, useState } from 'react';
import { chatApi } from '../chat';

export interface FotoLoja { imagem: string; link: string; preco: number | null }
type Mapa = Record<string, FotoLoja>;

let pedido: Promise<Mapa> | null = null;
function carregar(): Promise<Mapa> {
  if (!pedido) pedido = chatApi<{ fotos?: Mapa }>({ acao: 'loja_fotos' }).then((r) => r.fotos ?? {}).catch(() => { pedido = null; return {}; });
  return pedido;
}

export function useFotosLoja(): Mapa {
  const [m, setM] = useState<Mapa>({});
  useEffect(() => { let vivo = true; carregar().then((x) => { if (vivo) setM(x); }); return () => { vivo = false; }; }, []);
  return m;
}
