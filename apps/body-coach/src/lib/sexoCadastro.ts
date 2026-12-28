// Sexo escolhido na tela de criar conta: já mostra a abertura certa (homem/mulher) e preenche o cadastro inicial.
export function sexoDoCadastro(): 'F' | 'M' | '' {
  try { const v = localStorage.getItem('bc_sexo_cadastro'); return v === 'F' || v === 'M' ? v : ''; } catch { return ''; }
}

export function guardarSexoCadastro(v: 'F' | 'M') {
  try {
    localStorage.setItem('bc_sexo_cadastro', v);
    localStorage.setItem('bc_sexo', v === 'F' ? 'f' : 'm');
  } catch { /* sem armazenamento */ }
}
