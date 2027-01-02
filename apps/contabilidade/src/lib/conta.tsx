// Conta do usuário (login de contador / cliente) da KERNEX Contabilidade.
// Usa o Firebase Auth (e-mail e senha), o mesmo projeto grátis do KERNEX. Ao entrar, puxa os
// dados da nuvem; a cada mudança, envia de volta. Sem internet, o app segue no aparelho.
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as fbSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { getNuvem } from './nuvem';
import { enviarParaNuvem, puxarDaNuvem, iniciarSync, pararSync, type Papel, type PerfilNuvem } from './sincronizar';

export type { Papel };

export interface Usuario {
  uid: string;
  email: string | null;
  nome: string | null;
}

interface ContaValor {
  usuario: Usuario | null;
  papel: Papel | null;
  carregando: boolean; // ainda conferindo se já havia login salvo
  ocupado: boolean; // entrando / criando / sincronizando
  entrar: (email: string, senha: string) => Promise<{ erro: string | null }>;
  criar: (nome: string, email: string, senha: string, papel: Papel) => Promise<{ erro: string | null }>;
  sair: () => Promise<void>;
}

const ContaContext = createContext<ContaValor | undefined>(undefined);
const CHAVE_PAPEL = 'kc_papel';
const SEM_REDE = 'Não consegui falar com o servidor agora. Verifique a internet e tente de novo.';

function mensagemErro(err: unknown): string {
  const code = (err as { code?: string } | null)?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (/network-request-failed|fetch|network|timeout/i.test(code + ' ' + msg) || !msg) return SEM_REDE;
  if (/invalid-credential|wrong-password|user-not-found|invalid-login-credentials/.test(code)) return 'E-mail ou senha incorretos.';
  if (code === 'auth/email-already-in-use') return 'Este e-mail já tem conta. Use "Entrar".';
  if (code === 'auth/weak-password') return 'Senha fraca: use pelo menos 6 caracteres.';
  if (code === 'auth/invalid-email') return 'E-mail inválido.';
  if (code === 'auth/too-many-requests') return 'Muitas tentativas. Aguarde alguns minutos.';
  if (code === 'auth/operation-not-allowed') return 'Login por e-mail e senha ainda não está ativado neste projeto do Firebase.';
  return msg;
}

function paraUsuario(u: FirebaseUser): Usuario {
  return { uid: u.uid, email: u.email, nome: u.displayName };
}

function guardarPapel(uid: string, papel: Papel) {
  try { localStorage.setItem(CHAVE_PAPEL, JSON.stringify({ uid, papel })); } catch { /* sem armazenamento */ }
}
function papelGuardado(uid: string): Papel | null {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE_PAPEL) || 'null') as { uid: string; papel: Papel } | null;
    return g && g.uid === uid ? g.papel : null;
  } catch { return null; }
}

export function ContaProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [papel, setPapel] = useState<Papel | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  // Ao entrar (agora ou com login salvo): puxa da nuvem e liga a sincronização.
  const ligar = useCallback(async (u: Usuario) => {
    let perfil: PerfilNuvem | null = null;
    try { perfil = await puxarDaNuvem(u.uid); } catch { /* sem rede: segue com o que está no aparelho */ }
    const p = perfil?.papel ?? papelGuardado(u.uid) ?? 'contador';
    setPapel(p);
    guardarPapel(u.uid, p);
    // Primeira vez nesta conta (nada na nuvem ainda): sobe o que já existe no aparelho.
    if (!perfil) { try { await enviarParaNuvem(u.uid, { nome: u.nome, papel: p }); } catch { /* tenta depois */ } }
    iniciarSync(u.uid);
  }, []);

  useEffect(() => {
    let vivo = true;
    let desassinar: (() => void) | null = null;
    getNuvem()
      .then((n) => {
        if (!vivo) return;
        if (!n) { setCarregando(false); return; } // sem backend (prévia local): segue deslogado
        desassinar = onAuthStateChanged(n.auth, async (fbUser) => {
          if (!vivo) return;
          if (fbUser) {
            const u = paraUsuario(fbUser);
            setUsuario(u);
            await ligar(u);
          } else {
            pararSync();
            setUsuario(null);
            setPapel(null);
          }
          setCarregando(false);
        });
      })
      .catch(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; if (desassinar) desassinar(); pararSync(); };
  }, [ligar]);

  const entrar = useCallback(async (email: string, senha: string) => {
    setOcupado(true);
    try {
      const n = await getNuvem();
      if (!n) return { erro: SEM_REDE };
      await signInWithEmailAndPassword(n.auth, email.trim(), senha);
      return { erro: null }; // onAuthStateChanged cuida do resto
    } catch (err) {
      return { erro: mensagemErro(err) };
    } finally {
      setOcupado(false);
    }
  }, []);

  const criar = useCallback(async (nome: string, email: string, senha: string, escolhido: Papel) => {
    setOcupado(true);
    try {
      const n = await getNuvem();
      if (!n) return { erro: SEM_REDE };
      const cred = await createUserWithEmailAndPassword(n.auth, email.trim(), senha);
      await updateProfile(cred.user, { displayName: nome }).catch(() => {});
      guardarPapel(cred.user.uid, escolhido);
      try { await enviarParaNuvem(cred.user.uid, { nome, papel: escolhido }); } catch { /* sobe na próxima mudança */ }
      return { erro: null };
    } catch (err) {
      return { erro: mensagemErro(err) };
    } finally {
      setOcupado(false);
    }
  }, []);

  const sair = useCallback(async () => {
    pararSync();
    const n = await getNuvem().catch(() => null);
    if (n) await fbSignOut(n.auth).catch(() => {});
    setUsuario(null);
    setPapel(null);
  }, []);

  return (
    <ContaContext.Provider value={{ usuario, papel, carregando, ocupado, entrar, criar, sair }}>
      {children}
    </ContaContext.Provider>
  );
}

export function useConta(): ContaValor {
  const ctx = useContext(ContaContext);
  if (!ctx) throw new Error('useConta deve ser usado dentro de ContaProvider');
  return ctx;
}
