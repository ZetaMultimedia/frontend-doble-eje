export const features = {
	chatbot: import.meta.env.VITE_CHATBOT_ENABLED === "true",
} as const;
