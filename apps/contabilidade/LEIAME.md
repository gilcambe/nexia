# KERNEX Contabilidade

Sistema de gestão contábil integrada.

## Funcionalidades
- **Gestão de Empresas**: Cadastro e manutenção de dados fiscais (Simples/Presumido).
- **Lançamentos**: Controle de entradas e saídas.
- **Documentos**: Leitura heurística de documentos para automatização de lançamentos.
  - O módulo `apps/contabilidade/src/lib/documentos.js` processa textos ou arquivos.
  - A função `lerDocumento(texto)` interpreta valores, datas e tipos (entrada/saída).
  - Testes unitários disponíveis em `tests/unit/contabilidade-documentos.test.js`.
- **Relatórios**: Apuração mensal de impostos e saldos.

## Desenvolvimento
- **Stack**: React, Vite, TypeScript, Firebase/LocalStorage.
- **Testes**: `npm test` para executar os testes unitários (Node.js).
- **Build**: `npm --prefix apps/contabilidade run build`.
