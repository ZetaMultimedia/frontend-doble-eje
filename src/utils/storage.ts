export const STORAGE_KEYS = {
	theme: "de:v1:local:theme",
	cart: "de:v1:local:cart",
	adminProductDraft: "de:v1:local:admin-draft:product:new",
	adminCouponDraftPrefix: "de:v1:local:admin-draft:coupon",
	adminUserDraftPrefix: "de:v1:local:admin-draft:user",
	adminCatalogPreferences: "de:v1:session:admin:catalog:preferences",
} as const;

type StorageArea = "local" | "session";

function getStorage(area: StorageArea) {
	try {
		return area === "local" ? window.localStorage : window.sessionStorage;
	} catch {
		return null;
	}
}

export function migrateStorageKey(area: StorageArea, legacyKey: string, currentKey: string) {
	const storage = getStorage(area);
	if (!storage || storage.getItem(currentKey) !== null) return;
	try {
		const legacy = storage.getItem(legacyKey);
		if (legacy === null) return;
		storage.setItem(currentKey, legacy);
		storage.removeItem(legacyKey);
	} catch {
		// Storage migration is best effort.
	}
}

export function readStorage<T>(area: StorageArea, key: string, fallback: T, isValid: (value: unknown) => value is T) {
	const storage = getStorage(area);
	if (!storage) return fallback;
	try {
		const raw = storage.getItem(key);
		if (!raw) return fallback;
		let value: unknown;
		try {
			value = JSON.parse(raw);
		} catch {
			value = raw;
		}
		return isValid(value) ? value : fallback;
	} catch {
		return fallback;
	}
}

export function writeStorage<T>(area: StorageArea, key: string, value: T) {
	const storage = getStorage(area);
	if (!storage) return;
	try {
		storage.setItem(key, JSON.stringify(value));
	} catch {
		// Preferences are best effort and must not block the UI.
	}
}
