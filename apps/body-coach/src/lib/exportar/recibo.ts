import { gerarPdf } from './pdfSimples';
import { reais } from '../ferramentas/pix';

// Recibo simples da mensalidade (não é nota fiscal).
export function recibo({ aluno, profissional, valor, mes, hoje }: { aluno: string; profissional: string; valor: number; mes: string; hoje: string }) {
  const data = hoje.split('-').reverse().join('/');
  const texto = `Recebi de ${aluno} o valor de ${reais(valor)}, referente ao acompanhamento de ${mes}.`;
  const pdf = gerarPdf('Recibo de pagamento', `${reais(valor)}  ·  ${data}`, [
    { texto, antes: 16 }, { texto: `Emitido em ${data}.`, antes: 10 }, { texto: profissional, negrito: true, antes: 40 }, { texto: 'Profissional responsável', cinza: true },
    { texto: 'Este recibo não substitui a nota fiscal.', cinza: true, antes: 24 },
  ]);
  return { pdf, texto: `*Recibo de pagamento*\n${texto}\n${data}\n${profissional}` };
}
