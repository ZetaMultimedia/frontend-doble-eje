import {
	migrateStorageKey,
	readRawStorage,
	removeStorage,
	STORAGE_KEYS,
	writeRawStorage,
} from "./storage";

const DRAFT_VERSION = 1;
const PRODUCT_CREATE_DRAFT_PREFIX = STORAGE_KEYS.adminProductDraftPrefix;

export interface StoredDraft<T> {
	version: number;
	savedAt: string;
	values: T;
}

function readDraft<T>(key: string, legacyKey?: string): StoredDraft<T> | null {
	try {
		if (legacyKey) migrateStorageKey("local", legacyKey, key);
		const raw = readRawStorage("local", key);
		if (!raw) return null;
		const draft = JSON.parse(raw) as StoredDraft<T>;
		if (draft.version !== DRAFT_VERSION || !draft.values) {
			removeStorage("local", key);
			return null;
		}
		return draft;
	} catch {
		removeStorage("local", key);
		return null;
	}
}

function writeDraft<T>(key: string, values: T) {
	writeRawStorage(
		"local",
		key,
		JSON.stringify({ version: DRAFT_VERSION, savedAt: new Date().toISOString(), values }),
	);
}

function clearDraft(key: string) {
	removeStorage("local", key);
}

export const adminDrafts = {
	productCreate: {
		key: (adminId: string) => `${PRODUCT_CREATE_DRAFT_PREFIX}:${encodeURIComponent(adminId)}`,
		read: <T>(adminId: string) => {
			const key = `${PRODUCT_CREATE_DRAFT_PREFIX}:${encodeURIComponent(adminId)}`;
			migrateStorageKey("local", PRODUCT_CREATE_DRAFT_PREFIX, key);
			migrateStorageKey("local", "de-admin-draft:product:new", key);
			return readDraft<T>(key);
		},
		write: <T>(adminId: string, values: T) =>
			writeDraft(`${PRODUCT_CREATE_DRAFT_PREFIX}:${encodeURIComponent(adminId)}`, values),
		clear: (adminId: string) => clearDraft(`${PRODUCT_CREATE_DRAFT_PREFIX}:${encodeURIComponent(adminId)}`),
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
				const storage = window.localStorage;
				for (let index = 0; index < storage.length; index += 1) {
					const key = storage.key(index);
					if (!key?.startsWith(prefix)) continue;
					const couponId = decodeURIComponent(key.slice(prefix.length));
					const raw = readRawStorage("local", key);
					if (!raw) continue;
					try {
						const draft = JSON.parse(raw) as StoredDraft<unknown>;
						if (draft.version === DRAFT_VERSION && draft.values) drafts.push({ couponId, draft });
						else removeStorage("local", key);
					} catch {
						removeStorage("local", key);
					}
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
	compatibility: {
		read: <T>(adminId: string, draftId: string) =>
			readDraft<T>(`de-admin-draft:compatibility:${encodeURIComponent(adminId)}:${encodeURIComponent(draftId)}`),
		write: <T>(adminId: string, draftId: string, values: T) =>
			writeDraft(`de-admin-draft:compatibility:${encodeURIComponent(adminId)}:${encodeURIComponent(draftId)}`, values),
		clear: (adminId: string, draftId: string) =>
			clearDraft(`de-admin-draft:compatibility:${encodeURIComponent(adminId)}:${encodeURIComponent(draftId)}`),
	},
};
