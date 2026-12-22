import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { categoriesService } from "../services/categories.service";
import type { CategoryInput } from "../types";

export function useCategories({ includeInactive = false } = {}) {
	return useQuery({
		queryKey: queryKeys.categories.list(includeInactive),
		queryFn: ({ signal }) => categoriesService.list(includeInactive, signal),
	});
}

export function useCategory(id: string | undefined) {
	return useQuery({
		queryKey: queryKeys.categories.detail(id ?? ""),
		queryFn: ({ signal }) => categoriesService.getById(id!, signal),
		enabled: Boolean(id),
	});
}

// Products show their category name, so category changes refresh both.
function useInvalidateCategories() {
	const queryClient = useQueryClient();
	return () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
			queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
		]);
}

export function useCreateCategory() {
	const invalidate = useInvalidateCategories();
	return useMutation({
		mutationFn: (input: CategoryInput) => categoriesService.create(input),
		onSuccess: invalidate,
	});
}

export function useUpdateCategory() {
	const invalidate = useInvalidateCategories();
	return useMutation({
		mutationFn: ({ id, changes }: { id: string; changes: Partial<CategoryInput> }) =>
			categoriesService.update(id, changes),
		onSuccess: invalidate,
	});
}

export function useDeleteCategory() {
	const invalidate = useInvalidateCategories();
	return useMutation({
		mutationFn: ({ id, password }: { id: string; password: string }) => categoriesService.remove(id, password),
		onSuccess: invalidate,
	});
}
