import { z } from "zod";

export const CONTACT_TYPES = ["GENERAL", "VISIT"] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

export const contactPhonePattern = /^[0-9+()\s-]{6,30}$/;
const availabilityWindowSchema = z.object({
	date: z.string().trim(),
	timeFrom: z.string().trim(),
	timeTo: z.string().trim(),
});

const isTodayOrLater = (value: string) => {
	const [year, month, day] = value.split("-").map(Number);
	if (!year || !month || !day) return false;
	const date = new Date(year, month - 1, day);
	if (
		date.getFullYear() !== year ||
		date.getMonth() !== month - 1 ||
		date.getDate() !== day
	) {
		return false;
	}
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	return date.getTime() >= today.getTime();
};

export const contactFormSchema = z
	.object({
		// Honeypot: hidden field, must remain empty.
		website: z.string().optional().default(""),
		name: z
			.string()
			.trim()
			.min(2, "El nombre debe tener entre 2 y 80 caracteres")
			.max(80, "El nombre debe tener entre 2 y 80 caracteres"),
		email: z
			.string()
			.trim()
			.min(1, "Ingresá tu correo electrónico")
			.email("Ingresá un correo electrónico válido")
			.max(120, "El correo electrónico no puede superar los 120 caracteres"),
		phone: z
			.string()
			.trim()
			.max(30, "El teléfono no puede superar los 30 caracteres")
			.optional()
			.or(z.literal("")),
		type: z.enum(CONTACT_TYPES, {
			message: "Seleccioná un tipo de consulta válido",
		}),
		availabilityWindows: z.array(availabilityWindowSchema).max(5, "Podés indicar hasta 5 opciones").default([]),
		message: z
			.string()
			.trim()
			.min(10, "El mensaje debe tener entre 10 y 1000 caracteres")
			.max(1000, "El mensaje debe tener entre 10 y 1000 caracteres"),
	})
	.superRefine((data, ctx) => {
		const phone = data.phone?.trim() ?? "";
		if (data.type === "VISIT" && !phone) {
			ctx.addIssue({
				code: "custom",
				path: ["phone"],
				message: "El teléfono es obligatorio para solicitar una visita",
			});
		}
		if (phone && !contactPhonePattern.test(phone)) {
			ctx.addIssue({
				code: "custom",
				path: ["phone"],
				message: "Ingresá un teléfono válido",
			});
		}

		if (data.type === "VISIT") {
			if (data.availabilityWindows.length === 0) {
				ctx.addIssue({
					code: "custom",
					path: ["availabilityWindows"],
					message: "Agregá al menos una opción de disponibilidad",
				});
			}
			data.availabilityWindows.forEach((window, index) => {
				if (!/^\d{4}-\d{2}-\d{2}$/.test(window.date) || !isTodayOrLater(window.date)) {
					ctx.addIssue({
						code: "custom",
						path: ["availabilityWindows", index, "date"],
						message: "Elegí una fecha válida desde hoy",
					});
				}
				if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(window.timeFrom) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(window.timeTo)) {
					ctx.addIssue({
						code: "custom",
						path: ["availabilityWindows", index, "timeFrom"],
						message: "Indicá un rango horario válido",
					});
				} else if (window.timeFrom >= window.timeTo) {
					ctx.addIssue({
						code: "custom",
						path: ["availabilityWindows", index, "timeTo"],
						message: "La hora final debe ser posterior a la inicial",
					});
				}
			});
		}
	});

export type ContactFormValues = z.output<typeof contactFormSchema>;
export type ContactFormInput = z.input<typeof contactFormSchema>;

export const contactFormDefaultValues: ContactFormValues = {
	website: "",
	name: "",
	email: "",
	phone: "",
	type: "GENERAL",
	availabilityWindows: [],
	message: "",
};
