import { migrateStorageKey, STORAGE_KEYS } from "./storage";

const DRAFT_VERSION = 1;
const PRODUCT_CREATE_DRAFT_KEY = STORAGE_KEYS.adminProductDraft;

export interface StoredDraft<T> {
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
	coupon: {
		key: (adminId: string, couponId: string) =>
			`${STORAGE_KEYS.adminCouponDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(couponId)}`,
		read: <T>(adminId: string, couponId: string) =>
			readDraft<T>(
				`${STORAGE_KEYS.adminCouponDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(couponId)}`,
			),
		write: <T>(adminId: string, couponId: string, values: T) =>
			writeDraft(
				`${STORAGE_KEYS.adminCouponDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(couponId)}`,
				values,
			),
		clear: (adminId: string, couponId: string) =>
			clearDraft(
				`${STORAGE_KEYS.adminCouponDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(couponId)}`,
			),
		list: (adminId: string) => {
			const drafts: Array<{ couponId: string; draft: StoredDraft<unknown> }> = [];
			const prefix = `${STORAGE_KEYS.adminCouponDraftPrefix}:${encodeURIComponent(adminId)}:`;
			try {
				for (let index = 0; index < localStorage.length; index += 1) {
					const key = localStorage.key(index);
					if (!key?.startsWith(prefix)) continue;
					const couponId = decodeURIComponent(key.slice(prefix.length));
					const raw = localStorage.getItem(key);
					if (!raw) continue;
					const draft = JSON.parse(raw) as StoredDraft<unknown>;
					if (draft.version === DRAFT_VERSION && draft.values) drafts.push({ couponId, draft });
				}
			} catch {
				// Draft listing is best effort; the form remains usable.
			}
			return drafts.sort((a, b) => b.draft.savedAt.localeCompare(a.draft.savedAt));
		},
	},
	user: {
		key: (adminId: string, userId: string) =>
			`${STORAGE_KEYS.adminUserDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(userId)}`,
		read: <T>(adminId: string, userId: string) =>
			readDraft<T>(
				`${STORAGE_KEYS.adminUserDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(userId)}`,
			),
		write: <T>(adminId: string, userId: string, values: T) =>
			writeDraft(
				`${STORAGE_KEYS.adminUserDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(userId)}`,
				values,
			),
		clear: (adminId: string, userId: string) =>
			clearDraft(
				`${STORAGE_KEYS.adminUserDraftPrefix}:${encodeURIComponent(adminId)}:${encodeURIComponent(userId)}`,
			),
	},
};
