# KERNEX Contabilidade

Módulo de contabilidade do Cortex KERNEX. Fundação no PR #4770, esta parte adiciona o controle de obrigações fiscais e a leitura de documentos (documento vira lançamento).

## Estrutura

- `src/lib/dados.js` — empresas(), empresa(id), salvarEmpresa, apagarEmpresa, lancamentos(empresaId), salvarLancamento, apagarLancamento, relatorio(empresaId,ano,mes), resumoPainel(), assinar(fn).
- `src/lib/contabilidade.js` — REGIMES, novaEmpresa, novoLancamento, lancamentosDaEmpresa, relatorioMes, ALIQUOTA_ESTIMADA.
- `src/lib/formato.js` — dinheiro, dataCurta, hoje, MESES.
- `src/lib/obrigacoes.js` — obrigacoesDoMes(regime, ano, mes): lista de obrigações do mês para o regime (`simples` | `presumido`), cada uma `{ nome, vencimento: 'AAAA-MM-DD', descricao }`. Modelo honesto de prazos (sem valores de imposto): Simples Nacional → DAS dia 20, DCTFWeb/FGTS/eSocial em datas padrão; Presumido → DARF IRPJ/CSLL trimestral, PIS/COFINS dia 25, etc. Regime inválido cai em Simples.
- `src/lib/documentos.js` — leitura de documento (nota/recibo) para sugestão de lançamento. Puro (sem DOM).
  - `interpretarTexto(texto)` → `{ tipo: 'entrada' | 'saida', valor, data: 'AAAA-MM-DD', categoria, descricao, confianca }`. Hoje é heurística: pega o maior valor em reais, acha a data em vários formatos e usa palavras-chave para tipo/categoria (ex.: "nota fiscal"/"venda" = entrada; "recibo"/"pagamento"/"fornecedor" = saída).
  - `lerDocumento(arquivoOuTexto)` (async) → **ponto único** de leitura. Hoje chama `interpretarTexto`. Quando a IA real (OCR + modelo) entrar, troca-se SÓ esta função — o resto do fluxo (tela, conferência, confirmação) não muda.
- `src/lib/usar.ts` — hook useLoja().
- `src/App.tsx` — rotas e menu.
- `src/components/Marca.tsx` — logo.
- `src/pages/Obrigacoes.tsx` — lista/agenda de obrigações do mês com status (a vencer / vencido / feito), botão "marcar como feito" e "lembrar". Mostra por empresa ou todas.
- `src/pages/Documentos.tsx` — escolher empresa, subir arquivo (imagem/PDF) ou colar texto → a IA sugere os dados → o contador confere/corrige → "Confirmar" cria o lançamento via `salvarLancamento` na empresa escolhida. A tela deixa claro: "a IA sugere; você confere e confirma".

## Obrigações

O arquivo `obrigacoes.js` é puro (sem DOM), ideal para testes unitários no Node. A tela `Obrigacoes.tsx` consome as empresas de `dados.js`, exibe as obrigações do mês e permite marcar como feito (persistido em `dados.js`/localStorage por ora; aviso real entra depois).

## Documentos

O diferencial do produto: **documento vira lançamento**. O contador escolhe a empresa, sobe um arquivo (imagem/PDF) ou cola o texto do recibo/nota, a leitura sugere `{ tipo, valor, data, categoria, descricao }`, ele confere/corrige e confirma — o lançamento é criado só na empresa escolhida. Sem IA ainda: a leitura é por heurística (`interpretarTexto`). A IA real (OCR + modelo) entra depois trocando apenas `lerDocumento`, sem mexer na tela nem no fluxo de confirmação.

## Rotas

- `/obrigacoes` — agenda de obrigações, item "Obrigações" no menu (menu mantido enxuto).
- `/documentos` — leitura de documentos (documento vira lançamento), item "Documentos" no menu.

## Testes

Executar `npm test` na raiz do projeto. Novos testes em `tests/unit` (ex.: `tests/unit/contabilidade-documentos.test.js`).
