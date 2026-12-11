// Base URL of the API, e.g. http://localhost:5000/api (from .env).
export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");

// Orders are mounted at /order, outside /api.
// TODO: use `${API_URL}/orders` if the backend moves them under /api.
export const ORDERS_URL = `${API_URL.replace(/\/api$/, "")}/order`;
