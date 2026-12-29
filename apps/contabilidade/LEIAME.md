# KERNEX Contabilidade

O KERNEX Contabilidade é uma solução focada em gestão fiscal e contábil, permitindo o acompanhamento de empresas, lançamentos financeiros e obrigações tributárias.

## Diferencial: Documento vira Lançamento
A principal funcionalidade é a conversão automática (via leitura heurística ou IA) de documentos (notas, recibos) em lançamentos contábeis.

- **Leitura**: O sistema analisa o texto do arquivo ou texto colado, extraindo valor, data, tipo e categoria.
- **Conferência**: O contador revisa a sugestão antes de criar o lançamento.
- **Integração**: Os lançamentos confirmados são salvos diretamente na base de dados da empresa selecionada.

## Como funciona (API)
- `src/lib/dados.js`: Camada de persistência (armazenamento local).
- `src/lib/contabilidade.js`: Regras de negócio (cálculos, regimes tributários).
- `apps/contabilidade/src/lib/documentos.js`: Módulo de interpretação de documentos.

## Testes
Os testes garantem a integridade da conversão de documentos e o isolamento dos dados entre empresas.
