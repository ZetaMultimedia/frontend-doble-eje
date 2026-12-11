import { useEffect, useState } from "react";

// Returns `value` once it stops changing for `delay` ms. Used by search boxes
// so the API is not called on every key press.
export function useDebouncedValue<T>(value: T, delay = 350) {
	const [debounced, setDebounced] = useState(value);

	useEffect(() => {
		const timer = setTimeout(() => setDebounced(value), delay);
		return () => clearTimeout(timer);
	}, [value, delay]);

	return debounced;
}
