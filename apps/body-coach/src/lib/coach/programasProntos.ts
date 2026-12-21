// Programas prontos KERNEX (21/12/2026): 3 programas de 8 semanas que qualquer coach copia para a própria conta,
// revisa, coloca o nome e o CREF de quem assina e vende na loja, na Hotmart ou na Kiwify.
import LISTA from './programasProntos.json';
import { EXERCICIOS } from '../exerciseDb';
import type { FichaCoach } from './fichaCoach';

export interface ProgramaPronto {
  chave: string; titulo: string; semanas: number; preco: number; publico: string; promessa: string; descricao: string;
  frequencia: string; progressao: string; cuidados: string;
  ficha: { nome: string; obs: string; dias: { titulo: string; exercicios: { nome: string; grupo: string; series: number; reps: string; descanso: number; obs?: string }[] }[] };
}

export const PROGRAMAS_PRONTOS = LISTA as ProgramaPronto[];

// Exercício do banco do app ganha o id (vídeo e troca funcionam); os outros entram com o nome.
const idDoBanco = new Map(EXERCICIOS.map((e) => [e.nome, e.id]));

export function fichaDoPronto(p: ProgramaPronto): FichaCoach {
  return {
    nome: p.ficha.nome,
    obs: p.ficha.obs,
    dias: p.ficha.dias.map((d) => ({
      titulo: d.titulo,
      exercicios: d.exercicios.map((x) => ({ id: idDoBanco.get(x.nome) || '', nome: x.nome, grupo: x.grupo, series: x.series, reps: x.reps, descanso: x.descanso, carga: '', obs: x.obs || '' })),
    })),
  };
}

// Texto da loja: descrição + para quem é + como treinar + cuidados (a pessoa lê antes de comprar).
export const descricaoDoPronto = (p: ProgramaPronto) =>
  `${p.descricao}\n\nPara quem é: ${p.publico}\nCuidados: ${p.cuidados}`.slice(0, 600);
