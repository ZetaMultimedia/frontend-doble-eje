import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { usersService } from "../services/users.service";
import type {
	CreateUserInput,
	UpdateUserInput,
	UserListParams,
} from "../types";

export function useUsers(params: UserListParams = {}) {
	return useQuery({
		queryKey: queryKeys.users.list(params),
		queryFn: ({ signal }) => usersService.list(params, signal),
		placeholderData: keepPreviousData,
	});
}

export function useUser(id: string | undefined) {
	return useQuery({
		queryKey: queryKeys.users.detail(id ?? ""),
		queryFn: ({ signal }) => usersService.getById(id!, signal),
		enabled: Boolean(id),
	});
}

function useInvalidateUsers() {
	const client = useQueryClient();
	return () => client.invalidateQueries({ queryKey: queryKeys.users.all });
}

export function useCreateUser() {
	const invalidate = useInvalidateUsers();
	return useMutation({
		mutationFn: (input: CreateUserInput) => usersService.create(input),
		onSuccess: invalidate,
	});
}

export function useUpdateUser() {
	const invalidate = useInvalidateUsers();
	return useMutation({
		mutationFn: ({ id, changes }: { id: string; changes: UpdateUserInput }) =>
			usersService.update(id, changes),
		onSuccess: invalidate,
	});
}

export function useResetUserPassword() {
	const invalidate = useInvalidateUsers();
	return useMutation({
		mutationFn: (id: string) => usersService.resetPassword(id),
		onSuccess: invalidate,
	});
}

export function useDeleteUser() {
	const invalidate = useInvalidateUsers();
	return useMutation({
		mutationFn: (id: string) => usersService.remove(id),
		onSuccess: invalidate,
	});
}
