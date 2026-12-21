import { z } from "zod";

// Same rules as the backend (POST /api/orders): payment_method is CASH or
// DIRECT_WIRE and the coupon code has up to 40 characters.
export const checkoutSchema = z.object({
	payment_method: z.enum(["CASH", "DIRECT_WIRE"], { message: "Elegí cómo vas a pagar" }),
	coupon: z.string().trim().max(40, "El código tiene hasta 40 caracteres"),
	// Optional: the team can also load it later from Distribuciones.
	delivery_address: z.string().trim().max(500, "La dirección tiene hasta 500 caracteres"),
});

export type CheckoutValues = z.infer<typeof checkoutSchema>;
