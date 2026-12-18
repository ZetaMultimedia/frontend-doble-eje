// Public transfer details shown in the checkout and in "Mis compras". They
// come from the environment (.env), so each environment shows its own account.
// Only public data goes here: never keys or credentials.
const env = import.meta.env;

const read = (value: string | undefined) => value?.trim() || undefined;

export const PAYMENT_METHODS = {
	CASH: {
		label: "Efectivo",
		requiresReceipt: false,
		allowsReceipt: false,
	},
	DIRECT_WIRE: {
		label: "Transferencia",
		requiresReceipt: false,
		allowsReceipt: true,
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

// Visual help only: keep in sync with backend CLOUDINARY_RECEIPT_MAX_BYTES
// and CLOUDINARY_RECEIPT_MIME_TYPES.
export const RECEIPT_MAX_MB = 5242880 / (1024 * 1024);
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
