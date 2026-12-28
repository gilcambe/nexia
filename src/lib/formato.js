export const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function dinheiro(valor) {
  const n = Number(valor);
  if (isNaN(n)) return 'R$ 0,00';
  const negativo = n < 0;
  const abs = Math.abs(n);
  const partes = abs.toFixed(2).split('.');
  const inteiro = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decimal = partes[1];
  return `${negativo ? '-' : ''}R$ ${inteiro},${decimal}`;
}

export function dataCurta(valor) {
  if (!valor) return '';
  if (typeof valor === 'string') {
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(valor)) return valor;
    const semHora = valor.split('T')[0];
    const partes = semHora.split('-');
    if (partes.length === 3 && partes[0].length === 4) {
      const [ano, mes, dia] = partes;
      return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano}`;
    }
  }
  const d = valor instanceof Date ? valor : new Date(valor);
  if (isNaN(d.getTime())) return '';
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const ano = d.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

export function hoje() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/**
 * Extrai o primeiro valor monetário/número de um texto.
 * Aceita "R$ 1.234,56", "1234,56", "1234.56", "1.234" etc.
 * Usado pela heurística de leitura de documentos (documentos.js).
 */
export function parseValor(texto) {
  if (typeof texto === 'number') return isNaN(texto) ? 0 : texto;
  if (!texto) return 0;
  const s = String(texto);
  const m = s.match(/(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d+(?:[.,]\d{2})?)/);
  if (!m) return 0;
  let v = m[1];
  if (v.includes(',')) {
    v = v.replace(/\./g, '').replace(',', '.');
  }
  const n = Number(v);
  return isNaN(n) ? 0 : n;
}

/**
 * Normaliza uma data em vários formatos para "AAAA-MM-DD".
 * Aceita "AAAA-MM-DD", "DD/MM/AAAA", "DD-MM-AAAA", "DD.MM.AAAA" e Date.
 * Usado pela heurística de leitura de documentos (documentos.js).
 */
export function dataISO(valor) {
  if (!valor) return '';
  if (typeof valor === 'string') {
    const s = valor.trim();
    let m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  const d = valor instanceof Date ? valor : new Date(valor);
  if (isNaN(d.getTime())) return '';
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export default {
  MESES,
  dinheiro,
  dataCurta,
  hoje,
  parseValor,
  dataISO,
};
