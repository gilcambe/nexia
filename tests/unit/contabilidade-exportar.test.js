'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('node:url');

const mod = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'apps/contabilidade/src/lib/exportar.js')).href);

test('lancamentosParaCSV monta cabeçalho e linhas com ; e vírgula decimal', async () => {
  const { lancamentosParaCSV } = await mod();
  const csv = lancamentosParaCSV([
    { data: '2026-05-03', tipo: 'entrada', categoria: 'Vendas', descricao: 'Balcão', valor: 8200 },
    { data: '2026-05-05', tipo: 'saida', categoria: 'Fornecedores', descricao: 'Farinha', valor: 3200.5 },
  ]);
  const linhas = csv.split('\r\n');
  assert.equal(linhas[0], 'Data;Tipo;Categoria;Descrição;Valor');
  assert.equal(linhas[1], '2026-05-03;Entrada;Vendas;Balcão;8200');
  assert.equal(linhas[2], '2026-05-05;Saída;Fornecedores;Farinha;3200,5');
});

test('lancamentosParaCSV protege campos com ; e aspas', async () => {
  const { lancamentosParaCSV } = await mod();
  const csv = lancamentosParaCSV([{ data: '2026-05-03', tipo: 'entrada', categoria: 'A;B', descricao: 'diz "oi"', valor: 1 }]);
  const linha = csv.split('\r\n')[1];
  assert.ok(linha.includes('"A;B"'));
  assert.ok(linha.includes('"diz ""oi"""'));
});

test('obrigacoesParaCSV marca situação feita/pendente', async () => {
  const { obrigacoesParaCSV } = await mod();
  const csv = obrigacoesParaCSV([
    { empresa: 'Padaria', nome: 'DAS', vencimento: '2026-05-20', feita: true, descricao: 'x' },
    { empresa: 'Padaria', nome: 'FGTS', vencimento: '2026-05-20', feita: false, descricao: 'y' },
  ]);
  const linhas = csv.split('\r\n');
  assert.equal(linhas[0], 'Empresa;Obrigação;Vencimento;Situação;Descrição');
  assert.ok(linhas[1].includes(';Feito;'));
  assert.ok(linhas[2].includes(';Pendente;'));
});
