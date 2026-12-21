import { apiFetch, apiFetchBlob } from "../client";
import type {
	CreateInquiryInput,
	CreateInquiryResponse,
	Inquiry,
	InquiryListParams,
	InquiryUpdateInput,
	Paginated,
} from "../types";

export const inquiriesService = {
	create: (input: CreateInquiryInput) => {
		if (!input.attachments?.length) {
			return apiFetch<CreateInquiryResponse>("/contact", { method: "POST", body: input });
		}

		const form = new FormData();
		for (const [key, value] of Object.entries(input)) {
			if (key !== "attachments" && value !== undefined) form.append(key, String(value));
		}
		for (const file of input.attachments) form.append("attachments", file);
		return apiFetch<CreateInquiryResponse>("/contact", { method: "POST", body: form });
	},
	list: (params: InquiryListParams = {}, signal?: AbortSignal) =>
		apiFetch<Paginated<Inquiry>>("/contact", { query: { ...params }, signal }),
	getById: (id: string, signal?: AbortSignal) =>
		apiFetch<Inquiry>(`/contact/${encodeURIComponent(id)}`, { signal }),
	update: (id: string, changes: InquiryUpdateInput) =>
		apiFetch<Inquiry>(`/contact/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
	downloadAttachment: (inquiryId: string, attachmentIndex: number) =>
		apiFetchBlob(`/contact/${encodeURIComponent(inquiryId)}/attachments/${attachmentIndex}`),
};
