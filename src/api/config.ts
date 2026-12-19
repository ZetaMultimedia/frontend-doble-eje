// Base URL of the API, e.g. http://localhost:5000/api (from .env).
export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "");


// Los pedidos viven en /api/orders. El backend todavía responde en la ruta vieja /order,
// pero los endpoints de comprobantes (53 - endpoint/payment-receipts) solo existen acá.
export const ORDERS_URL = `${API_URL}/orders`;
