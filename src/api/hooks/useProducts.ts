import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { productsService } from "../services/products.service";
import type { ProductInput, ProductListParams } from "../types";

export function useProducts(params: ProductListParams = {}) {
	return useQuery({
		queryKey: queryKeys.products.list(params),
		queryFn: ({ signal }) => productsService.list(params, signal),
		// Keeps the current page on screen while the next one loads.
		placeholderData: keepPreviousData,
	});
}

export function useTopSellingProducts(limit = 10) {
	return useQuery({
		queryKey: queryKeys.products.topSelling(limit),
		queryFn: ({ signal }) => productsService.topSelling(limit, signal),
	});
}

export function useProduct(id: string | undefined) {
	return useQuery({
		queryKey: queryKeys.products.detail(id ?? ""),
		queryFn: ({ signal }) => productsService.getById(id!, signal),
		enabled: Boolean(id),
	});
}

// Every product mutation refreshes all product lists and details, so the
// public catalog and the admin panel show the change right away.
function useInvalidateProducts() {
	const queryClient = useQueryClient();
	return () => queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
}

export function useCreateProduct() {
	const invalidate = useInvalidateProducts();
	return useMutation({
		mutationFn: (input: ProductInput) => productsService.create(input),
		onSuccess: invalidate,
	});
}

export function useUpdateProduct() {
	const invalidate = useInvalidateProducts();
	return useMutation({
		mutationFn: ({ id, changes }: { id: string; changes: Partial<ProductInput> }) =>
			productsService.update(id, changes),
		onSuccess: invalidate,
	});
}

export function useDeleteProduct() {
	const invalidate = useInvalidateProducts();
	return useMutation({
		mutationFn: (id: string) => productsService.remove(id),
		onSuccess: invalidate,
	});
}

export function usePermanentDeleteProduct() {
	const invalidate = useInvalidateProducts();
	return useMutation({
		mutationFn: ({ id, password }: { id: string; password: string }) =>
			productsService.permanentDelete(id, password),
		onSuccess: invalidate,
	});
}

export function useDuplicateProduct() {
	const invalidate = useInvalidateProducts();
	return useMutation({
		mutationFn: (id: string) => productsService.duplicate(id),
		onSuccess: invalidate,
	});
}

export function useUploadProductImage() {
	const invalidate = useInvalidateProducts();
	return useMutation({
		mutationFn: ({ id, file }: { id: string; file: File }) => productsService.uploadImage(id, file),
		onSuccess: invalidate,
	});
}

export function useRemoveProductImage() {
	const invalidate = useInvalidateProducts();
	return useMutation({
		mutationFn: ({ id, publicId }: { id: string; publicId: string }) =>
			productsService.removeImage(id, publicId),
		onSuccess: invalidate,
	});
}
