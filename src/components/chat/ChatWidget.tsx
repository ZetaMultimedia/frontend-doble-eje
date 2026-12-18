import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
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

function safeHref(url: string): string | null {
	try {
		const parsed = new URL(url);
		if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.toString();
		return null;
	} catch {
		return null;
	}
}

function formatPriceLabel(text: string): string {
	const match = text.match(/^(\*\*)?(Precio:\s*)(\$?\s*[\d.,]+(?:\s*(?:ARS|USD))?)(\*\*)?$/i);
	if (!match) return text;
	const open = match[1] ?? "";
	const label = match[2] ?? "";
	const value = match[3] ?? "";
	const close = match[4] ?? "";
	const currencyMatch = value.match(/\b(ARS|USD)\b/i);
	const currency = currencyMatch?.[1] ? ` ${currencyMatch[1].toUpperCase()}` : "";
	const raw = value.replace(/[^\d.,]/g, "");
	if (!raw) return text;
	const separators = raw.match(/[.,]/g) ?? [];
	let normalized = raw;
	if (separators.length > 1) {
		const lastSeparator = separators[separators.length - 1] ?? "";
		if (new Set(separators).size === 1) {
			normalized = raw.replace(new RegExp(`\\${lastSeparator}`, "g"), "");
		} else {
			const decimalSeparator = lastSeparator;
			const thousandsSeparator = decimalSeparator === "." ? "," : ".";
			const lastIndex = raw.lastIndexOf(decimalSeparator);
			const before = raw.slice(0, lastIndex).replace(new RegExp(`\\${thousandsSeparator}`, "g"), "");
			normalized = `${before}.${raw.slice(lastIndex + 1)}`;
		}
	} else if (separators.length === 1) {
		const separator = separators[0] ?? "";
		const decimals = (raw.split(separator)[1] ?? "").length;
		if (decimals === 3) normalized = raw.replace(separator, "");
		else if (decimals > 0 && decimals <= 2) normalized = raw.replace(separator, ".");
	}
	const [integerPart = "0", decimalPart] = normalized.split(".");
	const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	const amount = `${grouped}${decimalPart ? `,${decimalPart}` : ""}`;
	return `${open}${label}$${amount}${currency}${close}`;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
	const nodes: ReactNode[] = [];
	const pattern = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s<]+)/g;
	let lastIndex = 0;
	let match: RegExpExecArray | null;
	let part = 0;
	while ((match = pattern.exec(text)) !== null) {
		const index = match.index;
		if (index > lastIndex) nodes.push(text.slice(lastIndex, index));
		const token = match[0];
		const key = keyPrefix + "-" + part++;
		if (token.startsWith("**") && token.endsWith("**")) {
			nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
		} else if (token.startsWith("*") && token.endsWith("*")) {
			nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
		} else if (token.startsWith("[")) {
			const labelMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
			const href = labelMatch?.[2] ? safeHref(labelMatch[2]) : null;
			const label = labelMatch?.[1];
			if (label && href) {
				nodes.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>);
			} else {
				nodes.push(token);
			}
		} else {
			const href = safeHref(token);
			if (href) {
				nodes.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{token}</a>);
			} else {
				nodes.push(token);
			}
		}
		lastIndex = index + token.length;
	}
	if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
	return nodes.length > 0 ? nodes : [text];
}

