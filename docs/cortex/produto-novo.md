# Receita: produto novo (como o Cortex constrói sem travar)

Produto novo = um app em `apps/<nome>/` (ex.: Body Coach, Finance/Prumo, Contabilidade).

**Por que esta receita existe:** produto do zero INTEIRO numa issue só trava o Cortex — ele é ótimo preenchendo arquivos num app que já existe, mas não consegue inventar a base de um app novo do nada (ex.: o "Atende" ficou `sem-entrega` por nunca ter ganhado base). A solução é sempre a mesma: **primeiro a fundação, depois os módulos em partes pequenas.**

## Fase 1 — Fundação (a parte difícil; faz o Claude/humano)
Montar um app em `apps/<nome>/` que **builda e roda**, pequeno mas de verdade. Só depois disto o Cortex entra.

A fundação tem:
- Stack padrão do repo: **Vite + React + TS + Tailwind + Firebase**. `base` do Vite = `/<nome>/` (servido pelo Worker).
- **Abertura KERNEX** + **logo oficial** (o K azul→roxo; nunca o símbolo antigo).
- **1 módulo real funcionando** com **dados de teste** (nunca dados de cliente).
- **Núcleo puro** em `.js` ESM (sem DOM) + **1 teste** em `tests/unit`.
- **Armazenamento trocável**: começa em `localStorage` (demo) atrás de uma API simples, para depois virar Firebase **sem mexer nas telas**.
- `npm --prefix apps/<nome> run build` passa.

**Exemplo pronto, copie a estrutura:** `apps/contabilidade/` (PR que a criou: #4770). Veja o `apps/contabilidade/LEIAME.md`.

## ⚠ CAMINHO e ESM (as duas regras que mais travam — leia antes de escrever qualquer contrato)
O Cortex escreve **exatamente** no caminho que o contrato listar. Erre o caminho e ele contamina outro app.
- **Todo arquivo é caminho COMPLETO a partir da raiz do repo, começando em `apps/<nome>/src/...`.** Ex.: `apps/contabilidade/src/pages/Conciliacao.tsx`.
- **Nunca** escreva `src/...` puro num contrato de produto: a raiz `src/` é o app **Central**, e o Cortex vai jogar o arquivo lá (foi o erro de 12/2026, PR #4770).
- **Código de produto é ESM**: `export`/`import`. **Nunca** `module.exports`/`require(` — os apps são Vite (`type: module`); CommonJS não roda e quebra o build.
- Imports entre arquivos do app são **relativos dentro de `apps/<nome>/`** (ex.: `../lib/usar`), nunca `../../../src/...`.
- Antes de pedir um arquivo "novo", `git grep` o nome: se já existe na fundação (store, formato, hook, conciliação), **reusar**, não recriar.

## Fase 2 — Módulos (faz o Cortex, um por vez)
Cada módulo vira uma issue **pequena e contratada**, com rótulo `cortex-fila`:
- Diz os **arquivos NOVOS exatos** com caminho completo `apps/<nome>/src/...` (1 núcleo `.js` + 1 tela `.tsx` + editar o `apps/<nome>/src/App.tsx` para rota/menu). Nada fora da lista.
- **Núcleo puro `.js` ESM** (sem DOM) para dar teste no node; **tela `.tsx`** usando a API que já existe (não duplicar).
- **Aceite**: teste novo em `tests/unit` + **tela visível no menu**. Só lógica não conta como entregue.
- Usa a base já pronta (store, formato, hook de re-render, logo). `git grep` antes de criar, para não duplicar.

### Modelo de issue de módulo (copie e preencha)
```
Título: KERNEX <Produto>: <módulo>

Produto novo <Produto> — a fundação está em apps/<nome>/ (PR #<n>). Parte pequena e testável.

API que JÁ existe (use, não duplique): <listar as funções de apps/<nome>/src/lib/*>

O que fazer
- NOVO apps/<nome>/src/lib/<modulo>.js (puro): <funções e regras>.
- NOVO apps/<nome>/src/pages/<Tela>.tsx: <o que a tela faz, usando a API>.
- EDITAR apps/<nome>/src/App.tsx: rota + item no menu (menu enxuto).

Aceite
- NOVO tests/unit/<produto>-<modulo>.test.js: <casos, incluindo isolamento de dados>.
- Tela aparece no menu e funciona.

Regras
- Só os arquivos listados, com caminho COMPLETO `apps/<nome>/src/...` (nunca `src/` puro — isso é o app Central).
- Núcleo .js puro ESM (`export`/`import`, nunca `module.exports`) + tela .tsx.
- PR para develop, branch nexia/*, npm test sem falha, build do app passa.
- Tela visível obrigatória. Só dados de teste. Tudo grátis. Logo oficial.
- O Claude revisa antes do automerge.
```

## Checklist da fundação (antes de abrir os módulos)
- [ ] `apps/<nome>/` builda (`npm --prefix apps/<nome> run build`).
- [ ] Abre no navegador em `/<nome>/`, com abertura KERNEX e logo oficial.
- [ ] 1 módulo funcionando com dados de teste; dá para criar/editar/apagar.
- [ ] Núcleo puro `.js` + teste em `tests/unit` passando (`npm test`).
- [ ] `LEIAME.md` do app lista o que falta (os próximos módulos).
- [ ] Issues `cortex-fila` pequenas abertas, uma por módulo, cada uma com arquivos exatos e Aceite.

## Regras herdadas (valem sempre)
Tudo grátis (Firebase sem Blaze, Cloudflare grátis, GitHub Actions). Domínio `<nome>.kernex.com.br`, nunca workers.dev. Dados de teste, repo pode ser público. Logo oficial KERNEX. Não emitir promessa que o produto não cumpre. Ver `AGENTS.md` e `docs/ESCADA-IA.md`.
