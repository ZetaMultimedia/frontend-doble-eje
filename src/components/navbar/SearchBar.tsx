import {
	type FocusEvent,
	type FormEvent,
	type KeyboardEvent,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { Button, Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { productDetailPath } from "@/router/paths";
import { useProductSearch, type ProductSuggestion } from "./useProductSearch";

interface SearchBarProps {
	onSubmit: (query: string) => void;
	open?: boolean;
}

function formatPrice(price: number, currency: ProductSuggestion["currency"]) {
	return new Intl.NumberFormat("es-AR", {
		style: "currency",
		currency,
		maximumFractionDigits: price % 1 === 0 ? 0 : 2,
	}).format(price);
}

export function SearchBar({ onSubmit, open = true }: SearchBarProps) {
	const [query, setQuery] = useState("");
	const [focused, setFocused] = useState(false);
	const [highlighted, setHighlighted] = useState(-1);
	const inputRef = useRef<HTMLInputElement>(null);
	const listId = useId();
	const navigate = useNavigate();

	const trimmed = query.trim();
	const showSuggestions = focused && trimmed.length >= 2;
	const { suggestions, loading } = useProductSearch(trimmed, showSuggestions);
	const activeIndex = highlighted < suggestions.length ? highlighted : -1;

	useEffect(() => {
		if (open) inputRef.current?.focus();
	}, [open]);

	const close = () => setFocused(false);

	const select = (product: ProductSuggestion) => {
		close();
		setQuery("");
		navigate(productDetailPath(product.id));
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const highlightedProduct = suggestions[activeIndex];
		if (highlightedProduct) {
			select(highlightedProduct);
			return;
		}
		close();
		onSubmit(trimmed);
		setQuery("");
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === "Escape") {
			close();
			return;
		}

		if (!showSuggestions || suggestions.length === 0) return;

		if (event.key === "ArrowDown") {
			event.preventDefault();
			setHighlighted((index) => (index + 1) % suggestions.length);
		} else if (event.key === "ArrowUp") {
			event.preventDefault();
			setHighlighted((index) =>
				index <= 0 ? suggestions.length - 1 : index - 1,
			);
		}
	};

	const handleBlur = (event: FocusEvent<HTMLFormElement>) => {
		if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
			close();
		}
	};

	return (
		<Form
			className={`navbar-doble__search${open ? " is-open" : ""}`}
			role="search"
			onSubmit={handleSubmit}
			onBlur={handleBlur}
		>
			<Form.Control
				ref={inputRef}
				className="navbar-doble__search-input"
				type="search"
				placeholder="Buscar"
				aria-label="Buscar productos"
				value={query}
				onChange={(event) => {
					setQuery(event.target.value);
					setHighlighted(-1);
					setFocused(true);
				}}
				onFocus={() => setFocused(true)}
				onKeyDown={handleKeyDown}
				role="combobox"
				aria-expanded={showSuggestions}
				aria-controls={showSuggestions ? listId : undefined}
				aria-autocomplete="list"
				aria-activedescendant={
					activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
				}
			/>
			<Button className="navbar-doble__search-button" type="submit" aria-label="Buscar">
				<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
					<path
						d="M10.5 4a6.5 6.5 0 1 0 4.02 11.6l3.44 3.44 1.06-1.06-3.44-3.44A6.5 6.5 0 0 0 10.5 4zm0 1.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"
						fill="currentColor"
					/>
				</svg>
			</Button>

			{showSuggestions && (
				<ul id={listId} className="navbar-doble__suggestions" role="listbox">
					{loading && suggestions.length === 0 ? (
						<li className="navbar-doble__suggestions-status">Buscando…</li>
					) : suggestions.length === 0 ? (
						<li className="navbar-doble__suggestions-status">
							Sin resultados para “{trimmed}”.
						</li>
					) : (
						suggestions.map((product, index) => (
							<li
								key={product.id}
								id={`${listId}-option-${index}`}
								role="option"
								aria-selected={index === activeIndex}
							>
								<Link
									to={productDetailPath(product.id)}
									className={`navbar-doble__suggestion${
										index === activeIndex ? " is-highlighted" : ""
									}`}
									onMouseDown={(event) => event.preventDefault()}
									onMouseEnter={() => setHighlighted(index)}
									onClick={close}
								>
									<span className="navbar-doble__suggestion-name">{product.name}</span>
									<span className="navbar-doble__suggestion-meta">
										{product.category && <span>{product.category}</span>}
										<span>{formatPrice(product.price, product.currency)}</span>
									</span>
								</Link>
							</li>
						))
					)}
				</ul>
			)}
		</Form>
	);
}
