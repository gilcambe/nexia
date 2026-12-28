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

export default {
  MESES,
  dinheiro,
  dataCurta,
  hoje,
  dataParaISO,
  parseData,
};

export function parseData(valor) {
  if (!valor) return '';
  const match = String(valor).match(/(\d{2})[/-](\d{2})[/-](\d{4})/);
  if (match) {
    const [_, d, m, y] = match;
    return `${y}-${m}-${d}`;
  }
  const d = new Date(valor);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function dataParaISO(valor) {
  if (!valor) return '';
  const d = new Date(valor);
  if (isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}
