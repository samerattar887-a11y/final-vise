
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data is considered stale immediately, so it refetches every time you revisit a page
      staleTime: 0, 
      
      // Aggressive Garbage Collection:
      // Only keep unused data in memory for 1 minute. 
      // When you leave a page, its data is cleared quickly to prevent the "hanging" feeling.
      gcTime: 1000 * 60 * 1, 
      
      // Retry failed requests once
      retry: 1,
      
      // Refetch when the component mounts (enters the screen)
      refetchOnMount: true,
      
      // Do not refetch just because the window got focus (prevents random loading spinners)
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
    mutations: {
        // Prevent mutations from retrying automatically on error
        retry: 0
    }
  },
});
