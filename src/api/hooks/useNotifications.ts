import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { notificationsService } from "../services/notifications.service";
import { useAuthStore } from "@/store/auth.store";

export function useMyNotifications(page = 1, limit = 20) {
	const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
	return useQuery({
		queryKey: queryKeys.notifications.mine(page, limit),
		queryFn: ({ signal }) => notificationsService.listMine(page, limit, signal),
		enabled: isAuthenticated,
		refetchInterval: 30_000,
		refetchIntervalInBackground: false,
	});
}

export function useMarkNotificationRead() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => notificationsService.markRead(id),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
	});
}

export function useMarkAllNotificationsRead() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => notificationsService.markAllRead(),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
	});
}
