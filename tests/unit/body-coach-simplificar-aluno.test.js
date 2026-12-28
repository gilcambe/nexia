'use strict';
// Simplificação do aluno / quem treina sozinho (13/12/2026): menos coisas na tela, nada some do app.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');

test('Hoje: treino, 3 atalhos e UM aviso por vez; sem o carrossel extra', () => {
  const h = src('pages/home/page.tsx');
  assert.match(h, /data-testid="aviso-unico"/);
  assert.match(h, /\[&>\*:not\(:first-child\)\]:hidden/);
  const ini = h.indexOf('data-testid="aviso-unico"');
  const bloco = h.slice(ini, h.indexOf('</div>', ini));
  for (const c of ['<TermoAceite />', '<AvisoAnamnese />', '<CheckinSemana />', '<ChegouAcademia', '<AvisoFotos />']) assert.ok(bloco.includes(c), c);
  // Nenhuma função some: hábitos, meu personal e agente do dia ficam sempre visíveis, fora da caixa de avisos.
  const fora = h.replace(bloco, '');
  for (const c of ['<HabitosHoje />', '<MeuPersonal />', '<AgenteDia />']) { assert.ok(!bloco.includes(c), c + ' dentro'); assert.ok(fora.includes(c), c + ' fora'); }
  assert.doesNotMatch(h, /data-testid="superpoderes"/);
  assert.match(h, /data-testid="atalhos-hoje"/);
});

