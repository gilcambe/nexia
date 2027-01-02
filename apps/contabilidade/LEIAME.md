# KERNEX Contabilidade

App do contador: empresas-clientes, livro-caixa, conciliação bancária e agenda de
obrigações fiscais. Vite + React + Tailwind. Servido pelo Worker em `/contabilidade/`.

## Telas (`src/pages`)

- `Painel.tsx` — Início: cartões do mês e lista de empresas-clientes.
- `Empresas.tsx` — cadastro de empresas (criar, editar, apagar com confirmação).
- `Lancamentos.tsx` — livro-caixa de uma empresa: entradas/saídas, resultado e imposto
  estimado do mês; exportar em CSV e imprimir/salvar PDF.
- `Conciliacao.tsx` — conciliação banco × sistema: cola o extrato ou sobe arquivo
  (CSV/OFX/TXT), casa os movimentos, mostra a fila de exceções e deixa lançar o que faltou
  já com a categoria sugerida.
- `Obrigacoes.tsx` — agenda de obrigações do mês por empresa, com marcar "feito" e exportar.
- `Entrar.tsx` — login/cadastro (e-mail e senha) de **contador** ou **cliente**.
- `Ajustes.tsx` — conta (entrar/sair, nuvem), cópia de segurança e restaurar (engrenagem, fora do menu).

## Conta e nuvem (`src/lib`)

Login e sincronização reaproveitam o Firebase GRÁTIS do KERNEX (mesmo projeto do Body Coach):
a configuração pública vem do Worker em `/api/firebase-config` (nenhuma chave no código).

- `nuvem.ts` — cliente Firebase (Auth + Firestore), singleton; devolve `null` sem backend
  (prévia local), e aí o app segue só no aparelho.
- `conta.tsx` — `ContaProvider`/`useConta`: `entrar`, `criar(nome, email, senha, papel)`, `sair`.
- `sincronizar.ts` — cada conta guarda TODO o escritório num único documento
  `contabilidade_users/{uid}/estado/atual`; puxa ao entrar e envia (com atraso) a cada mudança.
  Uso mínimo do plano grátis: 1 leitura ao entrar, 1 gravação por alteração.

Regras do Firestore em `firestore.rules` (`contabilidade_users/{uid}`): cada conta só lê/grava o
que é seu. Publicação das regras é **manual** (workflow `publicar-regras`).

## Regras puras (`src/lib`) — sem tela nem banco, testáveis no node

- `contabilidade.js` — REGIMES, `novaEmpresa`, `novoLancamento`, `relatorioMes`, `ALIQUOTA_ESTIMADA`.
- `conciliacao.js` — `lerExtrato` (OFX/CSV em texto), `conciliar`, `filaExcecoes`, `porContraparte`.
- `obrigacoes.js` — `obrigacoesDoMes(regime, ano, mes)` (mês 1-based): lista de obrigações
  do mês por regime (`simples` | `presumido`), cada uma `{ nome, vencimento, descricao }`;
  e `chaveObrigacao` para marcar como feito.
- `sugestao.js` — `sugerirCategoria` (regras por palavra-chave + aprendizado) e `chaveAprendizado`,
  usada na fila de exceções. (`classificacao.js` é outro motor, por regras/histórico do contador.)
- `exportar.js` — `lancamentosParaCSV`, `obrigacoesParaCSV` e `baixarArquivo`.
- `formato.js` — `dinheiro`, `dataCurta`, `hoje`, `MESES`.
- `dados.js` — armazenamento da demo no `localStorage` (dados de teste), com `assinar` para
  atualizar as telas. Guarda empresas, lançamentos, obrigações feitas e classificações
  aprendidas; `exportarTudo`/`importarTudo` fazem a cópia de segurança. Depois vira banco na
  nuvem sem mexer nas telas.

## Testes

Na raiz do repositório: `npm test`. Os módulos puros têm testes em `tests/unit`
(`contabilidade-app-obrigacoes`, `contabilidade-sugestao`, `contabilidade-exportar`,
`contabilidade-conciliacao`, `contabilidade-nucleo`).

## Observações

- Imposto é só estimativa sobre o faturamento; a apuração oficial é do contador.
- Datas das obrigações são os vencimentos padrão; feriados podem antecipar.
