import { createContext, useContext, type ReactNode } from 'react';
import type { ConnectionMode } from '@wasmflow-rs/system';
import { useOptionsStore, useShallow } from '../hooks/storeHooks';

export type HandleConfig = {
  connectOnClick: boolean;
  noPanClassName: string;
  rfId: string;
  connectionMode: ConnectionMode;
};

const HandleConfigContext = createContext<HandleConfig | null>(null);

/**
 * Shares common per-flow handle configuration through a single context subscription.
 */
export function HandleConfigProvider({ children }: { children: ReactNode }) {
  const config = useOptionsStore(
    useShallow((s) => ({
      connectOnClick: s.connectOnClick,
      noPanClassName: s.noPanClassName,
      rfId: s.rfId,
      connectionMode: s.connectionMode,
    })),
  );

  return <HandleConfigContext.Provider value={config}>{children}</HandleConfigContext.Provider>;
}

export function useHandleConfig(): HandleConfig {
  const config = useContext(HandleConfigContext);
  if (!config) {
    throw new Error('useHandleConfig must be used within a HandleConfigProvider');
  }
  return config;
}
