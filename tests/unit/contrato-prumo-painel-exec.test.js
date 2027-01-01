// tests/unit/prumo-painel-exec.test.js
const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const sol = require('../../prumo/painel-exec.js');

describe('painel-exec módulo', () => {
  let transacoes;

  beforeEach(() => {
    // conjunto de transações estático para todos os testes
    transacoes = [
      { data: '2023-01-10', tipo: 'entrada', valor: 1000, categoria: 'salario', cartao: 'visa', conta: 'corrente' },
      { data: '2023-01-15', tipo: 'saida',   valor: 200,  categoria: 'alimentacao', cartao: 'visa', conta: 'corrente' },
      { data: '2023-02-05', tipo: 'saida',   valor: 150,  categoria: 'transporte', cartao: 'master', conta: 'corrente' },
      { data: '2023-02-20', tipo: 'entrada', valor: 500,  categoria: 'freelance', cartao: 'visa', conta: 'poupanca' },
      { data: '2023-03-01', tipo: 'saida',   valor: 300,  categoria: 'alimentacao', cartao: 'visa', conta: 'corrente' },
      { data: '2023-03-12', tipo: 'saida',   valor: 100,  categoria: 'lazer', cartao: 'master', conta: 'corrente' }
    ];
  });

  test('calcularTotais retorna valores corretos', () => {
    const filtro = { ano: 2023, mes: 1, categoria: null, cartao: null };
    const filtradas = sol.filtrarTransacoes(transacoes, filtro);
    const totais = sol.calcularTotais(filtradas);
    // em janeiro há 1 entrada 1000 e 1 saída 200
    assert.equal(totais.entradas, 1000);
    assert.equal(totais.saidas, 200);
    assert.equal(totais.saldo, 800);
    assert.equal(totais.pctPoupada, 80); // (800/1000)*100
  });

  test('calcularRankingCategorias ordena corretamente', () => {
    const filtro = { ano: 2023, mes: null, categoria: null, cartao: null };
    const filtradas = sol.filtrarTransacoes(transacoes, filtro);
    const ranking = sol.calcularRankingCategorias(filtradas, 3);
    // despesas por categoria: alimentacao 500, transporte 150, lazer 100
    assert.equal(ranking.length, 3);
    assert.equal(ranking[0].categoria, 'alimentacao');
    assert.equal(ranking[0].total, 500);
    assert.equal(ranking[1].categoria, 'transporte');
    assert.equal(ranking[2].categoria, 'lazer');
  });

  test('calcularSemafors gera status verde, amarelo e vermelho', () => {
    const totais = { entradas: 2000, saidas: 1500, saldo: 500, pctPoupada: 25 };
    const categorias = [
      { categoria: 'alimentacao', gastoAtual: 110, media: 100 }, // verde (<=1.10*media)
      { categoria: 'lazer',        gastoAtual: 125, media: 100 }, // amarelo (1.10<gasto<=1.30*media)
      { categoria: 'viagem',       gastoAtual: 140, media: 100 }  // vermelho (>1.30*media)
    ];
    const cartoes = [
      { cartao: 'visa', limite: 0, gasto: 300 },   // limite 0 => sempre verde
      { cartao: 'master', limite: 500, gasto: 260 } // gasto/limite = 0.52 => verde (>=0)
    ];
    const semafors = sol.calcularSemafors(totais, categorias, cartoes, { visa: 0, master: 500 });
    // saldo verde porque >0
    assert.equal(semafors.saldo.status, 'verde');
    // pctPoupada verde porque >=20
    assert.equal(semafors.pctPoupada.status, 'verde');
    // categorias statuses
    const catMap = {};
    semafors.categorias.forEach(c => catMap[c.categoria] = c.status);
    assert.equal(catMap['alimentacao'], 'verde');
    assert.equal(catMap['lazer'], 'amarelo');
    assert.equal(catMap['viagem'], 'vermelho');
    // cartões statuses (ambos verde)
    const cartMap = {};
    semafors.cartoes.forEach(c => cartMap[c.cartao] = c.status);
    assert.equal(cartMap['visa'], 'verde');
    assert.equal(cartMap['master'], 'verde');
  });

  test('gerarInsights não retorna arrays vazios em cenário válido', () => {
    const totais = { entradas: 2000, saidas: 1800, saldo: 200, pctPoupada: 10 };
    const evolucao = [];
    const ranking = [];
    const comparativo = { atual: {}, anterior: {}, mesmoMesAnoPassado: {} };
    const semafors = { saldo: { status: 'amarelo' }, pctPoupada: { status: 'amarelo' }, categorias: [], cartoes: [] };
    const insights = sol.gerarInsights(totais, evolucao, ranking, comparativo, semafors);
    // como saldo positivo, risco deve estar vazio e oportunidades deve conter ao menos 1 item (poupança)
    assert.ok(Array.isArray(insights.riscos));
    assert.ok(insights.riscos.length === 0);
    assert.ok(Array.isArray(insights.oportunidades));
    assert.ok(insights.oportunidades.length > 0);
  });
});
