import { useEffect } from 'react';
import { useLocation, useRouter } from '@tanstack/react-router';
import { UNAUTHENTICATED_SESSION, useSessionPort } from '../contracts/session-port';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const location = useLocation();
  const hasToken = (useSessionPort() ?? UNAUTHENTICATED_SESSION).hasAccessToken;

  useEffect(() => {
    if (!hasToken && location.pathname !== '/login') {
      router.navigate({ to: '/login' });
    }
  }, [hasToken, location.pathname, router]);

  return <>{children}</>;
}
