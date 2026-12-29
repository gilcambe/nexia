# KERNEX Contabilidade

Sistema de gestão contábil simplificada para pequenas empresas.

## Diferenciais
- **Documento vira lançamento**: Suba notas ou recibos e o sistema sugere o lançamento automaticamente.

## Arquitetura
- `src/lib/contabilidade.js`: Regras de negócio, cálculos e regimes fiscais.
- `src/lib/dados.js`: Persistência local (browser) e integração de dados.
- `src/lib/formato.js`: Utilitários de formatação de moeda e datas.
- `apps/contabilidade/src/lib/documentos.js`: Motor de interpretação de documentos (heurística).
- `apps/contabilidade/src/pages/Documentos.tsx`: Tela de conferência de documentos e criação de lançamentos.
- `tests/unit/contabilidade-documentos.test.js`: Testes automatizados da heurística de documentos.
