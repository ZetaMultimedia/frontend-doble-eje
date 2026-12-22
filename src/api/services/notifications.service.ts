import { apiFetch } from "../client";
import { API_URL } from "../config";
import type { NotificationListResponse } from "../types";

const NOTIFICATIONS_URL = `${API_URL}/notifications`;

export const notificationsService = {
	listMine: (page = 1, limit = 20, signal?: AbortSignal) =>
		apiFetch<NotificationListResponse>(NOTIFICATIONS_URL, {
			query: { page, limit },
			signal,
		}),
	markRead: (id: string) =>
		apiFetch<unknown>(`${NOTIFICATIONS_URL}/${encodeURIComponent(id)}/read`, { method: "PATCH" }),
	markAllRead: () => apiFetch<unknown>(`${NOTIFICATIONS_URL}/read-all`, { method: "PATCH" }),
};
