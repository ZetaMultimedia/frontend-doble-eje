import { apiFetch } from "../client";
import type {
	CreateInquiryInput,
	CreateInquiryResponse,
	Inquiry,
	InquiryListParams,
	InquiryUpdateInput,
	Paginated,
} from "../types";

export const inquiriesService = {
	create: (input: CreateInquiryInput) =>
		apiFetch<CreateInquiryResponse>("/contact", { method: "POST", body: input }),
	list: (params: InquiryListParams = {}, signal?: AbortSignal) =>
		apiFetch<Paginated<Inquiry>>("/contact", { query: { ...params }, signal }),
	getById: (id: string, signal?: AbortSignal) =>
		apiFetch<Inquiry>(`/contact/${encodeURIComponent(id)}`, { signal }),
	update: (id: string, changes: InquiryUpdateInput) =>
		apiFetch<Inquiry>(`/contact/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
};
