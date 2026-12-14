// Foto e link Shopee de cada produto do catálogo (o robô "Fotos da loja" busca na API de afiliados da Shopee).
// Uma busca por sessão; sem foto, o cartão mostra o ícone como antes.
import { useEffect, useState } from 'react';
import { chatApi } from '../chat';

export interface FotoLoja { imagem: string; link: string; preco: number | null; precoAntes?: number; desconto?: number }

// Quanto o preço caiu desde a última leitura do robô (mesmo produto). 0 = não caiu.
export function quantoCaiu(f?: FotoLoja): number {
  if (!f || !f.preco || !f.precoAntes || f.precoAntes <= f.preco) return 0;
  return Math.round((1 - f.preco / f.precoAntes) * 100);
}
export const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
