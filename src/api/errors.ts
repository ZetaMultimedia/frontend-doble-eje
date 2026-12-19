// Error for any failed API request. `status` is 0 when the server could not be
// reached (network error, CORS, server down).
export class ApiError extends Error {
	readonly status: number;
	readonly fieldErrors: Record<string, string>;
	readonly data: unknown;

	constructor(status: number, message: string, fieldErrors: Record<string, string> = {}, data?: unknown) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.fieldErrors = fieldErrors;
		this.data = data;
	}

	get isNetworkError() {
		return this.status === 0;
	}
}

// Default messages when the backend does not send one.
const STATUS_MESSAGES: Record<number, string> = {
	0: "No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.",
	400: "Datos inválidos.",
	401: "Tu sesión expiró. Iniciá sesión de nuevo.",
	403: "No tenés permisos para realizar esta acción.",
	404: "No encontramos lo que buscabas.",
	409: "No hay stock suficiente para completar el pedido.",
	429: "Demasiados intentos. Probá de nuevo en unos minutos.",
	500: "Algo salió mal en el servidor. Probá de nuevo en un momento.",
};

export function defaultMessage(status: number): string {
	return STATUS_MESSAGES[status] ?? STATUS_MESSAGES[status >= 500 ? 500 : 400] ?? "Algo salió mal.";
}

// The backend sends validation errors in two shapes:
//   { field, message }  (auth, products, users)
//   { path, msg }       (express-validator raw, categories)
// Both become { [field]: message }, keeping the first message per field.
export function parseFieldErrors(body: unknown): Record<string, string> {
	const errors = (body as { errors?: unknown })?.errors;
	if (!Array.isArray(errors)) return {};
	const result: Record<string, string> = {};
	for (const item of errors) {
		if (!item || typeof item !== "object") continue;
		const entry = item as { field?: unknown; path?: unknown; message?: unknown; msg?: unknown };
		const field = typeof entry.field === "string" ? entry.field : entry.path;
		const message = typeof entry.message === "string" ? entry.message : entry.msg;
		if (typeof field === "string" && typeof message === "string" && !result[field]) {
			result[field] = message;
		}
	}
	return result;
}
