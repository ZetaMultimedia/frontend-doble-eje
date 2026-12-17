import { useEffect, useRef, useState } from "react";
import { Button, Form, Spinner } from "react-bootstrap";
import { apiFetch } from "@/api/client";
import { ApiError } from "@/api/errors";
import "./ChatWidget.css";

type ChatRole = "user" | "assistant";

interface ChatMessage {
	id: string;
	role: ChatRole;
	text: string;
	status?: "error";
}

interface ChatbotResponse {
	reply: string;
}

const WELCOME_MESSAGE: ChatMessage = {
	id: "welcome",
	role: "assistant",
	text: "Hola, soy el asistente de DOBLE EJE TOOLS. Puedo ayudarte con consultas generales sobre el catálogo, categorías y zonas de entrega.",
};

const DISCLAIMER =
	"Las respuestas pueden no tener toda la información actualizada. Para confirmar datos, consultá el catálogo o escribinos por Contacto.";

function createId() {
	return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function errorMessage(error: unknown) {
	if (error instanceof ApiError) return error.message;
	return "No pudimos enviar tu mensaje. Intentá nuevamente.";
}

export function ChatWidget() {
	const [isOpen, setIsOpen] = useState(false);
	const [input, setInput] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
	const [pendingMessage, setPendingMessage] = useState<string | null>(null);
	const listRef = useRef<HTMLDivElement | null>(null);
	const inputRef = useRef<HTMLTextAreaElement | null>(null);

	useEffect(() => {
		if (!isOpen) return;
		const node = listRef.current;
		if (node) node.scrollTop = node.scrollHeight;
	}, [isOpen, messages, isLoading]);

	useEffect(() => {
		if (isOpen) inputRef.current?.focus();
	}, [isOpen]);

	const sendMessage = async (rawMessage: string, options?: { appendUser?: boolean }) => {
		const message = rawMessage.trim();
		if (!message || isLoading) return;

		const appendUser = options?.appendUser ?? true;
		if (appendUser) {
			setMessages((current) => [
				...current,
				{ id: createId(), role: "user", text: message },
			]);
		}
		setInput("");
		setIsLoading(true);
		setPendingMessage(message);

		try {
			const data = await apiFetch<ChatbotResponse>("/chatbot", {
				method: "POST",
				body: { message },
			});
			const reply = typeof data?.reply === "string" && data.reply.trim()
				? data.reply.trim()
				: "No pude generar una respuesta en este momento.";
			setMessages((current) => [
				...current,
				{ id: createId(), role: "assistant", text: reply },
			]);
			setPendingMessage(null);
		} catch (error) {
			setMessages((current) => [
				...current,
				{
					id: createId(),
					role: "assistant",
					status: "error",
					text: errorMessage(error),
				},
			]);
		} finally {
			setIsLoading(false);
		}
	};

	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		await sendMessage(input);
	};

	const handleRetry = async () => {
		if (!pendingMessage || isLoading) return;
		setMessages((current) => {
			const next = [...current];
			for (let i = next.length - 1; i >= 0; i -= 1) {
				if (next[i]?.status === "error") {
					next.splice(i, 1);
					break;
				}
			}
			return next;
		});
		await sendMessage(pendingMessage, { appendUser: false });
	};

	const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (event.key === "Enter" && !event.shiftKey) {
			event.preventDefault();
			void sendMessage(input);
		}
	};

	return (
		<div className={`chat-widget ${isOpen ? "is-open" : ""}`} aria-live="off">
			{isOpen && (
				<section className="chat-widget-panel" aria-label="Asistente de Doble Eje Tools">
					<header className="chat-widget-header">
						<div>
							<p className="chat-widget-kicker mb-1">Asistente</p>
							<h2 className="chat-widget-title mb-0">Doble Eje Tools</h2>
						</div>
						<button
							type="button"
							className="chat-widget-close"
							onClick={() => setIsOpen(false)}
							aria-label="Cerrar chat"
						>
							<span aria-hidden="true">×</span>
						</button>
					</header>

					<div className="chat-widget-disclaimer" role="note">
						{DISCLAIMER}
					</div>

					<div className="chat-widget-messages" ref={listRef}>
						{messages.map((message) => (
							<div
								key={message.id}
								className={`chat-widget-message is-${message.role}${message.status === "error" ? " is-error" : ""}`}
							>
								<p className="chat-widget-message-author mb-1">
									{message.role === "user" ? "Vos" : "Asistente"}
								</p>
								<div className="chat-widget-bubble">
									<p className="mb-0">{message.text}</p>
									{message.status === "error" && pendingMessage && !isLoading && (
										<Button
											variant="outline-light"
											size="sm"
											className="chat-widget-retry mt-2"
											onClick={() => void handleRetry()}
										>
											Reintentar
										</Button>
									)}
								</div>
							</div>
						))}

						{isLoading && (
							<div className="chat-widget-message is-assistant" aria-label="El asistente está escribiendo">
								<p className="chat-widget-message-author mb-1">Asistente</p>
								<div className="chat-widget-bubble chat-widget-typing">
									<Spinner animation="border" size="sm" role="status" aria-hidden="true" />
									<span>Escribiendo...</span>
								</div>
							</div>
						)}
					</div>

					<Form className="chat-widget-form" onSubmit={handleSubmit}>
						<Form.Label htmlFor="chatbot-message" className="visually-hidden">
							Escribí tu mensaje
						</Form.Label>
						<Form.Control
							id="chatbot-message"
							as="textarea"
							ref={inputRef}
							className="chat-widget-input"
							rows={2}
							maxLength={1000}
							placeholder="Escribí tu consulta..."
							value={input}
							onChange={(event) => setInput(event.target.value)}
							onKeyDown={handleKeyDown}
							disabled={isLoading}
						/>
						<div className="chat-widget-form-footer">
							<span className="chat-widget-hint">Enter para enviar</span>
							<Button type="submit" variant="primary" disabled={isLoading || !input.trim()}>
								Enviar
							</Button>
						</div>
					</Form>
				</section>
			)}

			<Button
				type="button"
				variant="primary"
				className="chat-widget-toggle"
				onClick={() => setIsOpen((value) => !value)}
				aria-label={isOpen ? "Cerrar asistente" : "Abrir asistente"}
				aria-expanded={isOpen}
				aria-controls="chatbot-message"
			>
				<span className="chat-widget-toggle-icon" aria-hidden="true">
					{isOpen ? "×" : (
						<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
							<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
							<path d="M8 9h8M8 13h5" />
						</svg>
					)}
				</span>
				<span className="chat-widget-toggle-text">{isOpen ? "Cerrar" : "Asistente"}</span>
			</Button>
		</div>
	);
}
