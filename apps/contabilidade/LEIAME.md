# KERNEX Contabilidade

Módulo de contabilidade do Cortex KERNEX. Fundação no PR #4770, esta parte adiciona o controle de obrigações fiscais.

## Estrutura

- `src/lib/dados.js` — empresas(), empresa(id), salvarEmpresa, apagarEmpresa, lancamentos(empresaId), salvarLancamento, apagarLancamento, relatorio(empresaId,ano,mes), resumoPainel(), assinar(fn).
- `src/lib/contabilidade.js` — REGIMES, novaEmpresa, novoLancamento, lancamentosDaEmpresa, relatorioMes, ALIQUOTA_ESTIMADA.
- `src/lib/formato.js` — dinheiro, dataCurta, hoje, MESES.
- `src/lib/obrigacoes.js` — obrigacoesDoMes(regime, ano, mes): lista de obrigações do mês para o regime (`simples` | `presumido`), cada uma `{ nome, vencimento: 'AAAA-MM-DD', descricao }`. Modelo honesto de prazos (sem valores de imposto): Simples Nacional → DAS dia 20, DCTFWeb/FGTS/eSocial em datas padrão; Presumido → DARF IRPJ/CSLL trimestral, PIS/COFINS dia 25, etc. Regime inválido cai em Simples.
- `src/lib/usar.ts` — hook useLoja().
- `src/lib/documentos.js` — interpretarTexto(texto) e lerDocumento(arquivoOuTexto): interpreta notas e recibos por heurística (maior valor, data, tipo por palavra-chave), preparado para OCR/IA no futuro.
- `src/App.tsx` — rotas e menu.
- `src/components/Marca.tsx` — logo.
- `src/pages/Obrigacoes.tsx` — lista/agenda de obrigações do mês com status (a vencer / vencido / feito), botão "marcar como feito" e "lembrar". Mostra por empresa ou todas.
- `src/pages/Documentos.tsx` — tela de leitura e confirmação de documentos ("a IA sugere; você confere e confirma").

## Documentos

Diferencial do KERNEX Contabilidade: recibo ou nota vira lançamento.
O arquivo `documentos.js` é puro (sem DOM) para execução em Node.js ou navegador. Possui a função `interpretarTexto` (heurística de valor, data e tipo por palavras-chave) e o ponto único assíncrono `lerDocumento`, onde a IA/OCR real será conectada futuramente.
A tela `Documentos.tsx` permite selecionar a empresa, colar o texto ou enviar arquivo, conferir/editar a sugestão e confirmar a gravação como receita ou despesa na empresa escolhida sem vazar para outras.

## Obrigações

O arquivo `obrigacoes.js` é puro (sem DOM), ideal para testes unitários no Node. A tela `Obrigacoes.tsx` consome as empresas de `dados.js`, exibe as obrigações do mês e permite marcar como feito (persistido em `dados.js`/localStorage por ora; aviso real entra depois).

## Rotas

- `/documentos` — leitura de documentos fiscais e conversão em lançamentos.
- `/obrigacoes` — agenda de obrigações, item "Obrigações" no menu (menu mantido enxuto).

## Testes

Executar `npm test` na raiz do projeto. Novos testes em `tests/unit`.
