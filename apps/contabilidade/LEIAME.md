# KERNEX Contabilidade

Módulo de contabilidade do Cortex KERNEX. Fundação no PR #4770, esta parte adiciona o controle de obrigações fiscais.

## Estrutura

- `src/lib/dados.js` — empresas(), empresa(id), salvarEmpresa, apagarEmpresa, lancamentos(empresaId), salvarLancamento, apagarLancamento, relatorio(empresaId,ano,mes), resumoPainel(), assinar(fn).
- `src/lib/contabilidade.js` — REGIMES, novaEmpresa, novoLancamento, lancamentosDaEmpresa, relatorioMes, ALIQUOTA_ESTIMADA.
- `src/lib/conciliacao.js` — lerExtrato(conteudo) (aceita texto bruto), conciliar(lancamentos), filaExcecoes, porContraparte.
- `src/lib/importar.js` — `lerArquivoExtrato(file)`: ponto único para processamento de arquivos (CSV, XLSX, PDF). Detecta o formato, converte para texto e delega ao `lerExtrato` ou marca como 'precisa de conferência' (casos complexos como PDFs escaneados). Usa biblioteca `xlsx` (SheetJS) para planilhas.
- `tests/unit/contabilidade-importar.test.js` — Testes unitários para `importar.js` validando processamento de arquivos (CSV/XLSX) e tratamento robusto de formatos desconhecidos.
- `src/lib/formato.js` — dinheiro, dataCurta, hoje, MESES.
- `src/lib/obrigacoes.js` — obrigacoesDoMes(regime, ano, mes): lista de obrigações do mês para o regime (`simples` | `presumido`), cada uma `{ nome, vencimento: 'AAAA-MM-DD', descricao }`.
- `src/lib/usar.ts` — hook useLoja().
- `src/App.tsx` — rotas e menu.
- `src/components/Marca.tsx` — logo.
- `src/pages/Obrigacoes.tsx` — lista/agenda de obrigações do mês.
- `src/pages/Conciliacao.tsx` — interface de conciliação bancária: colar texto ou subir arquivo (.xlsx, .csv, PDF).

## Conciliação e Importação

O arquivo `obrigacoes.js` é puro (sem DOM), ideal para testes unitários no Node. A tela `Obrigacoes.tsx` consome as empresas de `dados.js`, exibe as obrigações do mês e permite marcar como feito (persistido em `dados.js`/localStorage por ora; aviso real entra depois).

## Rotas

- `/obrigacoes` — agenda de obrigações.
- `/conciliacao` — motor de conciliação bancária, com sugestão inteligente de contas e fila de exceções.

## Classificação Inteligente

O módulo `src/lib/classificacao.js` provê funções `sugerirConta` e `aprender`, utilizando regras de palavra-chave e histórico de correções do contador para automatizar a classificação de movimentações.

As correções são guardadas em `src/lib/dados.js` no localStorage do navegador para aprendizado contínuo. A integração é feita via `src/lib/conciliacao.js`, que alimenta a fila de exceções na tela `src/pages/Conciliacao.tsx`.

## Testes

Executar `npm test` na raiz do projeto. Novos testes em `tests/unit`.
