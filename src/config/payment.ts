// Public transfer details shown in the checkout and in "Mis compras". They
// come from the environment (.env), so each environment shows its own account.
// Only public data goes here: never keys or credentials.
const env = import.meta.env;

const read = (value: string | undefined) => value?.trim() || undefined;

export const PAYMENT_METHODS = {
	CASH: {
		label: "Efectivo",
		requiresReceipt: false,
	},
	DIRECT_WIRE: {
		label: "Transferencia",
		requiresReceipt: false,
	},
} as const;

export const WIRE_TRANSFER = {
	alias: read(env.VITE_PAYMENT_ALIAS),
	cbu: read(env.VITE_PAYMENT_CBU),
	holder: read(env.VITE_PAYMENT_HOLDER),
	bank: read(env.VITE_PAYMENT_BANK),
};

// Without an alias or CBU the checkout says the details are sent by message.
export const hasWireDetails = Boolean(WIRE_TRANSFER.alias || WIRE_TRANSFER.cbu);

// Receipt limits for the upload (53 - endpoint/payment-receipts). If the
// backend ends up using others, change them here.
export const RECEIPT_MAX_MB = 5;
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
