'use strict';
// Demonstração interna do Finance: pessoa fictícia montada pelas próprias regras do app, sem tocar o banco real.
const test = require('node:test'); const assert = require('node:assert/strict');
const P = require('../../netlify/functions/prumo.js'), D = require('../../netlify/functions/prumo-lib/demonstracao.js');
const CHAVE = 'k'.repeat(43); let usouReal = 0;
P.deps.db = () => { usouReal++; throw new Error('banco real não pode ser usado na demonstração'); };
const pedir = async (body, chave = CHAVE) => { const r = await P.handler({ httpMethod: 'POST', headers: { authorization: 'Bearer demo.' + chave, 'cf-connecting-ip': '1.1.1.1' }, body: JSON.stringify(body) }); return [r.statusCode, JSON.parse(r.body)]; };
test.beforeEach(() => { process.env.PRUMO_DEMO = CHAVE; D.esquecer(); });

test('sem a chave certa (ou sem segredo no servidor) ninguém entra', async () => {
  assert.equal((await pedir({ acao: 'conta_listar' }, 'e'.repeat(43)))[0], 401);
  process.env.PRUMO_DEMO = ''; assert.equal((await pedir({ acao: 'conta_listar' }))[0], 401);
  delete process.env.PRUMO_DEMO; assert.equal((await pedir({ acao: 'conta_listar' }))[0], 401);
});
test('as telas principais abrem com dados, em qualquer dia do mês, sem tocar o banco real', async () => {
  for (const d of ['2026-12-27', '2027-01-01', '2027-02-28', '2027-03-31']) {
    D.esquecer(); P.deps.agora = () => new Date(d + 'T12:00:00Z');
    for (const [acao, campo] of [['conta_listar'], ['carteira_listar', 'itens'], ['cartao_listar'], ['divida_listar'], ['objetivo_listar'], ['lanc_listar'], ['painel_resumo'], ['inicio_resumo'], ['fluxo_visao'], ['pontos_listar'], ['meu_plano']]) {
      const [st, r] = await pedir({ acao }); assert.equal(st, 200, `${d} ${acao} ${JSON.stringify(r).slice(0, 200)}`); if (campo) assert.ok(r[campo].length >= 5);
    }
  }
  assert.equal(usouReal, 0);
});
test('gravar funciona e fica só na demonstração; ligações com o mundo real ficam desligadas', async () => {
  P.deps.agora = () => new Date('2026-12-27T12:00:00Z');
  assert.equal((await pedir({ acao: 'conta_salvar', nome: 'Nova', tipo: 'digital', saldo: 10 }))[0], 200);
  assert.ok(JSON.stringify((await pedir({ acao: 'conta_listar' }))[1]).includes('Nova'));
  for (const acao of ['pluggy_token', 'familia_convidar', 'ajuda_enviar', 'alertas_enviar_email', 'captura_link', 'suporte_autorizar', 'openfinance_conectar']) assert.equal((await pedir({ acao }))[0], 403, acao);
  assert.equal((await pedir({ acao: 'meus_dados_apagar', confirmacao: 'APAGAR' }))[0], 200); assert.equal(usouReal, 0);
});
