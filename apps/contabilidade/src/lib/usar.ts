import { useEffect, useState } from 'react';
import { assinar } from './dados.js';

// Re-renderiza a tela quando os dados mudam (criar/editar/apagar).
export function useLoja() {
  const [, set] = useState(0);
  useEffect(() => assinar(() => set((n) => n + 1)), []);
}
