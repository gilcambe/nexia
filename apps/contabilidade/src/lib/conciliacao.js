// apps/contabilidade/src/lib/conciliacao.js
// Motor de conciliação bancária puro: lê extratos (CSV/OFX simulados ou parseados),
// concilia com lançamentos contábeis, gera fila de exceções e agrupa por contraparte.
// Integrado com o classificador contábil inteligente.

import { sugerirConta, aprender } from './classificacao.js';
import { lerArquivoExtrato as lerDoMotor } from '../../../../src/lib/importar.js';

function normalizarTexto(texto) {
  if (texto == null) return '';
  return String(texto)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function parsearData(str) {
  if (!str) return new Date().toISOString().slice(0, 10);
  const s = String(str).trim();
  // Formato AAAA-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // Formato DD/MM/AAAA
  const partes = s.split('/');
  if (partes.length === 3) {
    return `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`;
  }
  return s;
}

/**
 * Lê extrato em formato texto (CSV simples ou OFX simplificado)
 * e devolve array de movimentações padronizadas.
 */
function lerExtrato(conteudoTexto, formato = 'csv') {
  if (!conteudoTexto || typeof conteudoTexto !== 'string') return [];
  const linhas = conteudoTexto.split(/\r?\n/);
  const movimentacoes = [];

  if (formato.toLowerCase() === 'ofx') {
    // Parser OFX básico simplificado para testes e uso leve
    let dataAtual = '';
    let valorAtual = 0;
    let descAtual = '';
    let docAtual = '';

    for (const linha of linhas) {
      const l = linha.trim();
      if (l.startsWith('<DTPOSTED>')) {
        const raw = l.replace('<DTPOSTED>', '').replace('</DTPOSTED>', '').trim();
        if (raw.length >= 8) {
          dataAtual = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
        }
      } else if (l.startsWith('<TRNAMT>')) {
        valorAtual = parseFloat(l.replace('<TRNAMT>', '').replace('</TRNAMT>', '').trim()) || 0;
      } else if (l.startsWith('<MEMO>') || l.startsWith('<NAME>')) {
        const tag = l.startsWith('<MEMO>') ? 'MEMO' : 'NAME';
        descAtual = l.replace(`<${tag}>`, '').replace(`</${tag}>`, '').trim();
      } else if (l.startsWith('</STMTTRN>')) {
        if (dataAtual || valorAtual !== 0) {
          movimentacoes.push({
            id: 'mov_' + Math.random().toString(36).slice(2, 9),
            data: parsearData(dataAtual),
            descricao: descAtual || 'Transação OFX',
            contraparte: descAtual || 'Desconhecido',
            valor: Math.abs(valorAtual),
            tipo: valorAtual < 0 ? 'saida' : 'entrada',
            documento: docAtual,
          });
        }
        dataAtual = '';
        valorAtual = 0;
        descAtual = '';
        docAtual = '';
      }
    }
    return movimentacoes;
  }

  // Padrão CSV: data,descricao,valor,contraparte (com ou sem cabeçalho)
  let primeira = true;
  for (const linha of linhas) {
    if (!linha.trim()) continue;
    const colunas = linha.split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
    
    if (primeira && (normalizarTexto(colunas[0]).includes('data') || normalizarTexto(colunas[1]).includes('desc'))) {
      primeira = false;
      continue;
    }
    primeira = false;

    if (colunas.length >= 3) {
      const data = parsearData(colunas[0]);
      const descricao = colunas[1] || '';
      const valorNum = parseFloat(String(colunas[2]).replace(',', '.')) || 0;
      const contraparte = colunas[3] || descricao || 'Diversos';

      movimentacoes.push({
        id: 'mov_' + Math.random().toString(36).slice(2, 9),
        data,
        descricao,
        contraparte,
        valor: Math.abs(valorNum),
        tipo: valorNum < 0 ? 'saida' : 'entrada',
      });
    }
  }

  return movimentacoes;
}

/**
 * Realiza a conciliação entre movimentações de extrato e lançamentos contábeis já existentes.
 */
function conciliar(movimentacoes = [], lancamentosExistentes = [], historico = {}, regras = {}) {
 movimentacoes = Array.isArray(movimentacoes) ? movimentacoes : [];
 lancamentosExistentes = Array.isArray(lancamentosExistentes) ? lancamentosExistentes : [];

 const conciliados = [];
 const excecoes = [];

 const mapaLancamentos = new Map();
 for (const l of lancamentosExistentes) {
   if (!l) continue;
   const chave = `${String(l.data).slice(0, 10)}_${Math.round(Number(l.valor || 0) * 100)}`;
   if (!mapaLancamentos.has(chave)) {
     mapaLancamentos.set(chave, []);
   }
   mapaLancamentos.get(chave).push(l);
 }

 for (const mov of movimentacoes) {
   const chaveMov = `${String(mov.data).slice(0, 10)}_${Math.round(Number(mov.valor || 0) * 100)}`;
   const candidatos = mapaLancamentos.get(chaveMov);

   if (candidatos && candidatos.length > 0) {
     const lancamentoMatch = candidatos.shift();
     conciliados.push({
       movimentacao: mov,
       lancamento: lancamentoMatch,
       status: 'conciliado',
     });
   } else {
     // Sem match direto: vai para a fila de exceções com sugestão inteligente de conta
     const sugestao = sugerirConta(mov, historico, regras);
     excecoes.push({
       movimentacao: mov,
       sugestao,
       status: 'pendente',
     });
   }
 }

 return {
   conciliados,
   excecoes,
   totalMovimentacoes: movimentacoes.length,
   totalConciliados: conciliados.length,
   totalExcecoes: excecoes.length,
 };
}

/**
 * Retorna itens da fila de exceções.
 */
function filaExcecoes(movimentacoes = [], lancamentosExistentes = [], historico = {}, regras = {}) {
  const resultado = conciliar(movimentacoes, lancamentosExistentes, historico, regras);
  return resultado.excecoes;
}

/**
 * Agrupa movimentações por contraparte para facilitar análise em lote.
 */
function porContraparte(movimentacoes = []) {
  const grupos = {};
  for (const mov of movimentacoes) {
    if (!mov) continue;
    const cp = mov.contraparte || 'Diversos';
    if (!grupos[cp]) {
      grupos[cp] = { contraparte: cp, movimentacoes: [], total: 0 };
    }
    grupos[cp].movimentacoes.push(mov);
    grupos[cp].total += Number(mov.valor || 0);
  }
  return Object.values(grupos);
}

/**
 * Lê arquivo de extrato (.xlsx, .csv, .ofx, .pdf)
 * Ponto único de entrada para arquivos.
 */
/**
 * Lê arquivo de extrato (.xlsx, .csv, .ofx, .pdf)
 * Ponto único de entrada para arquivos.
 */
/**
 * Lê arquivo de extrato (.xlsx, .csv, .ofx, .pdf)
 * Ponto único de entrada para arquivos.
 * Se PDF for difícil, retorna marcação para IA.
 */
async function lerArquivoExtrato(arquivo) {
  if (!arquivo) return { erro: 'Arquivo inválido' };

  const nome = arquivo.name || '';
  const ext = nome.split('.').pop().toLowerCase();

  try {
    if (ext === 'pdf') {
      return { erro: 'precisa de conferência', mensagem: 'PDFs escaneados exigem análise via IA ainda não disponível.' };
    }

    const resultado = await lerDoMotor(arquivo);
    if (resultado && resultado.erro) return { erro: resultado.erro };

    return Array.isArray(resultado) ? resultado : [];
  } catch (e) {
    return { erro: 'Erro ao processar arquivo: ' + e.message };
  }
}

module.exports = {
  lerExtrato,
  lerArquivoExtrato,
  conciliar,
  filaExcecoes,
  porContraparte,
  sugerirConta,
  aprender,
};
