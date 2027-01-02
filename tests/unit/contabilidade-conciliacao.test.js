'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('node:url');
const mod = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'apps/contabilidade/src/lib/conciliacao.js')).href);

test('CONCILIAÇÃO: lê valores em vários formatos', async () => {
  const { lerValor } = await mod();
  assert.strictEqual(lerValor('1.234,56'), 1234.56);
  assert.strictEqual(lerValor('R$ 2.000,00'), 2000);
  assert.strictEqual(lerValor('-50,00'), -50);
  assert.strictEqual(lerValor('1234.56'), 1234.56);
});

test('CONCILIAÇÃO: lê extrato CSV (entrada + / saída -)', async () => {
  const { lerExtrato } = await mod();
  const csv = '2026-12-03;Cliente ABC;8200,00\n2026-12-05;Fornecedor Farinha;-3200,00';
  const m = lerExtrato(csv);
  assert.strictEqual(m.length, 2);
  assert.strictEqual(m[0].tipo, 'entrada');
  assert.strictEqual(m[0].valor, 8200);
  assert.strictEqual(m[1].tipo, 'saida');
  assert.strictEqual(m[1].valor, -3200);
});

test('CONCILIAÇÃO: lê extrato OFX', async () => {
  const { lerExtrato } = await mod();
  const ofx = '<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261203<TRNAMT>8200.00<MEMO>Cliente ABC</STMTTRN><STMTTRN><DTPOSTED>20261205<TRNAMT>-3200.00<MEMO>Farinha</STMTTRN>';
  const m = lerExtrato(ofx);
  assert.strictEqual(m.length, 2);
  assert.strictEqual(m[0].data, '2026-12-03');
  assert.strictEqual(m[0].valor, 8200);
  assert.strictEqual(m[1].valor, -3200);
});

test('CONCILIAÇÃO: casa extrato × lançamentos, aponta sobras e a diferença', async () => {
  const { conciliar } = await mod();
  const extrato = [
    { data: '2026-12-03', valor: 8200, tipo: 'entrada', descricao: 'Cliente ABC' },
    { data: '2026-12-05', valor: -3200, tipo: 'saida', descricao: 'Farinha' },
    { data: '2026-12-09', valor: -500, tipo: 'saida', descricao: 'Taxa banco' }, // sem lançamento
  ];
  const lancs = [
    { data: '2026-12-03', valor: 8200, tipo: 'entrada', categoria: 'Vendas' },
    { data: '2026-12-06', valor: 3200, tipo: 'saida', categoria: 'Fornecedores' }, // 1 dia de diferença: casa
    { data: '2026-12-20', valor: 999, tipo: 'entrada', categoria: 'Outro' },       // não achou no extrato
  ];
  const r = conciliar(extrato, lancs, { janelaDias: 3 });
  assert.strictEqual(r.casados.length, 2);
  assert.strictEqual(r.soNoBanco.length, 1);
  assert.strictEqual(r.soNoBanco[0].valor, -500);
  assert.strictEqual(r.soNoSistema.length, 1);
  assert.strictEqual(r.soNoSistema[0].valor, 999);
  assert.strictEqual(r.saldoExtrato, 4500);   // 8200 - 3200 - 500
  assert.strictEqual(r.saldoSistema, 5999);   // 8200 - 3200 + 999
  assert.strictEqual(r.diferenca, -1499);     // 4500 - 5999
});

test('CONCILIAÇÃO: valor igual mas fora da janela de dias não casa', async () => {
  const { conciliar } = await mod();
  const r = conciliar(
    [{ data: '2026-12-01', valor: 100, tipo: 'entrada' }],
    [{ data: '2026-12-20', valor: 100, tipo: 'entrada' }],
    { janelaDias: 3 },
  );
  assert.strictEqual(r.casados.length, 0);
  assert.strictEqual(r.soNoBanco.length, 1);
  assert.strictEqual(r.soNoSistema.length, 1);
});

test('CONCILIAÇÃO: fila de exceções e agrupamento por contraparte', async () => {
  const { conciliar, filaExcecoes, porContraparte } = await mod();
  const extrato = [
    { data: '2026-12-03', valor: 1000, tipo: 'entrada', descricao: 'Cliente X' },
    { data: '2026-12-04', valor: 1000, tipo: 'entrada', descricao: 'Cliente X' },
    { data: '2026-12-10', valor: -77, tipo: 'saida', descricao: 'Tarifa' },
  ];
  const lancs = [
    { data: '2026-12-03', valor: 1000, tipo: 'entrada', categoria: 'Cliente X' },
    { data: '2026-12-04', valor: 1000, tipo: 'entrada', categoria: 'Cliente X' },
  ];
  const r = conciliar(extrato, lancs);
  const fila = filaExcecoes(r);
  assert.strictEqual(fila.length, 1);
  assert.strictEqual(fila[0].origem, 'banco');
  const grupos = porContraparte(r);
  assert.strictEqual(grupos[0].contraparte, 'Cliente X');
  assert.strictEqual(grupos[0].itens, 2);
  assert.strictEqual(grupos[0].total, 2000);
});
