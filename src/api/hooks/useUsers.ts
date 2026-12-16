import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { usersService } from "../services/users.service";
import type { AdminUserInput, UserListParams } from "../types";

export function useUsers(params: UserListParams = {}) {
	return useQuery({
		queryKey: queryKeys.users.list(params),
		queryFn: ({ signal }) => usersService.list(params, signal),
		placeholderData: keepPreviousData,
	});
}

function useInvalidateUsers() {
	const queryClient = useQueryClient();
	return () => queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
}

export function useCreateUser() {
	const invalidate = useInvalidateUsers();
	return useMutation({
		mutationFn: (input: AdminUserInput) => usersService.create(input),
		onSuccess: invalidate,
	});
}

export function useUpdateUser() {
	const invalidate = useInvalidateUsers();
	return useMutation({
		mutationFn: ({ id, changes }: { id: string; changes: Partial<AdminUserInput> }) =>
			usersService.update(id, changes),
		onSuccess: invalidate,
	});
}

export function useDeactivateUser() {
	const invalidate = useInvalidateUsers();
	return useMutation({
		mutationFn: (id: string) => usersService.deactivate(id),
		onSuccess: invalidate,
	});
}
