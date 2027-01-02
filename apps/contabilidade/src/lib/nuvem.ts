// Cliente Firebase da KERNEX Contabilidade.
// Reaproveita o Firebase GRÁTIS do KERNEX (mesmo projeto do Body Coach): a configuração
// pública do app da Web vem do próprio Worker em /api/firebase-config — nada de chave fixa
// no código. Se o backend não responder (ex.: prévia local sem o Worker), getNuvem() devolve
// null e o app segue funcionando só no aparelho (localStorage).
import { initializeApp, getApps, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

export interface Nuvem {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

// A configuração do Firebase para a Web é pública (não é segredo). Guardamos no aparelho
// para o app abrir na hora na próxima vez, mesmo sem internet.
const CHAVE_CFG = 'kc_firebase_cfg';

function cfgGuardada(): FirebaseOptions | null {
  try {
    const cfg = JSON.parse(localStorage.getItem(CHAVE_CFG) || 'null') as FirebaseOptions | null;
    return cfg && typeof cfg.apiKey === 'string' && cfg.apiKey ? cfg : null;
  } catch {
    return null;
  }
}

async function buscarConfig(): Promise<FirebaseOptions | null> {
  try {
    const res = await fetch('/api/firebase-config', { headers: { Accept: 'application/json' } });
    if (!res.ok) return cfgGuardada();
    if (!(res.headers.get('content-type') || '').includes('application/json')) return cfgGuardada();
    const cfg = (await res.json()) as FirebaseOptions;
    if (cfg && cfg.apiKey) {
      try { localStorage.setItem(CHAVE_CFG, JSON.stringify(cfg)); } catch { /* sem armazenamento */ }
      return cfg;
    }
    return null;
  } catch {
    return cfgGuardada(); // sem internet: usa a da última vez
  }
}

function abrirDb(app: FirebaseApp): Firestore {
  try {
    // Guarda os dados no aparelho: abre com os dados de antes sem rede e atualiza depois.
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    return getFirestore(app);
  }
}

let pendente: Promise<Nuvem | null> | null = null;

export function getNuvem(): Promise<Nuvem | null> {
  if (!pendente) {
    pendente = (async () => {
      const guardada = cfgGuardada();
      const cfg = guardada || (await buscarConfig());
      if (guardada) buscarConfig().catch(() => null); // atualiza para a próxima vez
      if (!cfg) {
        pendente = null; // tenta de novo na próxima chamada
        return null;
      }
      const app = getApps().find((a) => a.name === 'contabilidade') ?? initializeApp(cfg, 'contabilidade');
      return { app, auth: getAuth(app), db: abrirDb(app) };
    })();
  }
  return pendente;
}
