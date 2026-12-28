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

## O que falta (próximos contratos do Cortex)
1. **Caixa de documentos**: subir foto/PDF → IA lê (OCR+IA) → sugere lançamento classificado; o contador confirma. Usar a fila de IAs grátis com reservas.
2. **Agenda de obrigações**: prazos por regime, lembrete automático (`avisar(...)`), aviso ao cliente.
3. **Portal do cliente**: a empresa envia documento e vê relatórios; acesso separado.
4. **Backend Firebase**: trocar `src/lib/dados.js` por coleções por escritório/empresa, respeitando limite grátis (cache, paginação).

## Regras (não quebrar)
- NÃO emitir NF-e/SPED nem transmitir à Receita — isso é integração futura; quem apura e assina é o contador. Deixar isso claro na tela.
- Só dados de teste. Nada pago. Logo oficial KERNEX. Domínio final `contabilidade.kernex.com.br`.
