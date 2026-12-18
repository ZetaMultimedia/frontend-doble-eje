import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queryKeys";
import { inquiriesService } from "../services/inquiries.service";
import type { InquiryListParams, InquiryUpdateInput } from "../types";

export function useInquiries(params: InquiryListParams = {}) {
	return useQuery({
		queryKey: queryKeys.inquiries.list(params),
		queryFn: ({ signal }) => inquiriesService.list(params, signal),
		placeholderData: keepPreviousData,
	});
}

export function useInquiry(id: string | undefined) {
	return useQuery({
		queryKey: queryKeys.inquiries.detail(id ?? ""),
		queryFn: ({ signal }) => inquiriesService.getById(id!, signal),
		enabled: Boolean(id),
	});
}

export function useUpdateInquiry() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, changes }: { id: string; changes: InquiryUpdateInput }) =>
			inquiriesService.update(id, changes),
		onSuccess: (inquiry) => {
			queryClient.setQueryData(queryKeys.inquiries.detail(inquiry._id), inquiry);
			return queryClient.invalidateQueries({ queryKey: queryKeys.inquiries.all });
		},
	});
}
