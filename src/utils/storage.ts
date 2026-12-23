export type StorageArea = "local" | "session";

export const STORAGE_KEYS = {
	theme: "de:v1:local:theme",
	cart: "de:v1:local:cart",
	favorites: "de:v1:local:favorites",
	adminProductDraftPrefix: "de:v1:local:admin-draft:product:new",
	adminCouponDraftPrefix: "de:v1:local:admin-draft:coupon",
	adminUserDraftPrefix: "de:v1:local:admin-draft:user",
	adminCatalogPreferences: "de:v1:session:admin:catalog:preferences",
} as const;

export const STORAGE_REGISTRY = {
	theme: {
		key: STORAGE_KEYS.theme,
		area: "local",
		owner: "appearance",
		version: 1,
		retention: "persistent",
	},
	cart: {
		key: STORAGE_KEYS.cart,
		area: "local",
		owner: "cart",
		version: 1,
		retention: "persistent",
	},
	favorites: {
		key: STORAGE_KEYS.favorites,
		area: "local",
		owner: "favorites",
		version: 1,
		retention: "persistent",
	},
	adminProductDraft: {
		key: STORAGE_KEYS.adminProductDraftPrefix,
		area: "local",
		owner: "admin-product-form",
		version: 1,
		retention: "until-saved-or-discarded",
	},
	adminCouponDraft: {
		key: STORAGE_KEYS.adminCouponDraftPrefix,
		area: "local",
		owner: "admin-coupon-form",
		version: 1,
		retention: "until-saved-or-discarded",
	},
	adminUserDraft: {
		key: STORAGE_KEYS.adminUserDraftPrefix,
		area: "local",
		owner: "admin-user-form",
		version: 1,
		retention: "until-saved-or-discarded",
	},
	adminCatalogPreferences: {
		key: STORAGE_KEYS.adminCatalogPreferences,
		area: "session",
		owner: "admin-catalog",
		version: 1,
		retention: "session",
	},
} as const;

function getStorage(area: StorageArea) {
	try {
		return area === "local" ? window.localStorage : window.sessionStorage;
	} catch {
		return null;
	}
}

export function readRawStorage(area: StorageArea, key: string) {
	return getStorage(area)?.getItem(key) ?? null;
}

export function writeRawStorage(area: StorageArea, key: string, value: string) {
	try {
		getStorage(area)?.setItem(key, value);
	} catch {
		// Storage writes are best effort.
	}
}

export function removeStorage(area: StorageArea, key: string) {
	try {
		getStorage(area)?.removeItem(key);
	} catch {
		// Storage cleanup is best effort.
	}
}

export function migrateStorageKey(area: StorageArea, legacyKey: string, currentKey: string) {
	const storage = getStorage(area);
	if (!storage) return;
	if (storage.getItem(currentKey) !== null) {
		removeStorage(area, legacyKey);
		return;
	}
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
