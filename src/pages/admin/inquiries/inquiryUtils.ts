import type { InquiryStatus, InquiryType } from "@/api/types";

export const INQUIRY_STATUS: Record<InquiryStatus, { label: string; bg: string; text?: string }> = {
	NEW: { label: "Nueva", bg: "primary" },
	CONTACTED: { label: "Contactada", bg: "info", text: "dark" },
	VISIT_SCHEDULED: { label: "Visita programada", bg: "warning", text: "dark" },
	CLOSED: { label: "Cerrada", bg: "secondary" },
};

export const INQUIRY_TYPE: Record<InquiryType, string> = {
	GENERAL: "General",
	VISIT: "Visita",
};

export const dateTime = (value?: string) => {
	if (!value) return "Sin definir";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "Sin definir";
	return date.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });
};

export const dateOnly = (value?: string) => {
	if (!value) return "Sin definir";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "Sin definir";
	return date.toLocaleDateString("es-AR", { dateStyle: "short" });
};
