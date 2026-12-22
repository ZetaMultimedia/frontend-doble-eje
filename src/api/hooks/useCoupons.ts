import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	couponsService,
	type CouponCart,
	type CouponInput,
	type CouponListParams,
} from "../services/coupons.service";

// Claves propias para no tocar queryKeys.ts (archivo compartido).
const couponKeys = {
	all: ["coupons"] as const,
	list: (params: CouponListParams) => ["coupons", "list", params] as const,
	impact: (id: string) => ["coupons", "impact", id] as const,
};

export function useCoupons(params: CouponListParams = {}) {
	return useQuery({
		queryKey: couponKeys.list(params),
		queryFn: ({ signal }) => couponsService.list(params, signal),
	});
}

// Impacto en pedidos (efectivo y transferencia); solo se pide con el modal abierto.
export function useCouponImpact(id: string | null) {
	return useQuery({
		queryKey: couponKeys.impact(id ?? ""),
		queryFn: ({ signal }) => couponsService.impact(id as string, signal),
		enabled: Boolean(id),
	});
}

// Tras cada cambio se invalida toda la lista de cupones.
function useInvalidateCoupons() {
	const queryClient = useQueryClient();
	return () => queryClient.invalidateQueries({ queryKey: couponKeys.all });
}

export function useCreateCoupon() {
	const invalidate = useInvalidateCoupons();
	return useMutation({
		mutationFn: (input: CouponInput) => couponsService.create(input),
		onSuccess: invalidate,
	});
}

export function useUpdateCoupon() {
	const invalidate = useInvalidateCoupons();
	return useMutation({
		mutationFn: ({ id, changes }: { id: string; changes: Partial<CouponInput> }) =>
			couponsService.update(id, changes),
		onSuccess: invalidate,
	});
}

export function useDeleteCoupon() {
	const invalidate = useInvalidateCoupons();
	return useMutation({
		mutationFn: ({ id, password }: { id: string; password: string }) => couponsService.remove(id, password),
		onSuccess: invalidate,
	});
}

// Para el carrito y el checkout: devuelve el descuento calculado por el backend.
export function useValidateCoupon() {
	return useMutation({
		mutationFn: ({ code, cart }: { code: string; cart: CouponCart }) => couponsService.validate(code, cart),
	});
}
