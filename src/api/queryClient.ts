import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./errors";

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			// Data is "fresh" for 30 s: navigating back and forth doesn't refetch.
			staleTime: 30_000,
			refetchOnWindowFocus: false,
			// Retry only server and network errors; a 4xx won't change by retrying.
			retry: (failureCount, error) => {
				if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
				return failureCount < 2;
			},
		},
		mutations: { retry: false },
	},
});
