import { API_URL } from "./config";
import { ApiError, defaultMessage, parseFieldErrors } from "./errors";

type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
	method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
	body?: unknown;
	query?: Record<string, QueryValue>;
	signal?: AbortSignal;
	// Auth requests handle their own 401 (e.g. /auth/me for visitors), so they
	// skip the global "session expired" handler.
	skipUnauthorizedHandler?: boolean;
}

let onUnauthorized: (() => void) | null = null;

// The Auth Store registers here what to do when any request returns 401.
export function setUnauthorizedHandler(handler: () => void) {
	onUnauthorized = handler;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
	const url = new URL(path.startsWith("http") ? path : `${API_URL}${path}`);
	for (const [key, value] of Object.entries(query ?? {})) {
		if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
	}
	return url.toString();
}

// The only place that talks to the backend: base URL, cookie session,
// JSON and errors. The session cookie is HttpOnly, so no token is ever read or
// stored here (CSRF is covered by the SameSite cookie and the backend's
// origin allowlist; there is no CSRF token to send).
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
	const { method = "GET", body, query, signal, skipUnauthorizedHandler } = options;

	// Files go as multipart: the browser sets the Content-Type with its boundary.
	const isForm = body instanceof FormData;
	let res: Response;
	try {
		res = await fetch(buildUrl(path, query), {
			method,
			credentials: "include",
			signal,
			headers: body === undefined || isForm ? undefined : { "Content-Type": "application/json" },
			body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
		});
	} catch (error) {
		if (error instanceof DOMException && error.name === "AbortError") throw error;
		throw new ApiError(0, defaultMessage(0));
	}

	if (res.status === 204) return undefined as T;

	const data: unknown = await res.json().catch(() => undefined);

	if (!res.ok) {
		if (res.status === 401 && !skipUnauthorizedHandler) onUnauthorized?.();
		const serverMessage = (data as { message?: unknown })?.message;
		throw new ApiError(
			res.status,
			typeof serverMessage === "string" ? serverMessage : defaultMessage(res.status),
			parseFieldErrors(data),
			data,
		);
	}

	return data as T;
}
// Los archivos que solo puede abrir la sesión (comprobantes de pago) llegan como
// binario, no como JSON. Los errores siguen llegando como JSON, así que se vuelven el mismo ApiError.
export async function apiFetchBlob(path: string, options: { signal?: AbortSignal } = {}): Promise<Blob> {
	let res: Response;
	try {
		res = await fetch(buildUrl(path), { credentials: "include", signal: options.signal });
	} catch (error) {
		if (error instanceof DOMException && error.name === "AbortError") throw error;
		throw new ApiError(0, defaultMessage(0));
	}

	if (!res.ok) {
		if (res.status === 401) onUnauthorized?.();
		const data: unknown = await res.json().catch(() => undefined);
		const serverMessage = (data as { message?: unknown })?.message;
		throw new ApiError(
			res.status,
			typeof serverMessage === "string" ? serverMessage : defaultMessage(res.status),
			parseFieldErrors(data),
			data,
		);
	}
	return await res.blob();
}

// Categories answer { message, data }; this unwraps it.
export async function apiFetchData<T>(path: string, options?: RequestOptions): Promise<T> {
	const response = await apiFetch<{ data: T }>(path, options);
	return response?.data;
}
