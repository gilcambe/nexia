import { lerExtrato } from '../apps/contabilidade/src/lib/conciliacao';
import * as XLSX from 'xlsx';

/**
 * Ponto único para ler arquivos de extrato.
 * Detecta o formato e chama o motor apropriado.
 */
export async function lerArquivoExtrato(file) {
  const nome = file.name.toLowerCase();
  
  // PDF (marca como ponto de entrada para IA futura)
  if (nome.endsWith('.pdf')) {
    return 'precisa de conferência';
  }

  // XLSX ou CSV
  const arrayBuffer = await file.arrayBuffer();
  const data = new Uint8Array(arrayBuffer);
  const workbook = XLSX.read(data, { type: 'array' });
  
  // Pega a primeira planilha
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Converte para CSV string para reusar o lerExtrato existente
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  
  return lerExtrato(csv, 'csv');
}
