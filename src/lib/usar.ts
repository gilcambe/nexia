import { useState, useEffect } from 'react';
// @ts-ignore
import * as dados from './dados.js';

export function useLoja() {
  const [, setVersao] = useState(0);

  useEffect(() => {
    if (typeof (dados as any).assinar === 'function') {
      const cancelar = (dados as any).assinar(() => {
        setVersao((v) => v + 1);
      });
      return () => {
        if (typeof cancelar === 'function') {
          cancelar();
        }
      };
    }
  }, []);

  const listaEmpresas = typeof (dados as any).empresas === 'function'
    ? (dados as any).empresas()
    : Array.isArray((dados as any).empresas)
      ? (dados as any).empresas
      : [];

  const empresasFn: any = (...args: any[]) => {
    return typeof (dados as any).empresas === 'function' ? (dados as any).empresas(...args) : listaEmpresas;
  };

  Object.defineProperty(empresasFn, 'length', {
    value: listaEmpresas.length,
    writable: false,
    configurable: true,
  });

  for (let i = 0; i < listaEmpresas.length; i++) {
    empresasFn[i] = listaEmpresas[i];
  }

  empresasFn[Symbol.iterator] = function* () {
    for (const item of listaEmpresas) {
      yield item;
    }
  };

  empresasFn.map = (...args: any[]) => listaEmpresas.map(...args);
  empresasFn.filter = (...args: any[]) => listaEmpresas.filter(...args);
  empresasFn.find = (...args: any[]) => listaEmpresas.find(...args);
  empresasFn.forEach = (...args: any[]) => listaEmpresas.forEach(...args);
  empresasFn.some = (...args: any[]) => listaEmpresas.some(...args);
  empresasFn.every = (...args: any[]) => listaEmpresas.every(...args);
  empresasFn.reduce = (...args: any[]) => listaEmpresas.reduce(...args);

  return {
    ...dados,
    empresas: empresasFn,
    listaEmpresas,
    empresa: (dados as any).empresa,
    salvarEmpresa: (dados as any).salvarEmpresa,
    apagarEmpresa: (dados as any).apagarEmpresa,
    lancamentos: (dados as any).lancamentos,
    salvarLancamento: (dados as any).salvarLancamento,
    apagarLancamento: (dados as any).apagarLancamento,
    relatorio: (dados as any).relatorio,
    resumoPainel: (dados as any).resumoPainel,
    assinar: (dados as any).assinar,
    obrigacoesStatus: (dados as any).obrigacoesStatus,
    salvarStatusObrigacao: (dados as any).salvarStatusObrigacao,
    marcarObrigacaoFeita: (dados as any).marcarObrigacaoFeita,
    marcarObrigacaoLembrar: (dados as any).marcarObrigacaoLembrar,\n    obrigacoesDoMes: (dados as any).obrigacoesDoMes,
  };
}

export default useLoja;
