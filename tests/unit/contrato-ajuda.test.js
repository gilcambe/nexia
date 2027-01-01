// tests/unit/ajuda.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

// importar a função que foi adicionada
const { registrarProventoPrevisto } = require('../../netlify/functions/prumo-lib/ajuda.js');

// helper para criar um banco de dados falso em memória (simula a interface usada pela função)
function criarDbFake() {
  const colecoes = {};
  return {
    colecao(nome) {
      if (!colecoes[nome]) colecoes[nome] = [];
      return {
        inserir(item) {
          colecoes[nome].push(item);
          return Promise.resolve(item);
        },
        buscar(filtro) {
          return Promise.resolve(colecoes[nome].filter(filtro));
        },
        limpar() {
          colecoes[nome] = [];
        },
        todos() {
          return Promise.resolve([...colecoes[nome]]);
        }
      };
    },
    // expõe o estado interno apenas para inspeção nos testes
    _estado: colecoes
  };
}

// Fixture de provento típico
test('registrar provento previsto - caso comum', async t => {
  const db = criarDbFake();
  const ativo = {
    id: 'fii-123',
    nome: 'FII FICTICIO',
    cotas: 100,
    provento: {
      dataCom: '2024-11-01',
      dataPagamento: '2024-11-15',
      valorPorCota: 0.80,
      fonte: 'Yahoo'
    }
  };

  await registrarProventoPrevisto({ db, ativo });

  const registros = await db.colecao('receitas').todos();
  assert.equal(registros.length, 1, 'deve ter criado um registro');
  const rec = registros[0];
  assert.equal(rec.id, 'fii-123-2024-11-15', 'id determinístico correto');
  assert.equal(rec.categoria, 'Proventos');
  assert.equal(rec.origem, 'provento');
  assert.equal(rec.valor, 80.00);
  assert.equal(rec.data, '2024-11-15');
});

// Caso de borda: ativo sem fonte de provento
test('registrar provento previsto - sem fonte', async t => {
  const db = criarDbFake();
  const ativo = {
    id: 'fii-456',
    nome: 'FII SEM FONTE',
    cotas: 50,
    provento: {
      dataCom: '2024-12-01',
      dataPagamento: '2024-12-10',
      valorPorCota: 1.20,
      // fonte ausente intencionalmente
    }
  };

  await registrarProventoPrevisto({ db, ativo });
  const registros = await db.colecao('receitas').todos();
  // deve criar registro mesmo sem fonte, mas campo fonte deve ser "sem dado de provento"
  assert.equal(registros.length, 1);
  const rec = registros[0];
  assert.equal(rec.fonte, 'sem dado de provento');
});

// Entrada inválida: objeto ativo incompleto
test('registrar provento previsto - entrada inválida', async t => {
  const db = criarDbFake();
  const ativo = { id: 'invalido' }; // faltam campos necessários
  let erro = null;
  try {
    await registrarProventoPrevisto({ db, ativo });
  } catch (e) {
    erro = e;
  }
  assert.ok(erro instanceof Error, 'deve lançar erro para entrada inválida');
});
