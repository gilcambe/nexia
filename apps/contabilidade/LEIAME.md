# KERNEX Contabilidade

Produto do portfólio KERNEX para **escritórios de contabilidade**. Esta é a **fundação** (feita pelo Claude/PC3) — base pronta para o Cortex preencher os módulos restantes sob contrato.

## O que já funciona (demo com dados de teste)
- **Abertura KERNEX** (`src/abertura.ts`) e logo oficial (`src/components/Marca.tsx`).
- **Início = painel** (`src/pages/Painel.tsx`): empresas, documentos a revisar, imposto estimado.
- **Empresas** (`src/pages/Empresas.tsx`): cadastrar, editar e apagar — isoladas entre si.
- **Lançamentos / livro-caixa** (`src/pages/Lancamentos.tsx`): criar, editar, apagar; relatório do mês (entradas, saídas, resultado, imposto estimado por regime).
- **Núcleo puro e testado** (`src/lib/contabilidade.js`): isolamento entre empresas e cálculos. Teste: `tests/unit/contabilidade-nucleo.test.js`.
- **Armazenamento da demo** (`src/lib/dados.js`): localStorage com dados de TESTE. Trocar por Firebase depois **sem mudar as telas** (mesma API: `empresas()`, `salvarEmpresa`, `lancamentos()`, `salvarLancamento`, `relatorio()`).

## Rodar
```
npm install
npm run dev     # http://localhost:3001/contabilidade/
npm run build
```

## Conciliação (o CORAÇÃO do produto — pedido real da contadora)
A dor dela é o limite da IA de chat. A solução: a **conta exata em código, sem limite**; a IA entra só nos PDFs difíceis depois.
- `src/lib/conciliacao.js` (puro, testado em `tests/unit/contabilidade-conciliacao.test.js`): `lerExtrato` (CSV `data;descrição;valor` e OFX), `conciliar` (casa extrato × lançamentos por valor + tipo + data próxima, aponta sobras dos dois lados, saldos e diferença), `filaExcecoes`, `porContraparte` (o efeito das "377 abas").
- `src/pages/Conciliacao.tsx`: cola o extrato → casados por contraparte, saldos, diferença e fila de exceções. No menu.

## O que falta (próximos contratos do Cortex)
Sobre a conciliação (o que a contadora pediu, por ordem de valor):
1. **Classificação automática que aprende**: conta reduzida por regras + histórico das correções; fila de exceções com conta sugerida (reusa `conciliacao.js`).
2. **Importar de verdade**: Excel/`.xlsx` e PDF de extrato (hoje só CSV/OFX colado); IA só no PDF difícil.
3. **Fiscal × contábil**: importar o balancete/razão e os livros fiscais e apontar a diferença e a causa (ex.: CFOP sem ICMS), como no caso dos R$ 2,18 dela.
4. **Exportar no layout do sistema contábil do escritório** (precisa do modelo dela).

Resto do produto:
5. **Caixa de documentos**: subir foto/PDF → IA lê (OCR+IA) → sugere lançamento classificado; o contador confirma.
6. **Agenda de obrigações**: prazos por regime, lembrete automático (`avisar(...)`).
7. **Portal do cliente**: a empresa envia documento e vê relatórios; acesso separado.
8. **Backend Firebase**: trocar `src/lib/dados.js` por coleções por escritório/empresa (cache, paginação).

Segredo da contadora: nunca expor que ela usa IA nem que paga do bolso; não nomear empresas/clientes reais. Só dados fictícios na demo.

## Regras (não quebrar)
- NÃO emitir NF-e/SPED nem transmitir à Receita — isso é integração futura; quem apura e assina é o contador. Deixar isso claro na tela.
- Só dados de teste. Nada pago. Logo oficial KERNEX. Domínio final `contabilidade.kernex.com.br`.
