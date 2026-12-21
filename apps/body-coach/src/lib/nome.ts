// Nome para chamar a pessoa (22/12/2026). Antes, sem nome no perfil, o app mostrava o começo do
// e-mail cru ("Aluno.Teste", "joao_silva82"). Ordem: apelido → nome do perfil → nome da conta (Google /
// cadastro) → primeira parte do e-mail, sem números nem pontos e com a primeira letra maiúscula.
interface ComNome { nickname?: string | null; full_name?: string | null }
interface ComConta { email?: string | null; user_metadata?: { full_name?: string | null } }

export function nomeDoEmail(email?: string | null): string {
  const antes = String(email || '').split('@')[0];
  const parte = antes.split(/[._\-+\d]+/).find((p) => p.length >= 2) || '';
  return parte ? parte.charAt(0).toUpperCase() + parte.slice(1).toLowerCase() : '';
}

export function nomeCompleto(profile?: ComNome | null, user?: ComConta | null, reserva = 'Atleta'): string {
  return profile?.full_name?.trim() || user?.user_metadata?.full_name?.trim() || nomeDoEmail(user?.email) || reserva;
}

export function primeiroNome(profile?: ComNome | null, user?: ComConta | null, reserva = 'Atleta'): string {
  return profile?.nickname?.trim() || nomeCompleto(profile, user, reserva).split(/\s+/)[0];
}
