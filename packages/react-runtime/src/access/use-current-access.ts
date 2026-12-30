import { useMemo } from 'react';
import { UNAUTHENTICATED_SESSION, useSessionPort } from '../contracts/session-port';
import { buildAccessSnapshot } from './bootstrap';

export function useCurrentAccess() {
  const session = useSessionPort() ?? UNAUTHENTICATED_SESSION;

  const snapshot = useMemo(
    () =>
      buildAccessSnapshot({
        user: session.user,
        permissions: session.permissions,
        isAuthenticated: session.isAuthenticated,
        isReady: !session.isLoading,
      }),
    [session.user, session.permissions, session.isAuthenticated, session.isLoading],
  );

  return useMemo(
    () => ({
      ...snapshot,
      isLoading: session.isLoading,
      isError: session.isError,
    }),
    [snapshot, session.isLoading, session.isError],
  );
}
