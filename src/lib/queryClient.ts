/**
 * Shared TanStack Query client for all server-state hooks in `src/features/**`.
 */

import { QueryClient } from '@tanstack/react-query';

/** Default query options: 30s stale time, single retry, no refetch on focus. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
