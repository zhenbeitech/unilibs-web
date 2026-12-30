import { useMemo } from 'react';
import { canPerformAction } from './policies';
import { useCurrentAccess } from './use-current-access';
import type { ActionAccessRequirement } from './bootstrap-types';

export function useActionAccess(requirement?: ActionAccessRequirement) {
  const access = useCurrentAccess();

  const allowed = useMemo(() => {
    if (access.isLoading) {
      return false;
    }

    return canPerformAction(access, requirement);
  }, [access, requirement]);

  return {
    allowed,
    isLoading: access.isLoading,
    isError: access.isError,
    access,
  };
}
