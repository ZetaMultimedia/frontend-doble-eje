import { migrateStorageKey, STORAGE_KEYS } from "./storage";

const DRAFT_VERSION = 1;
const PRODUCT_CREATE_DRAFT_KEY = STORAGE_KEYS.adminProductDraft;

interface StoredDraft<T> {
	version: number;
	savedAt: string;
	values: T;
}

function readDraft<T>(key: string): StoredDraft<T> | null {
	try {
		migrateStorageKey("local", "de-admin-draft:product:new", key);
		const raw = localStorage.getItem(key);
		if (!raw) return null;
		const draft = JSON.parse(raw) as StoredDraft<T>;
		return draft.version === DRAFT_VERSION && draft.values ? draft : null;
	} catch {
		return null;
	}
}

function writeDraft<T>(key: string, values: T) {
	try {
		localStorage.setItem(
			key,
			JSON.stringify({ version: DRAFT_VERSION, savedAt: new Date().toISOString(), values }),
		);
	} catch {
		// Draft recovery is best effort; form submission must still work.
	}
}

function clearDraft(key: string) {
	try {
		localStorage.removeItem(key);
	} catch {
		// Ignore storage failures.
	}
}

export const adminDrafts = {
	productCreate: {
		key: PRODUCT_CREATE_DRAFT_KEY,
		read: <T>() => readDraft<T>(PRODUCT_CREATE_DRAFT_KEY),
		write: <T>(values: T) => writeDraft(PRODUCT_CREATE_DRAFT_KEY, values),
		clear: () => clearDraft(PRODUCT_CREATE_DRAFT_KEY),
	},
};