function renderMessageText(text: string): ReactNode {
	const normalized = text.replace(/\r\n/g, "\n").trim();
	if (!normalized) return null;
	const blocks = normalized.split(/\n{2,}/);
	const nodes: ReactNode[] = [];

	blocks.forEach((block, blockIndex) => {
		const lines = block.split("\n").map((line) => line.trimEnd()).filter((line) => line.trim() !== "");
		if (lines.length === 0) return;

		const headingLines = lines.filter((line) => /^#{1,3}\s+/.test(line));
		if (headingLines.length === lines.length) {
			lines.forEach((line, i) => {
				nodes.push(
					<p key={"h-" + blockIndex + "-" + i} className="chat-widget-heading">
						{renderInline(line.replace(/^#{1,3}\s+/, ""), "h-" + blockIndex + "-" + i)}
					</p>,
				);
			});
			return;
		}

		const isUnordered = lines.every((line) => /^\s*[-*]\s+/.test(line));
		const isOrdered = lines.every((line) => /^\s*\d+[.)]\s+/.test(line));

		if (isUnordered) {
			nodes.push(
				<ul key={"ul-" + blockIndex} className="chat-widget-list">
					{lines.map((line, i) => (
						<li key={i}>{renderInline(line.replace(/^\s*[-*]\s+/, ""), "ul-" + blockIndex + "-" + i)}</li>
					))}
				</ul>,
			);
			return;
		}

		if (isOrdered) {
			nodes.push(
				<ol key={"ol-" + blockIndex} className="chat-widget-list">
					{lines.map((line, i) => (
						<li key={i}>{renderInline(line.replace(/^\s*\d+[.)]\s+/, ""), "ol-" + blockIndex + "-" + i)}</li>
					))}
				</ol>,
			);
			return;
		}

		const paragraphLines: string[] = [];
		const flushParagraph = (key: string) => {
			if (paragraphLines.length === 0) return;
			const content = [...paragraphLines];
			paragraphLines.length = 0;
			const single = content.length === 1 ? (content[0] ?? "").trim() : "";
			const isBoldLine = single.length > 0 && /^\*\*[^*\n]+\*\*$/.test(single);
			const boldText = isBoldLine ? single.slice(2, -2).trim() : "";
			const isPriceLabel = isBoldLine && /^precio\s*:/i.test(boldText);
			const isProductLabel = isBoldLine && !isPriceLabel;
			const kindClass = isPriceLabel ? " is-price-line" : (isProductLabel ? " is-product-name" : "");
			nodes.push(
				<p key={key} className={"chat-widget-paragraph" + kindClass}>
					{content.map((line, i) => (
						<span key={i}>
							{renderInline(isPriceLabel ? formatPriceLabel(line) : line, key + "-" + i)}
							{i < content.length - 1 ? <br /> : null}
						</span>
					))}
				</p>,
			);
		};

		for (let i = 0; i < lines.length; i++) {
			const line = lines[i] ?? "";
			const heading = line.match(/^#{1,3}\s+(.+)/);
			const ul = line.match(/^\s*[-*]\s+(.+)/);
			const ol = line.match(/^\s*(\d+)[.)]\s+(.+)/);

			if (heading?.[1]) {
				flushParagraph("p-" + blockIndex + "-" + i);
				nodes.push(
					<p key={"h-" + blockIndex + "-" + i} className="chat-widget-heading">
						{renderInline(heading[1], "h-" + blockIndex + "-" + i)}
					</p>,
				);
				continue;
			}

			if (ul?.[1]) {
				flushParagraph("p-" + blockIndex + "-" + i);
				const items: string[] = [ul[1]];
				while (i + 1 < lines.length && /^\s*[-*]\s+/.test(lines[i + 1] ?? "")) {
					i++;
					items.push((lines[i] ?? "").replace(/^\s*[-*]\s+/, ""));
				}
				nodes.push(
					<ul key={"ul-" + blockIndex + "-" + i} className="chat-widget-list">
						{items.map((item, j) => <li key={j}>{renderInline(item, "ul-" + blockIndex + "-" + i + "-" + j)}</li>)}
					</ul>,
				);
				continue;
			}

			if (ol) {
				flushParagraph("p-" + blockIndex + "-" + i);
				const items: string[] = [ol[2] ?? ""];
				while (i + 1 < lines.length && /^\s*\d+[.)]\s+/.test(lines[i + 1] ?? "")) {
					i++;
					const next = (lines[i] ?? "").match(/^\s*\d+[.)]\s+(.*)$/);
					if (next) items.push(next[1] ?? "");
				}
				nodes.push(
					<ol key={"ol-" + blockIndex + "-" + i} className="chat-widget-list">
						{items.map((item, j) => <li key={j}>{renderInline(item, "ol-" + blockIndex + "-" + i + "-" + j)}</li>)}
					</ol>,
				);
				continue;
			}

			paragraphLines.push(line);
		}
		flushParagraph("p-" + blockIndex + "-end");
	});

	return nodes;
}

export function ChatWidget() {
	const [isOpen, setIsOpen] = useState(false);
	const [input, setInput] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
	const [pendingMessage, setPendingMessage] = useState<string | null>(null);
	const listRef = useRef<HTMLDivElement | null>(null);
	const inputRef = useRef<HTMLTextAreaElement | null>(null);
	const widgetRef = useRef<HTMLDivElement | null>(null);
	const keepFocusRef = useRef(false);

	useEffect(() => {
		if (!isOpen) return;
		const node = listRef.current;
		if (node) node.scrollTop = node.scrollHeight;
	}, [isOpen, messages, isLoading]);

	useEffect(() => {
		if (isOpen) inputRef.current?.focus();
	}, [isOpen]);

	useEffect(() => {
		if (!isOpen) return;
		const handlePointerDown = (event: PointerEvent) => {
			const target = event.target;
			if (!(target instanceof Node)) return;
			if (widgetRef.current?.contains(target)) return;
			setIsOpen(false);
		};
		document.addEventListener("pointerdown", handlePointerDown);
		return () => document.removeEventListener("pointerdown", handlePointerDown);
	}, [isOpen]);

	const focusInput = () => {
		inputRef.current?.focus();
	};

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
		keepFocusRef.current = true;
		requestAnimationFrame(() => focusInput());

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
			const active = document.activeElement;
			const focusInsideWidget = active instanceof Node && widgetRef.current?.contains(active);
			const focusOnTextarea = active === inputRef.current;
			if (keepFocusRef.current && !focusOnTextarea && !focusInsideWidget) {
				requestAnimationFrame(() => focusInput());
			}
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
			if (!isLoading && input.trim()) {
				void sendMessage(input);
			}
		}
	};

	return (
		<div ref={widgetRef} className={"chat-widget " + (isOpen ? "is-open" : "")} aria-live="off">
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
								className={"chat-widget-message is-" + message.role + (message.status === "error" ? " is-error" : "")}
							>
								<p className="chat-widget-message-author mb-1">
									{message.role === "user" ? "Vos" : "Asistente"}
								</p>
								<div className="chat-widget-bubble">
									<div className="chat-widget-content">{renderMessageText(message.text)}</div>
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
							onFocus={() => {
								keepFocusRef.current = true;
							}}
							onBlur={(event) => {
								const next = event.relatedTarget;
								if (next instanceof Node && widgetRef.current?.contains(next)) return;
								keepFocusRef.current = false;
							}}
						/>
						<div className="chat-widget-form-footer">
							<span className="chat-widget-hint">
								{isLoading ? "Podés seguir escribiendo mientras responde" : "Enter para enviar"}
							</span>
							<Button type="submit" variant="primary" className="chat-widget-send" disabled={isLoading || !input.trim()}>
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