test('antes do treino: perguntas preenchidas viram 1 linha com "Mudar"', () => {
  const p = src('pages/workout/components/PreTreino.tsx');
  assert.match(p, /data-testid="pre-resumo"/);
  assert.match(p, /useState\(false\)/);
  assert.match(p, /\{ajustando \? \(<>/);
});

test('ferramentas: só para mulher aparece só para mulher (como CicloCard: só com sexo F); Feed dentro de Mensagens', () => {
  const fe = src('pages/ferramentas/page.tsx');
  assert.match(fe, /f\.id !== 'ciclo' \|\| mulher/);
  const tp = src('pages/ferramentas/TreinosProntos.tsx');
  assert.match(tp, /mulher \|\| t\.categoria !== 'Gestante'/);
  assert.match(tp, /mulher \|\| c !== 'Gestante'/);
  assert.match(src('lib/soMulher.ts'), /return sexo === 'F';/);
  assert.match(src('lib/gruposTelas.ts'), /to: '\/feed'/);
  assert.match(src('components/feature/AppShell.tsx'), /navItems\.slice\(5\)\.filter\(\(i\) => i\.to !== '\/feed'\)/);
});

test('coach: nenhuma tela que saiu do menu ficou sem caminho', () => {
  const caminhos = src('components/feature/AppShell.tsx') + src('lib/gruposTelas.ts');
  for (const t of ['/coach/alunos', '/coach/agenda', '/coach/checkin', '/coach/termo', '/chat', '/coach/evolucao', '/coach/modelos', '/coach/anamnese', '/feed', '/coach/financeiro', '/ferramentas/mensalidade', '/coach/programas', '/coach/marca', '/coach/plano', '/coach/demonstracoes'])
    assert.ok(caminhos.includes(`'${t}'`), t);
});

test('telas sem barra de rolagem: Perfil em grade, Ferramentas em 2 colunas, Treinos em aba própria', () => {
  assert.match(src('components/feature/AppShell.tsx'), /<ul className="grid grid-cols-4 gap-1">/);
  const ev = src('pages/evolution/page.tsx');
  assert.match(ev, /id: 'treinos', label: 'Treinos'/);
  assert.match(ev, /aba === 'treinos' && <HistoricoTreinos/);
  assert.match(ev, /grid grid-cols-5/);
});

test('perfil: atalhos em no máximo 2 linhas, o resto agrupado em "Mais" (nada some)', () => {
  const shell = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/AppShell.tsx'), 'utf8');
  assert.match(shell, /const agrupa = itens\.length > 7 && !todos;/);
  assert.match(shell, /visiveis = agrupa \? itens\.slice\(0, 6\) : itens;/);
  assert.match(shell, /onClick=\{\(\) => setTodos\(true\)\} data-testid="perfil-mais"/);
});

test('telas sem rolagem: Progresso e Perfil viram páginas com abas no celular (nada some)', () => {
  const p = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/Paginas.tsx'), 'utf8');
  assert.match(p, /window\.innerWidth >= 900\) return;/, 'só no celular');
  assert.match(p, /b\.style\.display = n === i \? '' : 'none';/, 'esconde só o que é de outra página');
  assert.doesNotMatch(p, /'Ver tudo|maxHeight/, 'dono 18/12 (#4647): sem Ver tudo, bloco alto aparece inteiro');
  assert.match(p, /new MutationObserver/, 'refaz quando o conteúdo muda');
  const evo = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/evolution/page.tsx'), 'utf8');
  // 26/12/2026: Gráficos fora das páginas; o gráfico tocado nascia escondido em outra aba.
  assert.match(evo, /\{aba !== 'graficos' && <Paginas chave=\{querAvaliar \? 'avaliacoes' : aba\}>/);
  assert.ok(evo.indexOf('</Paginas>}') < evo.indexOf('aria-label="Gráficos da evolução"'));
  assert.match(p, /while \(blocos\.length > 1 && blocos\[0\]\.matches\(SELETOR\)\)/, 'botões de escolha nunca ficam sozinhos numa página');
  const perfil = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/profile/page.tsx'), 'utf8');
  assert.match(perfil, /<Paginas chave=\{aba\}>/);
  assert.match(perfil, /grid grid-cols-2 gap-x-3" data-testid="dados-treino"/);
});

test('loja: destaque da época, kits prontos, mais produtos e aviso de parceria curto (exigido)', () => {
  const loja = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/ferramentas/Loja.tsx'), 'utf8');
  const dest = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/ferramentas/lojaDestaques.ts'), 'utf8');
  const cat = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/ferramentas/lojaCatalogo.ts'), 'utf8');
  assert.match(loja, /<DestaqueEpoca \/>/);
  assert.match(loja, /\['kits', 'Kits'\]/);
  assert.match(dest, /if \(m === 12 && dia <= 25\) return \{ id: 'natal'/);
  assert.ok((dest.match(/\{ id: '[a-z]+', emoji:/g) || []).length >= 8, 'pelo menos 8 kits');
  for (const c of ['Crossfit e Hyrox', 'Pilates e mobilidade', 'Bem-estar e sono', 'Presentes', 'Livros', 'Treino em família']) assert.ok(cat.includes(`grupo('${c}'`), c);
  assert.match(loja, /Como associado da Amazon e do Mercado Livre, recebemos por compras qualificadas\./, 'aviso exigido pelos programas fica, curto');
  assert.doesNotMatch(loja, /pequena comissão/);
});

test('loja: salvar itens (apagáveis), indicados do coach, contagem da data e dica da balança', () => {
  const ler = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');
  const loja = ler('pages/ferramentas/Loja.tsx');
  const salvos = ler('lib/ferramentas/lojaSalvos.ts');
  const dest = ler('lib/ferramentas/lojaDestaques.ts');
  const reg = ler('pages/evolution/components/RegisterProgress.tsx');
  assert.match(salvos, /export const tirarSalvo/);
  assert.match(salvos, /export const limparSalvos/);
  assert.match(loja, /data-testid="loja-salvos"/);
  assert.match(loja, /data-testid="loja-coach"/);
  assert.match(loja, /verProdutos\(\)/);
  assert.match(loja, /data-testid="loja-contagem"/);
  assert.match(loja, /<Paginas chave=/, 'loja sem rolagem no celular');
  assert.match(dest, /export function dataDaCampanha/);
  assert.match(reg, /setDicaBalanca\(weightVal != null && bodyFatVal == null\)/);
});
