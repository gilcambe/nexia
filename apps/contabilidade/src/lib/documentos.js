/**
 * Utilitários de processamento de documentos para o KERNEX Contabilidade.
 * Puro ESM sem dependências de DOM.
 */
import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Interpreta texto bruto de documento e sugere um lançamento.
 * Por ora: heurística simples sem uso de IA (pluggable).
 */
export function interpretarTexto(texto) {
  const t = (texto || '').toLowerCase();
  
  // Heurística de tipo (entrada vs saída)
  let tipo = 'saida';
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('recebido')) {
    tipo = 'entrada';
  }

  // Heurística de valor (primeiro valor relevante)
  const valor = parseValor(texto);

  // Heurística de data
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);

  // Heurística de categoria
  let categoria = 'geral';
  if (t.includes('alimentação') || t.includes('restaurante')) categoria = 'alimentação';
  else if (t.includes('serviço') || t.includes('software')) categoria = 'serviço';
  else if (t.includes('fornecedor')) categoria = 'fornecedor';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: t.substring(0, 50) + (t.length > 50 ? '...' : ''),
    confianca: 0.5 // Base heurística baixa
  };
}

/**
 * Ponto de entrada para ler documentos.
 * No futuro, integrará OCR e IA.
 */
export async function lerDocumento(arquivoOuTexto) {
  // AQUI: Adicionar chamada de OCR/IA no futuro
  return interpretarTexto(arquivoOuTexto);
}
